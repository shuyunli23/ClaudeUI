# ============================================
# 1. config.py - 配置文件
# ============================================
import os

class Config:
    """应用配置"""
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'your-secret-key-here'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'sqlite:///chat_app.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # 应用配置
    HOST = '0.0.0.0'
    PORT = 8888
    DEBUG = True
    
    # 消息配置
    MAX_MESSAGE_LENGTH = 100000
    SESSION_NAME_MAX_LENGTH = 100