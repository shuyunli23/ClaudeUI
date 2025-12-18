# ============================================
# services/prompt_service.py - Prompt Service
# ============================================
from models import db, SystemPrompt


class PromptService:
    """System Prompt Service"""
    
    # Default prompts that will be created for new users
    DEFAULT_PROMPTS = [
        {
            "name": "General Assistant",
            "content": "You are a helpful AI assistant. Be concise, accurate, and friendly.",
            "is_default": True
        },
        {
            "name": "Code Helper",
            "content": "You are a helpful AI assistant. Your explanations or responses may be in the user's preferred language. However, in code blocks, all comments and string literals must be in English.",
            "is_default": False
        },
        {
            "name": "Creative Writer",
            "content": "You are a creative writing assistant. Help users with storytelling, poetry, and creative content. Be imaginative and inspiring.",
            "is_default": False
        },
        {
            "name": "Data Analyst",
            "content": "You are a data analysis expert. Help users understand data, create visualizations, and derive insights. Be precise and analytical.",
            "is_default": False
        }
    ]
    
    @staticmethod
    def init_user_prompts(user_id):
        """Initialize default prompts for a new user"""
        try:
            # Check if user already has prompts
            existing = SystemPrompt.query.filter_by(user_id=user_id).first()
            if existing:
                return True, "User already has prompts"
            
            # Create default prompts
            for prompt_data in PromptService.DEFAULT_PROMPTS:
                prompt = SystemPrompt(
                    user_id=user_id,
                    name=prompt_data["name"],
                    content=prompt_data["content"],
                    is_default=prompt_data["is_default"]
                )
                db.session.add(prompt)
            
            db.session.commit()
            return True, "Default prompts created"
        except Exception as e:
            db.session.rollback()
            return False, str(e)
    
    @staticmethod
    def get_user_prompts(user_id):
        """Get all prompts for a user"""
        prompts = SystemPrompt.query.filter_by(user_id=user_id)\
            .order_by(SystemPrompt.is_default.desc(), SystemPrompt.updated_at.desc()).all()
        return [p.to_dict() for p in prompts]
    
    @staticmethod
    def get_prompt(prompt_id, user_id):
        """Get a specific prompt"""
        prompt = SystemPrompt.query.filter_by(id=prompt_id, user_id=user_id).first()
        return prompt.to_dict() if prompt else None
    
    @staticmethod
    def get_default_prompt(user_id):
        """Get the default prompt for a user"""
        prompt = SystemPrompt.query.filter_by(user_id=user_id, is_default=True).first()
        if not prompt:
            # Fallback to first prompt or create default
            prompt = SystemPrompt.query.filter_by(user_id=user_id).first()
            if not prompt:
                PromptService.init_user_prompts(user_id)
                prompt = SystemPrompt.query.filter_by(user_id=user_id, is_default=True).first()
        return prompt.to_dict() if prompt else None
    
    @staticmethod
    def create_prompt(user_id, name, content, is_default=False):
        """Create a new prompt"""
        try:
            # If setting as default, unset other defaults
            if is_default:
                SystemPrompt.query.filter_by(user_id=user_id, is_default=True)\
                    .update({'is_default': False})
            
            prompt = SystemPrompt(
                user_id=user_id,
                name=name,
                content=content,
                is_default=is_default
            )
            db.session.add(prompt)
            db.session.commit()
            return True, "Prompt created", prompt
        except Exception as e:
            db.session.rollback()
            return False, str(e), None
    
    @staticmethod
    def update_prompt(prompt_id, user_id, name=None, content=None, is_default=None):
        """Update an existing prompt"""
        prompt = SystemPrompt.query.filter_by(id=prompt_id, user_id=user_id).first()
        if not prompt:
            return False, "Prompt not found", None
        
        try:
            if name is not None:
                prompt.name = name
            if content is not None:
                prompt.content = content
            if is_default is not None:
                if is_default:
                    # Unset other defaults
                    SystemPrompt.query.filter_by(user_id=user_id, is_default=True)\
                        .update({'is_default': False})
                prompt.is_default = is_default
            
            db.session.commit()
            return True, "Prompt updated", prompt
        except Exception as e:
            db.session.rollback()
            return False, str(e), None
    
    @staticmethod
    def delete_prompt(prompt_id, user_id):
        """Delete a prompt"""
        prompt = SystemPrompt.query.filter_by(id=prompt_id, user_id=user_id).first()
        if not prompt:
            return False, "Prompt not found"
        
        # Don't allow deleting the only prompt
        count = SystemPrompt.query.filter_by(user_id=user_id).count()
        if count <= 1:
            return False, "Cannot delete the only prompt"
        
        try:
            was_default = prompt.is_default
            db.session.delete(prompt)
            
            # If deleted prompt was default, set another as default
            if was_default:
                another = SystemPrompt.query.filter_by(user_id=user_id).first()
                if another:
                    another.is_default = True
            
            db.session.commit()
            return True, "Prompt deleted"
        except Exception as e:
            db.session.rollback()
            return False, str(e)