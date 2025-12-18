import os
import json
import base64
import urllib3
import pandas as pd
import boto3
from botocore.config import Config
from botocore.exceptions import ClientError, BotoCoreError
from PIL import Image
import io
import time
from typing import Optional, List, Dict, Any, Union
import logging
from pathlib import Path
from dataclasses import dataclass
from dotenv import load_dotenv

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)


@dataclass
class ChatConfig:
    """Configuration class for BedrockChatClient"""
    max_history: int = 10
    max_total_tokens: int = 4096*16
    max_tokens: int = 4096*8
    temperature: float = 0.0
    claude_4: bool = True
    image_max_size_mb: int = 5
    image_compression_quality: int = 85
    retry_attempts: int = 3
    retry_delay: float = 1.0


class BedrockChatClient:
    """
    AWS Bedrock Claude chat client with managed conversation memory and persistent JSON logging.

    Features:
    - Conversation memory management
    - Persistent JSON logging
    - Image support with auto-compression
    - Error handling and retry logic
    - Configurable parameters
    - Token usage tracking
    """

    def __init__(self, config: Optional[ChatConfig] = None, model_id: Optional[str] = None):
        """
        Initialize the Bedrock chat client.

        Args:
            config: ChatConfig instance with client configuration
        """
        current_dir = os.path.dirname(os.path.abspath(__file__))
        parent_dir = os.path.dirname(current_dir)
        self.save_folder = os.path.join(parent_dir, "instance")
        os.makedirs(self.save_folder, exist_ok=True)
        self.log_file = os.path.join(self.save_folder, "chat_history.json")
        self.config = config or ChatConfig()
        self.chat_history: List[Dict[str, Any]] = []
        self.system_prompt = ""
        self.token_usage = {"input_tokens": 0, "output_tokens": 0}

        # Setup logging
        self._setup_logging()

        # Initialize AWS components
        self._load_credentials()
        self._init_bedrock_client()

        # Set model configuration
        self._configure_model()

        # Initialize log file
        self._init_log_file()

        self._configure_model(model_id)

        self.logger.info("BedrockChatClient initialized successfully")

    def _setup_logging(self):
        """Setup logging configuration"""
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        self.logger = logging.getLogger(__name__)

    def _load_credentials(self):
        """Load AWS credentials from CSV file if available."""
        try:
            env_path = os.path.join(self.save_folder, ".env")
            if Path(env_path).exists():
                load_dotenv(env_path)
                self.aws_access_key = os.getenv('AWS_ACCESS_KEY_ID')
                self.aws_secret_key = os.getenv('AWS_SECRET_ACCESS_KEY')
                self.aws_default_region = os.getenv('AWS_DEFAULT_REGION')
                self.logger.info("AWS credentials loaded from .env file")
            else:
                self.aws_access_key = None
                self.aws_secret_key = None
                self.logger.warning(f"{env_path} not found, using default AWS credentials")
        except Exception as e:
            self.logger.error(f"Error loading credentials: {e}")
            self.aws_access_key = None
            self.aws_secret_key = None
            self.aws_default_region = None

    def _init_bedrock_client(self):
        """Initialize Bedrock runtime client with enhanced configuration."""
        config = Config(
            read_timeout=300,
            connect_timeout=60,
            retries={
                'max_attempts': self.config.retry_attempts,
                'mode': 'adaptive'
            },
            region_name=self.aws_default_region
        )

        try:
            if self.aws_access_key and self.aws_secret_key:
                self.bedrock = boto3.client(
                    'bedrock-runtime',
                    region_name=self.aws_default_region,
                    verify=False,
                    aws_access_key_id=self.aws_access_key,
                    aws_secret_access_key=self.aws_secret_key,
                    config=config
                )
            else:
                self.bedrock = boto3.client(
                    'bedrock-runtime',
                    verify=False,
                    config=config
                )
            self.logger.info("Bedrock client initialized successfully")
        except Exception as e:
            self.logger.error(f"Failed to initialize Bedrock client: {e}")
            raise

    def _configure_model(self, model_id: Optional[str] = None):
        """Configure model settings based on configuration."""
        if model_id:
            self.model_id = model_id
        elif self.config.claude_4:
            self.model_id = 'apac.anthropic.claude-sonnet-4-20250514-v1:0'
        else:
            self.model_id = 'apac.anthropic.claude-3-5-sonnet-20241022-v2:0'

        self.logger.info(f"Using model: {self.model_id}")
    
    def set_model(self, model_id: str):
        """Dynamic switching model."""
        self.model_id = model_id
        self.logger.info(f"Model changed to: {self.model_id}")

    def _init_log_file(self):
        """Initialize the JSON log file if it doesn't exist."""
        log_path = Path(self.log_file)
        if not log_path.exists():
            try:
                with open(log_path, "w", encoding="utf-8") as f:
                    json.dump([], f)
                self.logger.info(f"Created new log file: {self.log_file}")
            except Exception as e:
                self.logger.error(f"Failed to create log file: {e}")
                raise

    def send_message(self, user_text: str, image_path: Optional[str] = None) -> str:
        """
        Send a message to Claude with optional image attachment.

        Args:
            user_text: The user's message text
            image_path: Optional path to an image file

        Returns:
            Claude's response text

        Raises:
            Exception: If the API call fails after retries
        """
        if not user_text.strip():
            raise ValueError("User text cannot be empty")

        try:
            # Prepare message content
            message_content = [{"type": "text", "text": user_text}]

            if image_path:
                if not Path(image_path).exists():
                    raise FileNotFoundError(f"Image file not found: {image_path}")
                message_content.insert(0, self._encode_image(image_path))

            # Add user message to history and log
            user_msg = {"role": "user", "content": message_content}
            self.chat_history.append(user_msg)
            self._log_message(user_msg)

            # Manage chat history
            self._trim_history()

            # Send request with retry logic
            assistant_reply = self._send_request_with_retry()

            # Add assistant response to history and log
            assistant_msg = {
                "role": "assistant",
                "content": [{"type": "text", "text": assistant_reply}]
            }
            self.chat_history.append(assistant_msg)
            self._log_message(assistant_msg)

            # Trim history again
            self._trim_history()

            return assistant_reply

        except Exception as e:
            self.logger.error(f"Error in send_message: {e}")
            raise

    def _send_request_with_retry(self) -> str:
        """Send request to Bedrock with retry logic."""
        request_payload = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": self.config.max_tokens,
            "temperature": self.config.temperature,
            "system": self.system_prompt,
            "messages": self.chat_history
        }

        for attempt in range(self.config.retry_attempts):
            try:
                response = self.bedrock.invoke_model(
                    modelId=self.model_id,
                    body=json.dumps(request_payload)
                )

                model_output = json.loads(response["body"].read())

                # Update token usage if available
                if "usage" in model_output:
                    usage = model_output["usage"]
                    self.token_usage["input_tokens"] += usage.get("input_tokens", 0)
                    self.token_usage["output_tokens"] += usage.get("output_tokens", 0)

                return model_output["content"][0]["text"]

            except ClientError as e:
                error_code = e.response['Error']['Code']
                if error_code == 'ValidationException' and "image exceeds" in str(e):
                    return self._handle_large_image()
                elif attempt < self.config.retry_attempts - 1:
                    self.logger.warning(f"Request failed (attempt {attempt + 1}): {e}")
                    time.sleep(self.config.retry_delay * (2 ** attempt))  # Exponential backoff
                else:
                    raise
            except Exception as e:
                if attempt < self.config.retry_attempts - 1:
                    self.logger.warning(f"Request failed (attempt {attempt + 1}): {e}")
                    time.sleep(self.config.retry_delay * (2 ** attempt))
                else:
                    raise

    def _handle_large_image(self) -> str:
        """Handle image that exceeds size limit by compressing it."""
        self.logger.info("Compressing image due to size limit")

        # Find the image in the last user message
        last_message = self.chat_history[-1]
        image_content = None
        text_content = None

        for content in last_message["content"]:
            if content["type"] == "image":
                image_content = content
            elif content["type"] == "text":
                text_content = content

        if not image_content:
            raise ValueError("No image found in message to compress")

        # Decode and compress the image
        image_data = base64.b64decode(image_content["source"]["data"])
        compressed_data = self._compress_image_data(image_data)

        # Update the message with compressed image
        image_content["source"]["data"] = base64.b64encode(compressed_data).decode()

        # Retry the request
        return self._send_request_with_retry()

    def _compress_image_data(self, image_data: bytes) -> bytes:
        """Compress image data to reduce size."""
        with Image.open(io.BytesIO(image_data)) as img:
            # Convert to RGB if necessary
            if img.mode in ('RGBA', 'LA', 'P'):
                img = img.convert('RGB')

            # Resize if too large
            max_dimension = 1024
            if max(img.size) > max_dimension:
                ratio = max_dimension / max(img.size)
                new_size = tuple(int(dim * ratio) for dim in img.size)
                img = img.resize(new_size, Image.Resampling.LANCZOS)   # noqa

            # Compress
            buffer = io.BytesIO()
            img.save(buffer, format="JPEG", quality=self.config.image_compression_quality, optimize=True)
            return buffer.getvalue()

    def _trim_history(self):
        """Trim chat history to prevent exceeding limits."""
        # Trim by message count
        if len(self.chat_history) > self.config.max_history:
            # Remove pairs of messages (user + assistant) to maintain conversation flow
            messages_to_remove = len(self.chat_history) - self.config.max_history
            if messages_to_remove % 2 == 1:
                messages_to_remove += 1
            self.chat_history = self.chat_history[messages_to_remove:]

        # Trim by approximate token count
        total_chars = sum(len(json.dumps(msg)) for msg in self.chat_history)
        approx_tokens = total_chars // 4

        while approx_tokens > self.config.max_total_tokens and len(self.chat_history) > 2:
            # Remove the oldest pair of messages
            self.chat_history = self.chat_history[2:]
            total_chars = sum(len(json.dumps(msg)) for msg in self.chat_history)
            approx_tokens = total_chars // 4

    def _log_message(self, msg: Dict[str, Any]):
        """Persist a message to the JSON log file."""
        log_entry = {
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime()),
            "role": msg["role"],
            "content": msg["content"]
        }

        try:
            with open(self.log_file, "r", encoding="utf-8") as f:
                history = json.load(f)

            history.append(log_entry)

            with open(self.log_file, "w", encoding="utf-8") as f:
                json.dump(history, f, ensure_ascii=False, indent=2)

        except Exception as e:
            self.logger.error(f"Failed to log message: {e}")

    @staticmethod
    def _encode_image(image_path: str) -> Dict[str, Any]:
        """Encode an image file as Base64 for Claude multimodal input."""
        try:
            with open(image_path, 'rb') as f:
                encoded = base64.b64encode(f.read()).decode()

            # Determine media type based on file extension
            ext = Path(image_path).suffix.lower()
            media_type_map = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.gif': 'image/gif',
                '.webp': 'image/webp'
            }
            media_type = media_type_map.get(ext, 'image/jpeg')

            return {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": media_type,
                    "data": encoded
                }
            }
        except Exception as e:
            raise ValueError(f"Failed to encode image {image_path}: {e}")

    def update_system_prompt(self, new_prompt: str):
        """Update the system prompt for future conversations."""
        if not new_prompt.strip():
            raise ValueError("System prompt cannot be empty")

        self.system_prompt = new_prompt
        self.logger.info("System prompt updated successfully")
        print("✅ System prompt updated successfully.")

    def get_system_prompt(self) -> str:
        """Get the current system prompt."""
        return self.system_prompt

    def clear_history(self):
        """Clear the in-memory chat history."""
        self.chat_history = []
        self.logger.info("Chat history cleared from memory")
        print("✅ Chat history cleared from memory.")

    def get_token_usage(self) -> Dict[str, int]:
        """Get current token usage statistics."""
        return self.token_usage.copy()

    def reset_token_usage(self):
        """Reset token usage counters."""
        self.token_usage = {"input_tokens": 0, "output_tokens": 0}
        self.logger.info("Token usage counters reset")

    def export_chat_history(self, file_path: str):
        """Export current chat history to a file."""
        try:
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(self.chat_history, f, ensure_ascii=False, indent=2)
            self.logger.info(f"Chat history exported to {file_path}")
            print(f"✅ Chat history exported to {file_path}")
        except Exception as e:
            self.logger.error(f"Failed to export chat history: {e}")
            raise

    def load_chat_history(self, file_path: str):
        """Load chat history from a file."""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                self.chat_history = json.load(f)
            self.logger.info(f"Chat history loaded from {file_path}")
            print(f"✅ Chat history loaded from {file_path}")
        except Exception as e:
            self.logger.error(f"Failed to load chat history: {e}")
            raise

    def get_conversation_summary(self) -> Dict[str, Any]:
        """Get a summary of the current conversation."""
        user_messages = sum(1 for msg in self.chat_history if msg["role"] == "user")
        assistant_messages = sum(1 for msg in self.chat_history if msg["role"] == "assistant")

        return {
            "total_messages": len(self.chat_history),
            "user_messages": user_messages,
            "assistant_messages": assistant_messages,
            "token_usage": self.get_token_usage(),
            "model_id": self.model_id
        }

    def load_history(self, chat_history: List[Dict[str, Any]], append: bool = False, validate: bool = True):
        """
        Load chat history from external source with additional options.

        Args:
            chat_history: List of message dictionaries
            append: If True, append to existing history; if False, replace it
            validate: If True, validate and filter invalid messages
        """
        try:
            if not append:
                self.chat_history = []

            loaded_count = 0
            skipped_count = 0

            for msg in chat_history:
                try:
                    if validate and not self._validate_message(msg):
                        skipped_count += 1
                        continue

                    formatted_message = self._format_message(msg)
                    self.chat_history.append(formatted_message)
                    loaded_count += 1

                except Exception as e:
                    self.logger.warning(f"Error processing message: {e}")
                    skipped_count += 1
                    continue

            self.logger.info(f"Loaded {loaded_count} messages, skipped {skipped_count} invalid messages")

            # Trim history if it exceeds limits
            self._trim_history()

            return {
                "loaded": loaded_count,
                "skipped": skipped_count,
                "total_in_memory": len(self.chat_history)
            }

        except Exception as e:
            self.logger.error(f"Failed to load chat history: {e}")
            if not append:
                self.chat_history = []
            raise

    @staticmethod
    def _validate_message(msg: Dict[str, Any]) -> bool:
        """Validate a single message."""
        if not isinstance(msg, dict):
            return False

        role = msg.get('role')
        content = msg.get('content')

        if role not in ['user', 'assistant']:
            return False

        if not content:
            return False

        return True

    @staticmethod
    def _format_message(msg: Dict[str, Any]) -> Dict[str, Any]:
        """Format a message to the expected internal format."""
        role = msg.get('role')
        content = msg.get('content')

        # Convert content to the expected format
        if isinstance(content, str):
            formatted_content = [{"type": "text", "text": content}]
        elif isinstance(content, list):
            formatted_content = content
        else:
            raise ValueError(f"Unsupported content format: {type(content)}")

        return {
            "role": role,
            "content": formatted_content
        }


# Example usage and testing
if __name__ == "__main__":
    # Create custom configuration
    cfg = ChatConfig(
        max_history=20,
        temperature=0.1,
        claude_4=True
    )

    # Initialize client
    client = BedrockChatClient(cfg)

    # Test basic functionality
    print("Testing basic chat functionality...")
    response_test = client.send_message("请帮我写一个Python函数来计算两个数字的和")
    print("Response:", response_test)

    # Test with different language
    response_test = client.send_message("¿Puedes escribir una función en JavaScript para ordenar una lista?")
    print("Response:", response_test)

    # Show conversation summary
    summary = client.get_conversation_summary()
    print("Conversation Summary:", json.dumps(summary, indent=2))

    # Test token usage
    token_usage = client.get_token_usage()
    print("Token Usage:", token_usage)

