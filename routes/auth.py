# ============================================
# 10. routes/auth.py - 认证路由
# ============================================
from flask import Blueprint, request, jsonify, session, render_template, redirect, url_for
from services.auth_service import AuthService
from utils.decorators import login_required

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/')
def index():
    """主页"""
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    return render_template('index.html')

@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    """用户注册"""
    if request.method == 'GET':
        return render_template('register.html')
    
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    
    if not all([username, password]):
        return jsonify({'error': 'Please fill in all fields'}), 400
    
    success, message, user = AuthService.register_user(username, password)
    
    if success:
        return jsonify({'message': message}), 201
    return jsonify({'error': message}), 400

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    """用户登录"""
    if request.method == 'GET':
        return render_template('login.html')
    
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    
    if not all([username, password]):
        return jsonify({'error': 'Please enter username and password'}), 400
    
    success, message, user = AuthService.authenticate_user(username, password)
    
    if success:
        session['user_id'] = user.id
        session['username'] = user.username
        return jsonify({'message': message}), 200
    
    return jsonify({'error': message}), 401

@auth_bp.route('/logout', methods=['GET', 'POST'])
def logout():
    """用户登出"""
    session.clear()
    if request.method == 'POST':
        return jsonify({'message': 'Logged out successfully'}), 200
    return redirect(url_for('auth.login'))

@auth_bp.route('/user/info', methods=['GET'])
@login_required
def get_user_info():
    """获取用户信息"""
    from models import User
    user = User.query.get(session['user_id'])
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'name': user.username, 'username': user.username})

@auth_bp.route('/user/delete', methods=['DELETE'])
@login_required
def delete_account():
    """删除用户账户"""
    data = request.json
    password = data.get('password', '').strip()
    
    if not password:
        return jsonify({'error': 'Password is required'}), 400
    
    success, message = AuthService.delete_user(session['user_id'], password)
    
    if success:
        session.clear()
        return jsonify({'message': message}), 200
    return jsonify({'error': message}), 401