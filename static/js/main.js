// ============================================
// main.js - Main Entry File (Updated with Prompts)
// ============================================
import { LibraryLoader } from './components/LibraryLoader.js';
import { SessionManager } from './components/SessionManager.js';
import { ChatManager } from './components/ChatManager.js';
import { SettingsManager } from './components/SettingsManager.js';
import { UserManager } from './components/UserManager.js';
import { ThemeManager } from './components/ThemeManager.js';
import { UIManager } from './components/UIManager.js';
import { PromptManager } from './components/PromptManager.js';
import { PromptSelector } from './components/PromptSelector.js';
import { ModelSelector } from './components/ModelSelector.js';
import { APIService } from './services/api.js';

class ChatUI {
    constructor() {
        this.sessionManager = null;
        this.chatManager = null;
        this.settingsManager = null;
        this.userManager = null;
        this.themeManager = null;
        this.uiManager = null;
        this.promptManager = null;
        this.promptSelector = null;
        this.modelSelector = null;
    }
    
    async init() {
        try {
            // Load external libraries
            await LibraryLoader.loadAll();
            
            // Initialize managers
            this.themeManager = new ThemeManager();
            this.settingsManager = new SettingsManager();
            this.uiManager = new UIManager();
            
            // Initialize prompt managers
            this.promptManager = new PromptManager();
            this.promptSelector = new PromptSelector();
            this.modelSelector = new ModelSelector();
            
            this.sessionManager = new SessionManager(
                document.querySelector('.session-list'),
                this.promptSelector, // Pass prompt selector
                this.modelSelector
            );
            
            this.chatManager = new ChatManager(
                document.getElementById('chat-box'),
                document.getElementById('message'),
                document.getElementById('send-btn')
            );
            
            this.userManager = new UserManager();
            
            // Initialize user prompts
            await this.initUserPrompts();
            
            // Load data
            await this.userManager.loadUserInfo();
            await this.sessionManager.loadSessions();
            
            // Setup global helpers
            this.setupGlobalHelpers();
            
            // Setup prompt button
            this.setupPromptButton();

            // Setup model button
            this.setupModelButton();
            
            console.log('ChatUI initialized successfully');
        } catch (error) {
            console.error('Failed to initialize ChatUI:', error);
        }
    }
    
    async initUserPrompts() {
        // Try to load prompts, if none exist the server will create defaults
        try {
            const result = await APIService.request('/prompts');
            if (!result.success || result.data.length === 0) {
                // Initialize default prompts via API
                await APIService.request('/prompts/default');
            }
        } catch (error) {
            console.error('Failed to init prompts:', error);
        }
    }
    
    setupPromptButton() {
        // Add prompt management button to header
        const headerActions = document.querySelector('.header-actions');
        if (headerActions) {
            const promptBtn = document.createElement('button');
            promptBtn.className = 'action-btn';
            promptBtn.title = 'Manage Prompts';
            promptBtn.innerHTML = '<i class="fas fa-magic"></i>';
            promptBtn.addEventListener('click', () => this.promptManager.open());
            
            // Insert before settings button
            const settingsBtn = document.getElementById('settings-btn');
            if (settingsBtn) {
                headerActions.insertBefore(promptBtn, settingsBtn);
            } else {
                headerActions.appendChild(promptBtn);
            }
        }
    }

    setupModelButton() {
        const headerActions = document.querySelector('.header-actions');
        if (headerActions) {
            const modelBtn = document.createElement('button');
            modelBtn.className = 'action-btn';
            modelBtn.title = 'Model Settings';
            modelBtn.innerHTML = '<i class="fas fa-microchip"></i>';
            modelBtn.addEventListener('click', () => {
                const session = this.sessionManager.getCurrentSession();
                if (session) {
                    this.sessionManager.changeSessionModel(session.id);
                }
            });
            
            const settingsBtn = document.getElementById('settings-btn');
            if (settingsBtn) {
                headerActions.insertBefore(modelBtn, settingsBtn);
            } else {
                headerActions.appendChild(modelBtn);
            }
        }
    }
    
    setupGlobalHelpers() {
        // Copy code
        window.copyCode = (button, code) => {
            const decodedCode = code
                .replace(/\\n/g, "\n")
                .replace(/\\'/g, "'")
                .replace(/\\"/g, '"');
            
            navigator.clipboard.writeText(decodedCode).then(() => {
                button.classList.add('copied');
                button.innerHTML = '<i class="fas fa-check"></i> Copied!';
                setTimeout(() => {
                    button.classList.remove('copied');
                    button.innerHTML = '<i class="fas fa-copy"></i> Copy';
                }, 2000);
            });
        };
        
        // Copy message
        window.copyMessage = (button) => {
            const messageContent = button.closest('.message').querySelector('.message-content');
            const text = messageContent.textContent;
            navigator.clipboard.writeText(text).then(() => {
                button.innerHTML = '<i class="fas fa-check"></i>';
                setTimeout(() => {
                    button.innerHTML = '<i class="fas fa-copy"></i>';
                }, 2000);
            });
        };
        
        // Edit message
        window.editMessage = (button) => {
            alert('Edit feature coming soon!');
        };
        
        // Delete message
        window.deleteMessage = (button) => {
            if (confirm('Delete this message?')) {
                button.closest('.message').remove();
            }
        };
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    window.chatUI = new ChatUI();
    await window.chatUI.init();
});