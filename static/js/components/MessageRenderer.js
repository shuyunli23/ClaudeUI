// ============================================
// 7. static/js/components/MessageRenderer.js - 消息渲染
// ============================================
import { MarkdownService } from '../services/markdown.js';
import { helpers } from '../utils/helpers.js';

export class MessageRenderer {
    constructor(chatBox) {
        this.chatBox = chatBox;
    }
    
    /**
     * 渲染消息
     */
    render(sender, text) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', sender);
        
        const messageContent = document.createElement('div');
        messageContent.classList.add('message-content');
        
        // 消息头部
        const header = this.createMessageHeader(sender);
        messageContent.appendChild(header);
        
        // 消息内容
        const content = this.formatMessage(text, sender === 'bot');
        messageContent.innerHTML += content;
        
        // 消息操作
        const actions = this.createMessageActions();
        
        messageDiv.appendChild(messageContent);
        messageDiv.appendChild(actions);
        
        this.chatBox.appendChild(messageDiv);
        
        return messageDiv;
    }
    
    /**
     * 创建消息头部
     */
    createMessageHeader(sender) {
        const header = document.createElement('div');
        header.classList.add('message-header');
        
        const avatar = document.createElement('div');
        avatar.classList.add('message-avatar');
        avatar.innerHTML = sender === 'user' ? 
            '<i class="fas fa-user"></i>' : 
            '<i class="fas fa-robot"></i>';
        
        const name = document.createElement('span');
        name.textContent = sender === 'user' ? 'You' : 'Claude';
        
        const time = document.createElement('span');
        time.classList.add('message-time');
        time.textContent = new Date().toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        header.appendChild(avatar);
        header.appendChild(name);
        header.appendChild(time);
        
        return header;
    }
    
    /**
     * 创建消息操作按钮
     */
    createMessageActions() {
        const actions = document.createElement('div');
        actions.classList.add('message-actions');
        actions.innerHTML = `
            <button class="message-action-btn" title="Copy" onclick="window.copyMessage(this)">
                <i class="fas fa-copy"></i>
            </button>
            <button class="message-action-btn" title="Edit" onclick="window.editMessage(this)">
                <i class="fas fa-edit"></i>
            </button>
            <button class="message-action-btn" title="Delete" onclick="window.deleteMessage(this)">
                <i class="fas fa-trash"></i>
            </button>
        `;
        return actions;
    }
    
    /**
     * 格式化消息
     */
    formatMessage(text, isBot) {
        if (!isBot) {
            // 用户消息：保留空格和换行
            return helpers.escapeHtml(text).replace(/\n/g, '<br>');
        }
        
        // Bot消息：解析Markdown
        return MarkdownService.parse(text);
    }
    
    /**
     * 显示欢迎消息
     */
    showWelcomeMessage() {
        this.chatBox.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">
                    <i class="fas fa-robot"></i>
                </div>
                <h3>Welcome to Claude Chat</h3>
                <p>How can I assist you today?</p>
                <div class="suggestions">
                    <button class="suggestion-chip">Explain quantum computing</button>
                    <button class="suggestion-chip">Write Python code</button>
                    <button class="suggestion-chip">Help with creative writing</button>
                    <button class="suggestion-chip">Analyze data</button>
                </div>
            </div>
        `;
    }
    
    /**
     * 清空消息
     */
    clear() {
        this.chatBox.innerHTML = '';
        this.showWelcomeMessage();
    }
}