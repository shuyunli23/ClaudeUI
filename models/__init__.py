# ============================================
# models/__init__.py - Model Exports (Updated)
# ============================================
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

from .user import User
from .session import ChatSession
from .message import ChatMessage
from .prompt import SystemPrompt
from .model_config import ModelPreference
from .bedrock_chat_client import BedrockChatClient

__all__ = [
    'db', 
    'User', 
    'ChatSession', 
    'ChatMessage', 
    'SystemPrompt', 
    'ModelPreference', 
    'BedrockChatClient'
]