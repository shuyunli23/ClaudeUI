# ============================================
# 7. services/auth_service.py - 认证服务
# ============================================
from werkzeug.security import generate_password_hash, check_password_hash
from models import db, User

class AuthService:
    """认证服务类"""
    
    @staticmethod
    def register_user(username, password):
        """
        注册新用户
        
        Args:
            username: 用户名
            password: 密码
            
        Returns:
            (success: bool, message: str, user: User|None)
        """
        # 验证用户名
        if len(username) < 3:
            return False, 'Username must be at least 3 characters long', None
        
        if len(username) > 20:
            return False, 'Username cannot exceed 20 characters', None
        
        # 验证密码
        if len(password) < 6:
            return False, 'Password must be at least 6 characters long', None
        
        # 检查用户是否存在
        if User.query.filter_by(username=username).first():
            return False, 'Username already exists', None
        
        try:
            # 创建新用户
            user = User(
                username=username,
                password_hash=generate_password_hash(password)
            )
            db.session.add(user)
            db.session.commit()
            return True, 'Registration successful', user
        except Exception as e:
            db.session.rollback()
            return False, f'Registration failed: {str(e)}', None
    
    @staticmethod
    def authenticate_user(username, password):
        """
        验证用户登录
        
        Args:
            username: 用户名
            password: 密码
            
        Returns:
            (success: bool, message: str, user: User|None)
        """
        user = User.query.filter_by(username=username).first()
        
        if user and check_password_hash(user.password_hash, password):
            return True, 'Login successful', user
        
        return False, 'Invalid username or password', None
    
    @staticmethod
    def delete_user(user_id, password):
        """
        删除用户账户
        
        Args:
            user_id: 用户ID
            password: 确认密码
            
        Returns:
            (success: bool, message: str)
        """
        user = User.query.get(user_id)
        if not user:
            return False, 'User not found'
        
        # 验证密码
        if not check_password_hash(user.password_hash, password):
            return False, 'Invalid password'
        
        try:
            db.session.delete(user)
            db.session.commit()
            return True, 'Account deleted successfully'
        except Exception as e:
            db.session.rollback()
            return False, f'Failed to delete account: {str(e)}'