# ============================================
# routes/session.py - Session Routes (Updated)
# ============================================
from flask import Blueprint, request, jsonify, session
from services.chat_service import ChatService
from utils.decorators import login_required

session_bp = Blueprint('session', __name__)

@session_bp.route('/sessions', methods=['GET'])
@login_required
def get_sessions():
    """Get all sessions for current user"""
    sessions = ChatService.get_user_sessions(session['user_id'])
    return jsonify(sessions)

@session_bp.route('/sessions', methods=['POST'])
@login_required
def create_session():
    """Create a new session with optional prompt selection"""
    data = request.json or {}
    session_name = data.get('name', 'New Chat')
    prompt_id = data.get('prompt_id')  # Optional: specific prompt to use
    model_key = data.get('model_key')
    
    success, message, chat_session = ChatService.create_session(
        session['user_id'], 
        session_name,
        prompt_id,
        model_key
    )
    
    if success:
        return jsonify(chat_session.to_dict()), 201
    return jsonify({'error': message}), 500

@session_bp.route('/sessions/<int:session_id>', methods=['GET'])
@login_required
def get_session(session_id):
    """Get session details including prompt info"""
    session_data = ChatService.get_session_with_prompt(session_id, session['user_id'])
    if session_data:
        return jsonify(session_data)
    return jsonify({'error': 'Session not found'}), 404

@session_bp.route('/sessions/<int:session_id>/messages', methods=['GET'])
@login_required
def get_messages(session_id):
    """Get all messages in a session"""
    messages = ChatService.get_session_messages(session_id, session['user_id'])
    if messages is None:
        return jsonify({'error': 'Session not found'}), 404
    return jsonify(messages)

@session_bp.route('/sessions/<int:session_id>', methods=['DELETE'])
@login_required
def delete_session(session_id):
    """Delete a session"""
    success, message = ChatService.delete_session(session_id, session['user_id'])
    if success:
        return jsonify({'message': message})
    return jsonify({'error': message}), 404

@session_bp.route('/sessions/<int:session_id>', methods=['PUT'])
@login_required
def update_session(session_id):
    """Update session (name or model)"""
    data = request.json
    
    update_params = {}
    if 'name' in data:
        new_name = data['name'].strip()
        if not new_name:
            return jsonify({'error': 'Session name cannot be empty'}), 400
        update_params['name'] = new_name
    
    if 'model_key' in data:
        update_params['model_key'] = data['model_key']
    
    success, message = ChatService.update_session(
        session_id, session['user_id'], **update_params
    )
    
    if success:
        return jsonify({'message': message})
    return jsonify({'error': message}), 404