# ============================================
# services/chat_service.py - Chat Service (Updated)
# ============================================
from models import db, ChatSession, ChatMessage, SystemPrompt
from datetime import datetime

class ChatService:
    """Chat Service with Prompt Support"""
    
    @staticmethod
    def get_user_sessions(user_id):
        """Get all sessions for a user"""
        sessions = ChatSession.query.filter_by(user_id=user_id)\
            .order_by(ChatSession.updated_at.desc()).all()
        return [s.to_dict() for s in sessions]
    
    @staticmethod
    def create_session(user_id, session_name='New Chat', prompt_id=None, model_key=None):
        """Create a new session with optional prompt and model"""
        try:
            if prompt_id is None:
                default_prompt = SystemPrompt.query.filter_by(
                    user_id=user_id, is_default=True
                ).first()
                if default_prompt:
                    prompt_id = default_prompt.id
            
            if model_key is None:
                # Use user's default model preference
                from models.model_config import ModelPreference
                preference = ModelPreference.query.filter_by(user_id=user_id).first()
                model_key = preference.default_model_id if preference else 'claude-3.5-sonnet-v2'
            
            if prompt_id:
                prompt = SystemPrompt.query.filter_by(
                    id=prompt_id, user_id=user_id
                ).first()
                if not prompt:
                    prompt_id = None
            
            session = ChatSession(
                user_id=user_id, 
                session_name=session_name,
                prompt_id=prompt_id,
                model_key=model_key
            )
            db.session.add(session)
            db.session.commit()
            return True, 'Session created', session
        except Exception as e:
            db.session.rollback()
            return False, str(e), None

    @staticmethod
    def update_session(session_id, user_id, **kwargs):
        """Update session with flexible parameters"""
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return False, 'Session not found'
        
        try:
            if 'name' in kwargs:
                session.session_name = kwargs['name']
            if 'model_key' in kwargs:
                session.model_key = kwargs['model_key']
            
            session.updated_at = datetime.utcnow()
            db.session.commit()
            return True, 'Session updated'
        except Exception as e:
            db.session.rollback()
            return False, str(e)
    
    @staticmethod
    def get_session(session_id, user_id):
        """Get a session by ID"""
        return ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    
    @staticmethod
    def get_session_messages(session_id, user_id):
        """Get all messages in a session"""
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return None
        
        messages = ChatMessage.query.filter_by(session_id=session_id)\
            .order_by(ChatMessage.timestamp).all()
        return [m.to_dict() for m in messages]
    
    @staticmethod
    def get_session_with_prompt(session_id, user_id):
        """Get session info including prompt content"""
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return None
        
        return {
            **session.to_dict(),
            'system_prompt': session.get_system_prompt()
        }
    
    @staticmethod
    def update_session_prompt(session_id, user_id, prompt_id):
        """Update the prompt for a session"""
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return False, 'Session not found'
        
        # Verify prompt belongs to user
        if prompt_id:
            prompt = SystemPrompt.query.filter_by(id=prompt_id, user_id=user_id).first()
            if not prompt:
                return False, 'Prompt not found'
        
        try:
            session.prompt_id = prompt_id
            session.updated_at = datetime.utcnow()
            db.session.commit()
            return True, 'Session prompt updated'
        except Exception as e:
            db.session.rollback()
            return False, str(e)
    
    @staticmethod
    def delete_session(session_id, user_id):
        """Delete a session"""
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return False, 'Session not found'
        
        try:
            db.session.delete(session)
            db.session.commit()
            return True, 'Session deleted'
        except Exception as e:
            db.session.rollback()
            return False, str(e)
    
    @staticmethod
    def update_session_name(session_id, user_id, new_name):
        """Update session name"""
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return False, 'Session not found'
        
        try:
            session.session_name = new_name
            session.updated_at = datetime.utcnow()
            db.session.commit()
            return True, 'Session updated'
        except Exception as e:
            db.session.rollback()
            return False, str(e)
    
    @staticmethod
    def save_message(session_id, role, content):
        """Save a message to a session"""
        try:
            message = ChatMessage(session_id=session_id, role=role, content=content)
            db.session.add(message)
            
            session = ChatSession.query.get(session_id)
            if session:
                session.updated_at = datetime.utcnow()
            
            db.session.commit()
            return True, message
        except Exception as e:
            db.session.rollback()
            return False, None