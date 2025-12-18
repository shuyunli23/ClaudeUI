# ============================================
# routes/chat.py - Chat Routes (Updated with Prompt Support)
# ============================================
from flask import Blueprint, request, jsonify, session
from services.chat_service import ChatService
from utils.decorators import login_required
from models import BedrockChatClient, ChatSession
import os
from werkzeug.utils import secure_filename
import uuid

chat_bp = Blueprint('chat', __name__)

UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_FILE_SIZE = 10 * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@chat_bp.route('/chat', methods=['POST'])
@login_required
def chat():
    """Handle chat messages with session-specific prompt and model"""
    try:
        has_file = 'image' in request.files
        
        if has_file:
            user_message = request.form.get('message', '').strip()
            session_id = request.form.get('session_id')
            image_file = request.files['image']
        else:
            data = request.json
            user_message = data.get('message', '').strip()
            session_id = data.get('session_id')
            image_file = None
        
        if not user_message:
            return jsonify({'error': 'Message cannot be empty'}), 400
        
        if not session_id:
            return jsonify({'error': 'Session ID is required'}), 400
        
        # Get session with prompt
        chat_session = ChatService.get_session(session_id, session['user_id'])
        if not chat_session:
            return jsonify({'error': 'Session not found'}), 404
        
        # Get the system prompt for this session
        system_prompt = chat_session.get_system_prompt()
        model_id = chat_session.get_model_id()
        
        # Handle image upload
        image_path = None
        if image_file and image_file.filename:
            if not allowed_file(image_file.filename):
                return jsonify({'error': 'Invalid file type'}), 400
            
            image_file.seek(0, os.SEEK_END)
            if image_file.tell() > MAX_FILE_SIZE:
                return jsonify({'error': 'File too large'}), 400
            image_file.seek(0)
            
            filename = secure_filename(image_file.filename)
            unique_filename = f"{uuid.uuid4()}_{filename}"
            image_path = os.path.join(UPLOAD_FOLDER, unique_filename)
            image_file.save(image_path)
        
        # Get chat history
        messages = ChatService.get_session_messages(session_id, session['user_id']) or []
        
        # Create chat client with session's system prompt
        chat_client = BedrockChatClient(model_id=model_id)
        chat_client.update_system_prompt(system_prompt)  # Use session's prompt
        chat_client.load_history([{'role': m['role'], 'content': m['content']} for m in messages])
        
        # Send message
        reply = chat_client.send_message(user_message, image_path=image_path)
        
        # Cleanup temp image
        if image_path and os.path.exists(image_path):
            try:
                os.remove(image_path)
            except:
                pass
        
        # Save messages
        user_content = f"{user_message}\n[Image attached]" if image_path else user_message
        ChatService.save_message(session_id, 'user', user_content)
        ChatService.save_message(session_id, 'assistant', reply)
        
        return jsonify({
            'reply': reply,
            'had_image': bool(image_path)
        })
    
    except Exception as e:
        if 'image_path' in locals() and image_path and os.path.exists(image_path):
            try:
                os.remove(image_path)
            except:
                pass
        return jsonify({'error': str(e)}), 500


@chat_bp.route('/sessions/<int:session_id>/prompt', methods=['PUT'])
@login_required
def update_session_prompt(session_id):
    """Update the prompt for a session"""
    data = request.json
    prompt_id = data.get('prompt_id')
    
    success, message = ChatService.update_session_prompt(
        session_id, session['user_id'], prompt_id
    )
    
    if success:
        return jsonify({'message': message})
    return jsonify({'error': message}), 404