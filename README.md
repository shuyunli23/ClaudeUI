# Claude Chat Web UI 🤖

A modern AI chat web application built with **Python Flask** and **AWS Bedrock**. It provides an elegant, ChatGPT-like user interface that allows users to interact with Anthropic's Claude model family (including Claude 3.5 Sonnet, Haiku, Opus, etc.), supporting multimodal interactions (images), system prompt management, and multi-session capabilities.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.8+-blue.svg)
![Flask](https://img.shields.io/badge/framework-Flask-green.svg)
![AWS Bedrock](https://img.shields.io/badge/AI-AWS%20Bedrock-orange.svg)

## ✨ Key Features

*   **🔐 User Authentication**: Secure user registration, login, logout, and account deletion functionality.
*   **💬 Multi-Session Management**: Create new chats, rename conversations, delete history, and auto-save chat records.
*   **🧠 Multi-Model Support**:
    *   Support for Claude 3.5 Sonnet (v1/v2), Claude 3 Opus, Claude 3 Haiku, etc.
    *   Visual model selector displaying cost tiers (Premium, Standard, Economy) and capabilities.
    *   Ability to set a default model preference per user.
*   **🎨 System Prompts**:
    *   Built-in roles (General Assistant, Coding Expert, Creative Writer, etc.).
    *   Create, edit, and delete custom system prompts.
    *   Select specific personas when starting a new chat.
*   **👁️ Multimodal Support**: Upload images for visual analysis (Claude Vision capabilities).
*   **💻 Code & Markdown**:
    *   Full Markdown rendering support.
    *   Syntax highlighting for code blocks (Atom One Dark theme).
    *   One-click code copying.
*   **⚙️ Personalization**:
    *   Dark/Light theme toggle.
    *   Font size adjustment.
    *   Settings persistence.
*   **📱 Responsive Design**: Fully optimized for desktop, tablet, and mobile devices.

## 🛠️ Tech Stack

*   **Backend**: Python, Flask, SQLAlchemy (SQLite), AWS Boto3 (Bedrock Runtime)
*   **Frontend**: HTML5, CSS3, ES6 JavaScript (Modular)
*   **Libraries**: FontAwesome, Highlight.js, Marked.js

## 🚀 Quick Start

### 1. Prerequisites

*   Python 3.8 or higher.
*   A valid AWS Account with **Bedrock access enabled** (specifically for Anthropic Claude models).

### 2. Clone the Repository

```bash
git clone https://github.com/shuyunli23/ClaudeUI.git
cd ChatUI
```

### 3. Install Dependencies

It is recommended to use a virtual environment:

```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment (Windows)
.venv\Scripts\activate

# Activate virtual environment (macOS/Linux)
source .venv/bin/activate

# Install requirements
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the project root (or inside the `instance/` folder) and add your AWS credentials:

**File: ChatUI/instance/.env** (Recommended) or **ChatUI/.env**

```ini
# AWS Credentials (Must have Bedrock access)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_DEFAULT_REGION=us-east-1  # Or any region supporting Claude models (e.g., us-west-2)

# App Configuration (Optional)
SECRET_KEY=your-super-secret-key-change-this
DATABASE_URL=sqlite:///chat_app.db
FLASK_DEBUG=1
```

### 5. Initialize and Run

Run the application. The system will automatically initialize the SQLite database.

```bash
python app.py
```

### 6. Access the Application

Open your browser and navigate to:
`http://localhost:8888` (Default port)

---

## 📂 Project Structure

```text
ChatUI/
├── app.py                  # Application factory and entry point
├── config.py               # Configuration settings
├── models/                 # Database models & AWS Client
│   ├── bedrock_chat_client.py # AWS Bedrock interaction logic
│   ├── user.py             # User model
│   ├── session.py          # Session model
│   ├── message.py          # Message model
│   └── ...
├── routes/                 # Route controllers (Blueprints)
│   ├── auth.py             # Authentication routes
│   ├── chat.py             # Core chat logic
│   ├── session.py          # Session management
│   └── ...
├── services/               # Business logic layer
├── static/                 # Static assets
│   ├── css/                # Modular CSS files
│   └── js/                 # ES6 JavaScript modules
│       ├── components/     # UI Components (ChatManager, SettingsManager, etc.)
│       ├── services/       # Frontend API wrappers
│       └── main.js         # Frontend entry point
├── templates/              # HTML Templates
│   ├── index.html          # Main chat interface
│   ├── login.html          # Login page
│   └── register.html       # Registration page
└── requirements.txt        # Python dependencies
```

## ⚠️ Troubleshooting

**1. UI buttons not working / Page not loading correctly?**
*   Ensure you have fixed the JavaScript import error (specifically checking `SettingsManager.js` content).
*   Try a hard refresh in your browser (`Ctrl + F5` or `Cmd + Shift + R`) to clear the cache.

**2. "AccessDeniedException" Error?**
*   Check if your credentials in `.env` are correct.
*   Log in to the **AWS Console -> Bedrock -> Model access** and ensure you have requested and been granted access to the Claude model family.

**3. Image upload failed?**
*   AWS Bedrock has limits on image size and dimensions. The app attempts to compress images automatically, but try uploading smaller images (under 5MB) if issues persist.
*   Ensure the currently selected model supports Vision (e.g., Claude 3 Sonnet).

## 🤝 Contribution

Contributions, issues, and feature requests are welcome!

## 📄 License

This project is licensed under the MIT License.
