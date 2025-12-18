# ============================================
# routes/model.py - Model Management Routes
# ============================================
from flask import Blueprint, request, jsonify, session
from services.model_service import ModelService
from utils.decorators import login_required

model_bp = Blueprint('model', __name__)


@model_bp.route('/models', methods=['GET'])
@login_required
def get_available_models():
    """获取可用模型列表"""
    models = ModelService.get_available_models_for_user(session['user_id'])
    return jsonify(models)


@model_bp.route('/models/preference', methods=['GET'])
@login_required
def get_model_preference():
    """获取用户的模型偏好"""
    preference = ModelService.get_user_preference(session['user_id'])
    return jsonify(preference)


@model_bp.route('/models/preference', methods=['PUT'])
@login_required
def set_model_preference():
    """设置用户的默认模型"""
    data = request.json
    model_key = data.get('model_key', '').strip()
    
    if not model_key:
        return jsonify({'error': 'Model key is required'}), 400
    
    success, message = ModelService.set_user_preference(
        session['user_id'], 
        model_key
    )
    
    if success:
        return jsonify({'message': message})
    return jsonify({'error': message}), 400


@model_bp.route('/models/<model_key>', methods=['GET'])
@login_required
def get_model_details(model_key):
    """获取模型详细信息"""
    model_info = ModelService.get_model_info(model_key)
    
    if model_info:
        return jsonify(model_info)
    return jsonify({'error': 'Model not found'}), 404


@model_bp.route('/models/stats', methods=['GET'])
@login_required
def get_model_stats():
    """获取模型使用统计"""
    stats = ModelService.get_model_stats(session['user_id'])
    return jsonify(stats)