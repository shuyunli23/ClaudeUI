# ============================================
# models/session.py - Session Model (Updated with Model Selection)
# ============================================
from datetime import datetime
from . import db

class ChatSession(db.Model):
    """Chat Session Model with System Prompt and Model Support"""
    __tablename__ = 'chat_sessions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    prompt_id = db.Column(db.Integer, db.ForeignKey('system_prompts.id'), nullable=True)
    model_key = db.Column(db.String(100), default='claude-3.5-sonnet-v2')  # 新增：模型选择
    session_name = db.Column(db.String(100), default='New Chat')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    messages = db.relationship('ChatMessage', backref='session', lazy=True, cascade='all, delete-orphan')
    prompt = db.relationship('SystemPrompt', backref='sessions', lazy=True)
    
    def to_dict(self):
        """Convert to dictionary"""
        from .model_config import get_model_info
        
        model_info = get_model_info(self.model_key)
        
        return {
            'id': self.id,
            'name': self.session_name,
            'prompt_id': self.prompt_id,
            'prompt_name': self.prompt.name if self.prompt else None,
            'model_key': self.model_key,
            'model_name': model_info.get('name', 'Unknown Model'),
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
    
    def get_system_prompt(self):
        """Get the system prompt content for this session"""
        if self.prompt:
            return self.prompt.content
        return "You are a helpful AI assistant."
    
    def get_model_id(self):
        """Get the Bedrock model ID for this session"""
        from .model_config import get_model_id
        return get_model_id(self.model_key)