# ============================================
# models/model_config.py - Model Configuration
# ============================================
from datetime import datetime
from . import db

class ModelPreference(db.Model):
    """User model preferences"""
    __tablename__ = 'model_preferences'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    default_model_id = db.Column(db.String(200), nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'user_id': self.user_id,
            'default_model_id': self.default_model_id,
            'updated_at': self.updated_at.isoformat()
        }


# Supported model configurations
AVAILABLE_MODELS = {
    "claude-4-sonnet": {
        "id": "apac.anthropic.claude-sonnet-4-20250514-v1:0",
        "name": "Claude 4 Sonnet",
        "description": "The latest and smartest Claude model with the best performance",
        "context_window": 200000,
        "max_output": 8192 * 25,
        "supports_vision": True,
        "cost_tier": "premium"
    },
    "claude-3.5-sonnet-v2": {
        "id": "apac.anthropic.claude-3-5-sonnet-20241022-v2:0",
        "name": "Claude 3.5 Sonnet V2",
        "description": "Excellent choice balancing performance and cost",
        "context_window": 200000,
        "max_output": 8192 * 25,
        "supports_vision": True,
        "cost_tier": "standard"
    },
    "claude-3.5-sonnet": {
        "id": "anthropic.claude-3-5-sonnet-20240620-v1:0",
        "name": "Claude 3.5 Sonnet",
        "description": "The first generation version 3.5, stable and reliable",
        "context_window": 200000,
        "max_output": 4096 * 50,
        "supports_vision": True,
        "cost_tier": "standard"
    },
    "claude-3-opus": {
        "id": "anthropic.claude-3-opus-20240229-v1:0",
        "name": "Claude 3 Opus",
        "description": "Claude 3 series flagship model, excellent performance in complex tasks",
        "context_window": 200000,
        "max_output": 4096 * 50,
        "supports_vision": True,
        "cost_tier": "premium"
    },
    "claude-3-sonnet": {
        "id": "anthropic.claude-3-sonnet-20240229-v1:0",
        "name": "Claude 3 Sonnet",
        "description": "Balanced Claude 3 model",
        "context_window": 200000,
        "max_output": 4096 * 50,
        "supports_vision": True,
        "cost_tier": "standard"
    },
    "claude-3-haiku": {
        "id": "anthropic.claude-3-haiku-20240307-v1:0",
        "name": "Claude 3 Haiku",
        "description": "Fast, economical model for simple tasks",
        "context_window": 200000,
        "max_output": 4096 * 50,
        "supports_vision": True,
        "cost_tier": "economy"
    }
}


def get_model_info(model_key: str) -> dict:
    """Get model information"""
    return AVAILABLE_MODELS.get(model_key, AVAILABLE_MODELS["claude-3.5-sonnet-v2"])


def get_model_id(model_key: str) -> str:
    """Get model ID"""
    model_info = get_model_info(model_key)
    return model_info["id"]


def get_all_models() -> list:
    """Get all available models"""
    return [
        {
            "key": key,
            **info
        }
        for key, info in AVAILABLE_MODELS.items()
    ]


def validate_model_access(bedrock_client, model_id: str) -> bool:
    """Verify that the user has permission to access the model"""
    try:
        # Try to list available models
        response = bedrock_client.list_foundation_models()
        available_model_ids = [
            model['modelId'] 
            for model in response.get('modelSummaries', [])
        ]
        return model_id in available_model_ids
    except Exception as e:
        print(f"Error validating model access: {e}")
        return False