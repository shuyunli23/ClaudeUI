# ============================================
# routes/__init__.py - Route Registration (Updated)
# ============================================
def register_routes(app):
    """Register all routes"""
    from .auth import auth_bp
    from .session import session_bp
    from .chat import chat_bp
    from .prompt import prompt_bp
    from .model import model_bp
    
    app.register_blueprint(auth_bp)
    app.register_blueprint(session_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(prompt_bp)
    app.register_blueprint(model_bp)