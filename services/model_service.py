# ============================================
# services/model_service.py - Model Management Service
# ============================================
from models import db, ModelPreference
from models.model_config import AVAILABLE_MODELS, get_all_models, get_model_id
import boto3
from botocore.config import Config
import os


class ModelService:
    """模型管理服务"""
    
    @staticmethod
    def get_available_models_for_user(user_id: int) -> list:
        """
        获取用户可访问的模型列表
        
        Args:
            user_id: 用户ID
            
        Returns:
            可用模型列表
        """
        try:
            # 创建Bedrock客户端
            bedrock = ModelService._create_bedrock_client()
            
            # 获取AWS Bedrock可用模型
            response = bedrock.list_foundation_models(
                byProvider='anthropic',
                byOutputModality='TEXT'
            )
            
            available_model_ids = set(
                model['modelId'] 
                for model in response.get('modelSummaries', [])
            )
            
            # 过滤出用户可访问的模型
            accessible_models = []
            for key, model_info in AVAILABLE_MODELS.items():
                if model_info['id'] in available_model_ids:
                    accessible_models.append({
                        'key': key,
                        **model_info,
                        'available': True
                    })
                else:
                    accessible_models.append({
                        'key': key,
                        **model_info,
                        'available': False
                    })
            
            return accessible_models
            
        except Exception as e:
            print(f"Error fetching available models: {e}")
            # 返回所有配置的模型，标记为未验证
            return [
                {
                    'key': key,
                    **info,
                    'available': None  # 未验证
                }
                for key, info in AVAILABLE_MODELS.items()
            ]
    
    @staticmethod
    def _create_bedrock_client():
        """创建Bedrock客户端"""
        config = Config(
            region_name=os.getenv('AWS_DEFAULT_REGION', 'us-east-1'),
            retries={'max_attempts': 3}
        )
        
        aws_access_key = os.getenv('AWS_ACCESS_KEY_ID')
        aws_secret_key = os.getenv('AWS_SECRET_ACCESS_KEY')
        
        if aws_access_key and aws_secret_key:
            return boto3.client(
                'bedrock',
                region_name=config.region_name,
                aws_access_key_id=aws_access_key,
                aws_secret_access_key=aws_secret_key,
                config=config
            )
        else:
            return boto3.client('bedrock', config=config)
    
    @staticmethod
    def get_user_preference(user_id: int) -> dict:
        """
        获取用户的模型偏好
        
        Args:
            user_id: 用户ID
            
        Returns:
            模型偏好信息
        """
        preference = ModelPreference.query.filter_by(user_id=user_id).first()
        
        if preference:
            return preference.to_dict()
        else:
            # 返回默认偏好
            return {
                'user_id': user_id,
                'default_model_id': 'claude-3.5-sonnet-v2',
                'updated_at': None
            }
    
    @staticmethod
    def set_user_preference(user_id: int, model_key: str) -> tuple:
        """
        设置用户的默认模型
        
        Args:
            user_id: 用户ID
            model_key: 模型key
            
        Returns:
            (success: bool, message: str)
        """
        # 验证模型key是否有效
        if model_key not in AVAILABLE_MODELS:
            return False, 'Invalid model key'
        
        try:
            preference = ModelPreference.query.filter_by(user_id=user_id).first()
            
            if preference:
                preference.default_model_id = model_key
            else:
                preference = ModelPreference(
                    user_id=user_id,
                    default_model_id=model_key
                )
                db.session.add(preference)
            
            db.session.commit()
            return True, 'Model preference updated successfully'
            
        except Exception as e:
            db.session.rollback()
            return False, str(e)
    
    @staticmethod
    def get_model_info(model_key: str) -> dict:
        """
        获取模型详细信息
        
        Args:
            model_key: 模型key
            
        Returns:
            模型信息字典
        """
        return AVAILABLE_MODELS.get(model_key, AVAILABLE_MODELS['claude-3.5-sonnet-v2'])
    
    @staticmethod
    def get_model_stats(user_id: int) -> dict:
        """
        获取用户的模型使用统计
        
        Args:
            user_id: 用户ID
            
        Returns:
            统计信息
        """
        from models import ChatSession
        
        # 获取用户所有会话使用的模型
        sessions = ChatSession.query.filter_by(user_id=user_id).all()
        
        model_usage = {}
        for session in sessions:
            model_key = session.model_key or 'claude-3.5-sonnet-v2'
            model_usage[model_key] = model_usage.get(model_key, 0) + 1
        
        return {
            'total_sessions': len(sessions),
            'model_distribution': model_usage,
            'current_default': ModelService.get_user_preference(user_id)['default_model_id']
        }