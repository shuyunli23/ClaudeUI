# ============================================
# 13. app.py - 主应用（重构版）
# ============================================
from flask import Flask
from config import Config
from models import db
from routes import register_routes
import logging

logging.basicConfig(
    level=logging.INFO, 
    format="%(asctime)s [%(levelname)s] %(message)s"
)

def create_app(config_class=Config):
    """应用工厂函数"""
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # 初始化数据库
    db.init_app(app)
    
    # 注册路由
    register_routes(app)
    
    return app

if __name__ == "__main__":
    app = create_app()
    
    with app.app_context():
        db.create_all()
    
    app.run(
        host=Config.HOST, 
        port=Config.PORT, 
        debug=Config.DEBUG
    )