// ============================================
// 9. static/js/components/ChatManager.js - 聊天管理
// ============================================
import { APIService } from '../services/api.js';
import { MessageRenderer } from './MessageRenderer.js';
import { eventBus } from '../utils/events.js';
import { CONFIG } from '../config.js';

export class ChatManager {
    constructor(chatBox, userInput, sendBtn) {
        this.chatBox = chatBox;
        this.userInput = userInput;
        this.sendBtn = sendBtn;
        this.renderer = new MessageRenderer(chatBox);
        this.isProcessing = false;
        this.typingIndicator = document.querySelector('.typing-indicator');
        
        // 图片上传相关
        this.selectedImage = null;
        this.selectedImageFile = null;
        this.imageInput = null;
        
        this.setupEventListeners();
    }
    
    /**
     * 设置事件监听
     */
    setupEventListeners() {
        // 发送按钮
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        
        // Ctrl+Enter 发送
        this.userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // 自动调整文本框高度
        this.userInput.addEventListener('input', () => {
            this.autoResizeTextarea();
        });
        
        // 监听会话切换事件
        eventBus.on('session:switched', (sessionId) => {
            this.loadSessionMessages(sessionId);
        });
        
        // 设置图片上传功能
        this.setupImageUpload();
    }
    
    /**
     * 设置图片上传功能
     */
    setupImageUpload() {
        // 创建隐藏的文件输入
        this.imageInput = document.createElement('input');
        this.imageInput.type = 'file';
        this.imageInput.accept = 'image/png,image/jpeg,image/jpg,image/gif,image/webp';
        this.imageInput.style.display = 'none';
        document.body.appendChild(this.imageInput);
        
        // 图片选择后的处理
        this.imageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.handleImageSelection(file);
            }
        });
        
        // 绑定上传按钮
        const uploadBtn = document.querySelector('.input-action-btn[title="Attach File"]');
        if (uploadBtn) {
            uploadBtn.title = 'Attach Image';
            uploadBtn.innerHTML = '<i class="fas fa-image"></i>';
            uploadBtn.onclick = () => this.imageInput.click();
        }
        
        // 拖拽上传
        this.setupDragAndDrop();
    }
    
    /**
     * 处理图片选择
     */
    handleImageSelection(file) {
        // 验证文件类型
        const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            alert('Invalid file type. Please select a PNG, JPG, GIF, or WebP image.');
            return;
        }
        
        // 验证文件大小（10MB）
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            alert('File too large. Maximum size is 10MB.');
            return;
        }
        
        // 读取并预览图片
        const reader = new FileReader();
        reader.onload = (e) => {
            this.selectedImage = e.target.result;
            this.selectedImageFile = file;
            this.showImagePreview(e.target.result, file.name);
        };
        reader.readAsDataURL(file);
    }
    
    /**
     * 显示图片预览
     */
    showImagePreview(imageData, fileName) {
        // 移除旧的预览
        const oldPreview = document.querySelector('.image-preview-container');
        if (oldPreview) {
            oldPreview.remove();
        }
        
        // 创建预览容器
        const previewContainer = document.createElement('div');
        previewContainer.className = 'image-preview-container';
        previewContainer.innerHTML = `
            <div class="image-preview">
                <img src="${imageData}" alt="${fileName}">
                <div class="image-preview-info">
                    <span class="image-name">${fileName}</span>
                    <button class="remove-image-btn" title="Remove image">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
        
        // 插入到输入框上方
        const inputContainer = document.querySelector('.chat-input-container');
        inputContainer.parentNode.insertBefore(previewContainer, inputContainer);
        
        // 绑定移除按钮
        const removeBtn = previewContainer.querySelector('.remove-image-btn');
        removeBtn.addEventListener('click', () => this.removeImage());
        
        // 高亮上传按钮
        const uploadBtn = document.querySelector('.input-action-btn[title="Attach Image"]');
        if (uploadBtn) {
            uploadBtn.classList.add('has-image');
        }
    }
    
    /**
     * 移除选中的图片
     */
    removeImage() {
        this.selectedImage = null;
        this.selectedImageFile = null;
        this.imageInput.value = '';
        
        const previewContainer = document.querySelector('.image-preview-container');
        if (previewContainer) {
            previewContainer.remove();
        }
        
        // 移除按钮高亮
        const uploadBtn = document.querySelector('.input-action-btn[title="Attach Image"]');
        if (uploadBtn) {
            uploadBtn.classList.remove('has-image');
        }
    }
    
    /**
     * 设置拖拽上传
     */
    setupDragAndDrop() {
        const chatBox = this.chatBox;
        
        // 阻止默认拖拽行为
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            chatBox.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            }, false);
        });
        
        // 拖拽进入
        chatBox.addEventListener('dragenter', (e) => {
            chatBox.classList.add('drag-over');
        });
        
        // 拖拽移动
        chatBox.addEventListener('dragover', (e) => {
            chatBox.classList.add('drag-over');
        });
        
        // 拖拽离开
        chatBox.addEventListener('dragleave', (e) => {
            // 检查是否真的离开了chatBox
            if (e.target === chatBox) {
                chatBox.classList.remove('drag-over');
            }
        });
        
        // 放下文件
        chatBox.addEventListener('drop', (e) => {
            chatBox.classList.remove('drag-over');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                const file = files[0];
                if (file.type.startsWith('image/')) {
                    this.handleImageSelection(file);
                } else {
                    alert('Please drop an image file.');
                }
            }
        });
    }
    
    /**
     * 发送消息（支持图片）
     */
    async sendMessage() {
        if (this.isProcessing) return;
        
        const message = this.userInput.value.trim();
        
        // 至少需要消息或图片
        if (!message && !this.selectedImageFile) return;
        
        // 获取当前会话ID
        const sessionId = window.chatUI.sessionManager.getCurrentSessionId();
        if (!sessionId) {
            alert('No active session. Please create a new chat.');
            return;
        }
        
        this.isProcessing = true;
        this.sendBtn.disabled = true;
        
        try {
            // 准备数据
            let requestData;
            let requestOptions;
            
            if (this.selectedImageFile) {
                // 使用 FormData 发送图片
                const formData = new FormData();
                formData.append('message', message || '[Image]');
                formData.append('session_id', sessionId);
                formData.append('image', this.selectedImageFile);
                
                requestData = formData;
                requestOptions = {
                    method: 'POST',
                    body: formData
                    // 不设置 Content-Type，让浏览器自动设置
                };
            } else {
                // 使用 JSON 发送纯文本
                requestData = {
                    message: message,
                    session_id: sessionId
                };
                requestOptions = {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(requestData)
                };
            }
            
            // 构建显示消息
            let displayMessage = message || '';
            if (this.selectedImageFile) {
                if (displayMessage) displayMessage += '\n\n';
                displayMessage += `📷 [Image: ${this.selectedImageFile.name}]`;
            }
            
            // 显示用户消息
            this.renderer.render('user', displayMessage);
            
            // 清空输入
            this.userInput.value = '';
            this.autoResizeTextarea();
            this.removeImage();
            
            // 显示输入指示器
            this.showTypingIndicator();
            
            // 发送到服务器
            const response = await fetch('/chat', requestOptions);
            
            this.hideTypingIndicator();
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Request failed');
            }
            
            const result = await response.json();
            
            // 显示AI响应
            this.renderer.render('bot', result.reply);
            
            // 如果是新会话的第一条消息，更新会话名称
            const updateMessage = message || 'Image chat';
            window.chatUI.sessionManager.updateSessionName(sessionId, updateMessage);
            
            // 自动滚动
            this.scrollToBottom();
            
        } catch (error) {
            this.hideTypingIndicator();
            this.renderer.render('bot', 'Error: ' + error.message);
            console.error('Send message error:', error);
        } finally {
            this.isProcessing = false;
            this.sendBtn.disabled = false;
            this.userInput.focus();
        }
    }
    
    /**
     * 加载会话消息
     */
    async loadSessionMessages(sessionId) {
        const result = await APIService.sessions.getMessages(sessionId);
        
        if (result.success) {
            this.chatBox.innerHTML = '';
            
            if (result.data.length === 0) {
                this.renderer.showWelcomeMessage();
                this.setupSuggestionChips();
            } else {
                result.data.forEach(msg => {
                    this.renderer.render(
                        msg.role === 'user' ? 'user' : 'bot',
                        msg.content
                    );
                });
            }
            
            this.scrollToBottom();
        }
    }
    
    /**
     * 设置建议按钮
     */
    setupSuggestionChips() {
        const chips = this.chatBox.querySelectorAll('.suggestion-chip');
        chips.forEach(chip => {
            chip.addEventListener('click', () => {
                this.userInput.value = chip.textContent;
                this.sendMessage();
            });
        });
    }
    
    /**
     * 自动调整文本框高度
     */
    autoResizeTextarea() {
        this.userInput.style.height = 'auto';
        this.userInput.style.height = Math.min(
            this.userInput.scrollHeight, 
            CONFIG.MAX_TEXTAREA_HEIGHT
        ) + 'px';
    }
    
    /**
     * 滚动到底部
     */
    scrollToBottom() {
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
    }
    
    /**
     * 显示输入指示器
     */
    showTypingIndicator() {
        if (this.typingIndicator) {
            this.typingIndicator.style.display = 'flex';
            this.scrollToBottom();
        }
    }
    
    /**
     * 隐藏输入指示器
     */
    hideTypingIndicator() {
        if (this.typingIndicator) {
            this.typingIndicator.style.display = 'none';
        }
    }
    
    /**
     * 清空聊天
     */
    clearChat() {
        if (confirm('Are you sure you want to clear the chat history?')) {
            this.renderer.clear();
            this.setupSuggestionChips();
        }
    }
    
    /**
     * 导出聊天记录
     */
    exportChat() {
        const messages = Array.from(this.chatBox.querySelectorAll('.message'));
        const content = messages.map(msg => {
            const role = msg.classList.contains('user') ? 'USER' : 'ASSISTANT';
            const text = msg.querySelector('.message-content').textContent;
            const time = msg.querySelector('.message-time')?.textContent || '';
            return `[${time}] ${role}: ${text}`;
        }).join('\n\n');
        
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat_export_${new Date().toISOString().slice(0, 10)}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }
    
    /**
     * 粘贴事件处理（支持粘贴图片）
     */
    setupPasteHandler() {
        this.userInput.addEventListener('paste', (e) => {
            const items = e.clipboardData.items;
            
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                
                // 检查是否是图片
                if (item.type.indexOf('image') !== -1) {
                    e.preventDefault();
                    
                    const blob = item.getAsFile();
                    this.handleImageSelection(blob);
                    
                    break;
                }
            }
        });
    }
}