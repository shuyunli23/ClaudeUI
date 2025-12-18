# inspect_db.py
from app import create_app
from models import db, User, ChatSession, ChatMessage

# 1. Create an application instance (because app.py uses the factory pattern)
app = create_app()

# 2. Enter the application context
with app.app_context():
    print("=== Start database inspection ===")
    
    # Query all users
    users = User.query.all()
    
    if not users:
        print("No users found.")

    for u in users:
        print(f"\n👤 User ID: {u.id} | User name: {u.username} | Registration time: {u.created_at}")

        # Query the user's session
        # The sessions relationship is defined in the User model
        user_sessions = u.sessions
        
        if not user_sessions:
            print("(No session recorded)")
            continue

        for s in user_sessions:
            # Get additional session information (such as the model used)
            print(f"📂 Session ID: {s.id} | Name: {s.session_name} | Model: {s.model_key} | Updated on: {s.updated_at}")

            # Query messages in a conversation
            # The messages relationship is defined in the ChatSession model
            session_messages = s.messages
            
            if not session_messages:
                print("(Empty session, no message)")
                continue

            for m in session_messages:
                #In order to prevent the console from refreshing the screen, if the content is too long, the display will be truncated.
                content_display = m.content.replace('\n', ' ')
                if len(content_display) > 60:
                    content_display = content_display[:60] + "..."
                
                role_icon = "🤖" if m.role == "assistant" else "🙂"
                print(f"     {role_icon} [{m.role}] {content_display} ({m.timestamp})")

    print("\n=== Inspection ends ===")