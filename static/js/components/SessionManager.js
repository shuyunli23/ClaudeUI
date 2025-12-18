// ============================================
// SessionManager.js - Session Management (Updated with Model Selection)
// ============================================
import { APIService } from '../services/api.js';
import { helpers } from '../utils/helpers.js';
import { eventBus } from '../utils/events.js';

export class SessionManager {
    constructor(sessionList, promptSelector = null, modelSelector = null) {
        this.sessionList = sessionList;
        this.promptSelector = promptSelector;
        this.modelSelector = modelSelector;
        this.sessions = [];
        this.currentSessionId = null;
        this.isLoading = false;
        
        this.setupNewChatButton();
    }
    
    setupNewChatButton() {
        const newChatBtn = document.querySelector('.new-chat-btn');
        if (newChatBtn) {
            const newBtn = newChatBtn.cloneNode(true);
            newChatBtn.parentNode.replaceChild(newBtn, newChatBtn);
            
            newBtn.addEventListener('click', () => {
                this.showNewSessionDialog();
                document.querySelector('.sidebar')?.classList.remove('active');
            });
        }
    }
    
    async showNewSessionDialog() {
        // First select prompt
        if (this.promptSelector) {
            this.promptSelector.open(async (promptId) => {
                // Then select model
                if (this.modelSelector) {
                    const defaultModel = await this.modelSelector.getDefaultModel();
                    this.modelSelector.open(defaultModel, async (modelKey) => {
                        await this.createNewSession('New Chat', promptId, modelKey);
                    });
                } else {
                    await this.createNewSession('New Chat', promptId);
                }
            });
        } else {
            await this.createNewSession();
        }
    }
    
    async loadSessions() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoading();
        
        const result = await APIService.sessions.list();
        
        if (result.success) {
            this.sessions = result.data;
            this.render();
            
            if (this.sessions.length > 0) {
                await this.switchToSession(this.sessions[0].id);
            } else {
                this.showNewSessionDialog();
            }
        } else {
            this.showError(result.error);
        }
        
        this.isLoading = false;
    }
    
    async createNewSession(name = 'New Chat', promptId = null, modelKey = null) {
        const body = { name };
        if (promptId) body.prompt_id = promptId;
        if (modelKey) body.model_key = modelKey;
        
        const result = await APIService.request('/sessions', {
            method: 'POST',
            body: JSON.stringify(body)
        });
        
        if (result.success) {
            this.sessions.unshift(result.data);
            this.render();
            await this.switchToSession(result.data.id);
            return result.data;
        } else {
            alert('Failed to create session: ' + result.error);
            return null;
        }
    }
    
    async switchToSession(sessionId) {
        if (this.currentSessionId === sessionId) return;
        
        this.currentSessionId = sessionId;
        this.updateActiveSession();
        
        // Update indicators in header
        this.updatePromptIndicator(sessionId);
        this.updateModelIndicator(sessionId);
        
        eventBus.emit('session:switched', sessionId);
    }
    
    updatePromptIndicator(sessionId) {
        const session = this.sessions.find(s => s.id === sessionId);
        let indicator = document.querySelector('.prompt-indicator');
        
        if (session && session.prompt_name) {
            if (!indicator) {
                const headerContent = document.querySelector('.header-content');
                if (headerContent) {
                    indicator = document.createElement('div');
                    indicator.className = 'prompt-indicator';
                    indicator.innerHTML = `
                        <i class="fas fa-magic"></i>
                        <span class="prompt-indicator-name">${helpers.escapeHtml(session.prompt_name)}</span>
                    `;
                    indicator.addEventListener('click', () => {
                        window.chatUI?.promptManager?.open();
                    });
                    headerContent.appendChild(indicator);
                }
            } else {
                indicator.querySelector('.prompt-indicator-name').textContent = session.prompt_name;
            }
        } else if (indicator) {
            indicator.querySelector('.prompt-indicator-name').textContent = 'Default';
        }
    }
    
    updateModelIndicator(sessionId) {
        const session = this.sessions.find(s => s.id === sessionId);
        let indicator = document.querySelector('.model-indicator');
        
        if (session && session.model_name) {
            if (!indicator) {
                const headerContent = document.querySelector('.header-content');
                if (headerContent) {
                    indicator = document.createElement('div');
                    indicator.className = 'model-indicator';
                    indicator.innerHTML = `
                        <i class="fas fa-microchip"></i>
                        <span class="model-indicator-name">${helpers.escapeHtml(session.model_name)}</span>
                    `;
                    indicator.addEventListener('click', () => {
                        this.changeSessionModel(sessionId);
                    });
                    headerContent.appendChild(indicator);
                }
            } else {
                indicator.querySelector('.model-indicator-name').textContent = session.model_name;
            }
        }
    }
    
    async changeSessionModel(sessionId) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session || !this.modelSelector) return;
        
        this.modelSelector.open(session.model_key, async (newModelKey) => {
            const result = await APIService.request(`/sessions/${sessionId}`, {
                method: 'PUT',
                body: JSON.stringify({ model_key: newModelKey })
            });
            
            if (result.success) {
                session.model_key = newModelKey;
                // Update model name from available models
                const models = await APIService.request('/models');
                if (models.success) {
                    const modelInfo = models.data.find(m => m.key === newModelKey);
                    if (modelInfo) {
                        session.model_name = modelInfo.name;
                    }
                }
                this.render();
                this.updateModelIndicator(sessionId);
            } else {
                alert('Failed to update model: ' + result.error);
            }
        });
    }
    
    async renameSession(sessionId) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session) return;
        
        const newName = prompt('Enter new session name:', session.name);
        if (!newName || newName.trim() === session.name) return;
        
        const result = await APIService.sessions.update(sessionId, newName.trim());
        
        if (result.success) {
            session.name = newName.trim();
            this.render();
        } else {
            alert('Failed to rename session: ' + result.error);
        }
    }
    
    async deleteSession(sessionId) {
        if (!confirm('Are you sure you want to delete this conversation?')) {
            return;
        }
        
        const result = await APIService.sessions.delete(sessionId);
        
        if (result.success) {
            this.sessions = this.sessions.filter(s => s.id !== sessionId);
            
            if (this.currentSessionId === sessionId) {
                if (this.sessions.length > 0) {
                    await this.switchToSession(this.sessions[0].id);
                } else {
                    this.showNewSessionDialog();
                }
            }
            
            this.render();
        } else {
            alert('Failed to delete session: ' + result.error);
        }
    }
    
    async updateSessionName(sessionId, firstMessage) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session || session.name !== 'New Chat') return;
        
        const sessionName = firstMessage.length > 30 ? 
            firstMessage.substring(0, 30) + '...' : 
            firstMessage;
        
        const result = await APIService.sessions.update(sessionId, sessionName);
        
        if (result.success) {
            session.name = sessionName;
            this.render();
        }
    }
    
    render() {
        if (this.sessions.length === 0) {
            this.sessionList.innerHTML = `
                <div class="empty-sessions">
                    <i class="fas fa-comments"></i>
                    <div>No conversations yet</div>
                    <div>Start a new chat to begin</div>
                </div>
            `;
            return;
        }
        
        this.sessionList.innerHTML = this.sessions.map(session => {
            const date = new Date(session.updated_at || session.created_at);
            const dateStr = helpers.formatDate(date);
            
            return `
                <div class="session-item ${session.id === this.currentSessionId ? 'active' : ''}"
                     data-session-id="${session.id}">
                    <div class="session-content">
                        <div class="session-name" title="${helpers.escapeHtml(session.name)}">
                            ${helpers.escapeHtml(session.name)}
                        </div>
                        <div class="session-meta">
                            <span class="session-date">${dateStr}</span>
                            ${session.prompt_name ? `
                                <span class="session-prompt-badge">
                                    <i class="fas fa-magic"></i> ${helpers.escapeHtml(session.prompt_name)}
                                </span>
                            ` : ''}
                            ${session.model_name ? `
                                <span class="session-model-badge">
                                    <i class="fas fa-microchip"></i> ${helpers.escapeHtml(session.model_name)}
                                </span>
                            ` : ''}
                        </div>
                    </div>
                    <div class="session-actions">
                        <button class="session-action-btn" title="Rename" data-action="rename">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="session-action-btn" title="Delete" data-action="delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        this.attachEventListeners();
    }
    
    attachEventListeners() {
        this.sessionList.querySelectorAll('.session-item').forEach(item => {
            const sessionId = parseInt(item.dataset.sessionId);
            
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.session-actions')) {
                    this.switchToSession(sessionId);
                }
            });
            
            const renameBtn = item.querySelector('[data-action="rename"]');
            if (renameBtn) {
                renameBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.renameSession(sessionId);
                });
            }
            
            const deleteBtn = item.querySelector('[data-action="delete"]');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.deleteSession(sessionId);
                });
            }
        });
    }
    
    updateActiveSession() {
        this.sessionList.querySelectorAll('.session-item').forEach(item => {
            const sessionId = parseInt(item.dataset.sessionId);
            if (sessionId === this.currentSessionId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }
    
    showLoading() {
        this.sessionList.innerHTML = `
            <div class="session-loading">
                <div>Loading conversations...</div>
                <div class="loading-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `;
    }
    
    showError(message) {
        this.sessionList.innerHTML = `
            <div class="empty-sessions">
                <i class="fas fa-exclamation-triangle"></i>
                <div>${message}</div>
                <button onclick="window.chatUI.sessionManager.loadSessions()" 
                        class="btn-secondary btn-sm" style="margin-top: 10px;">
                    Retry
                </button>
            </div>
        `;
    }
    
    getCurrentSessionId() {
        return this.currentSessionId;
    }
    
    getCurrentSession() {
        return this.sessions.find(s => s.id === this.currentSessionId);
    }
}