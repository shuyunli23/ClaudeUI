// ============================================
// 13. static/js/components/UIManager.js - UI管理
// ============================================
import { CONFIG } from '../config.js';

export class UIManager {
    constructor() {
        this.setupMobileMenu();
        this.setupCharCounter();
        this.setupActionButtons();
    }
    
    /**
     * 设置移动端菜单
     */
    setupMobileMenu() {
        const menuToggle = document.querySelector('.menu-toggle');
        const sidebar = document.querySelector('.sidebar');
        
        if (menuToggle && sidebar) {
            menuToggle.addEventListener('click', () => {
                sidebar.classList.toggle('active');
            });
            
            // 点击外部关闭侧边栏
            document.addEventListener('click', (e) => {
                if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                    sidebar.classList.remove('active');
                }
            });
        }
    }
    
    /**
     * 设置字符计数器
     */
    setupCharCounter() {
        const userInput = document.getElementById('message');
        const charCounter = document.getElementById('char-count');
        
        if (userInput && charCounter) {
            userInput.addEventListener('input', () => {
                const length = userInput.value.length;
                charCounter.textContent = length;
                
                if (length > CONFIG.CHAR_DANGER_THRESHOLD) {
                    charCounter.style.color = 'var(--danger-color)';
                } else if (length > CONFIG.CHAR_WARN_THRESHOLD) {
                    charCounter.style.color = 'var(--warning-color)';
                } else {
                    charCounter.style.color = 'var(--text-muted)';
                }
            });
        }
    }
    
    /**
     * 设置操作按钮
     */
    setupActionButtons() {
        // 清空聊天
        const clearBtn = document.querySelector('.action-btn[title="Clear Chat"]');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                window.chatUI.chatManager.clearChat();
            });
        }
        
        // 导出聊天
        const exportBtn = document.querySelector('.action-btn[title="Export Chat"]');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                window.chatUI.chatManager.exportChat();
            });
        }
        
        // 设置
        const settingsBtn = document.getElementById('settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                window.chatUI.settingsManager.open();
            });
        }
        
        // 关闭设置模态框
        const modalClose = document.querySelector('.modal-close');
        if (modalClose) {
            modalClose.addEventListener('click', () => {
                window.chatUI.settingsManager.close();
            });
        }
        
        // 新建聊天
        const newChatBtn = document.querySelector('.new-chat-btn');
        if (newChatBtn) {
            newChatBtn.addEventListener('click', () => {
                window.chatUI.sessionManager.createNewSession();
                document.querySelector('.sidebar')?.classList.remove('active');
            });
        }
    }
}
