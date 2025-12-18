# ============================================
# routes/prompt.py - Prompt Routes
# ============================================
from flask import Blueprint, request, jsonify, session
from services.prompt_service import PromptService
from utils.decorators import login_required

prompt_bp = Blueprint('prompt', __name__)

@prompt_bp.route('/prompts', methods=['GET'])
@login_required
def get_prompts():
    """Get all prompts for current user"""
    prompts = PromptService.get_user_prompts(session['user_id'])
    return jsonify(prompts)

@prompt_bp.route('/prompts/default', methods=['GET'])
@login_required
def get_default_prompt():
    """Get the default prompt"""
    prompt = PromptService.get_default_prompt(session['user_id'])
    if prompt:
        return jsonify(prompt)
    return jsonify({'error': 'No default prompt found'}), 404

@prompt_bp.route('/prompts/<int:prompt_id>', methods=['GET'])
@login_required
def get_prompt(prompt_id):
    """Get a specific prompt"""
    prompt = PromptService.get_prompt(prompt_id, session['user_id'])
    if prompt:
        return jsonify(prompt)
    return jsonify({'error': 'Prompt not found'}), 404

@prompt_bp.route('/prompts', methods=['POST'])
@login_required
def create_prompt():
    """Create a new prompt"""
    data = request.json
    name = data.get('name', '').strip()
    content = data.get('content', '').strip()
    is_default = data.get('is_default', False)
    
    if not name:
        return jsonify({'error': 'Prompt name is required'}), 400
    if not content:
        return jsonify({'error': 'Prompt content is required'}), 400
    if len(name) > 100:
        return jsonify({'error': 'Prompt name too long (max 100 chars)'}), 400
    
    success, message, prompt = PromptService.create_prompt(
        session['user_id'], name, content, is_default
    )
    
    if success:
        return jsonify(prompt.to_dict()), 201
    return jsonify({'error': message}), 500

@prompt_bp.route('/prompts/<int:prompt_id>', methods=['PUT'])
@login_required
def update_prompt(prompt_id):
    """Update an existing prompt"""
    data = request.json
    name = data.get('name')
    content = data.get('content')
    is_default = data.get('is_default')
    
    if name is not None:
        name = name.strip()
        if not name:
            return jsonify({'error': 'Prompt name cannot be empty'}), 400
        if len(name) > 100:
            return jsonify({'error': 'Prompt name too long (max 100 chars)'}), 400
    
    if content is not None:
        content = content.strip()
        if not content:
            return jsonify({'error': 'Prompt content cannot be empty'}), 400
    
    success, message, prompt = PromptService.update_prompt(
        prompt_id, session['user_id'], name, content, is_default
    )
    
    if success:
        return jsonify(prompt.to_dict())
    return jsonify({'error': message}), 404

@prompt_bp.route('/prompts/<int:prompt_id>', methods=['DELETE'])
@login_required
def delete_prompt(prompt_id):
    """Delete a prompt"""
    success, message = PromptService.delete_prompt(prompt_id, session['user_id'])
    
    if success:
        return jsonify({'message': message})
    return jsonify({'error': message}), 400