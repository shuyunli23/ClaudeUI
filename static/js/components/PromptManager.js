// ============================================
// PromptManager.js - System Prompt Management
// ============================================
import { APIService } from '../services/api.js';
import { eventBus } from '../utils/events.js';

export class PromptManager {
    constructor() {
        this.prompts = [];
        this.selectedPromptId = null;
        this.modal = null;
        this.createModal();
        this.setupEventListeners();
    }

    createModal() {
        // Create prompt management modal
        const modalHtml = `
            <div id="prompt-modal" class="modal" style="display: none;">
                <div class="modal-content modal-lg">
                    <div class="modal-header">
                        <h3><i class="fas fa-magic"></i> System Prompts</h3>
                        <button class="modal-close" id="prompt-modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="prompt-manager-container">
                            <!-- Prompt List -->
                            <div class="prompt-list-section">
                                <div class="prompt-list-header">
                                    <h4>Your Prompts</h4>
                                    <button class="btn-primary btn-sm" id="add-prompt-btn">
                                        <i class="fas fa-plus"></i> New
                                    </button>
                                </div>
                                <div class="prompt-list" id="prompt-list"></div>
                            </div>
                            <!-- Prompt Editor -->
                            <div class="prompt-editor-section">
                                <div class="prompt-editor-header">
                                    <input type="text" id="prompt-name-input" 
                                           placeholder="Prompt Name" maxlength="100">
                                    <div class="prompt-actions">
                                        <label class="default-checkbox">
                                            <input type="checkbox" id="prompt-default-check">
                                            <span>Set as Default</span>
                                        </label>
                                    </div>
                                </div>
                                <textarea id="prompt-content-input" 
                                          placeholder="Enter your system prompt here..."></textarea>
                                <div class="prompt-editor-footer">
                                    <span class="char-count" id="prompt-char-count">0 characters</span>
                                    <div class="editor-actions">
                                        <button class="btn-secondary" id="cancel-prompt-btn">Cancel</button>
                                        <button class="btn-danger" id="delete-prompt-btn" style="display:none;">
                                            <i class="fas fa-trash"></i> Delete
                                        </button>
                                        <button class="btn-primary" id="save-prompt-btn">
                                            <i class="fas fa-save"></i> Save
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        this.modal = document.getElementById('prompt-modal');
    }

    setupEventListeners() {
        // Modal controls
        document.getElementById('prompt-modal-close')?.addEventListener('click', () => this.close());
        document.getElementById('add-prompt-btn')?.addEventListener('click', () => this.newPrompt());
        document.getElementById('save-prompt-btn')?.addEventListener('click', () => this.savePrompt());
        document.getElementById('delete-prompt-btn')?.addEventListener('click', () => this.deletePrompt());
        document.getElementById('cancel-prompt-btn')?.addEventListener('click', () => this.clearEditor());

        // Character count
        document.getElementById('prompt-content-input')?.addEventListener('input', (e) => {
            document.getElementById('prompt-char-count').textContent = 
                `${e.target.value.length} characters`;
        });

        // Close on outside click
        this.modal?.addEventListener('click', (e) => {
            if (e.target === this.modal) this.close();
        });
    }

    async loadPrompts() {
        try {
            const result = await APIService.request('/prompts');
            if (result.success) {
                this.prompts = result.data;
                this.renderPromptList();
            }
        } catch (error) {
            console.error('Failed to load prompts:', error);
        }
    }

    renderPromptList() {
        const list = document.getElementById('prompt-list');
        if (!list) return;

        if (this.prompts.length === 0) {
            list.innerHTML = '<div class="empty-prompts">No prompts yet</div>';
            return;
        }

        list.innerHTML = this.prompts.map(prompt => `
            <div class="prompt-item ${prompt.id === this.selectedPromptId ? 'active' : ''} 
                        ${prompt.is_default ? 'is-default' : ''}" 
                 data-id="${prompt.id}">
                <div class="prompt-item-info">
                    <span class="prompt-item-name">${this.escapeHtml(prompt.name)}</span>
                    ${prompt.is_default ? '<span class="default-badge">Default</span>' : ''}
                </div>
                <div class="prompt-item-preview">
                    ${this.escapeHtml(prompt.content.substring(0, 80))}...
                </div>
            </div>
        `).join('');

        // Add click handlers
        list.querySelectorAll('.prompt-item').forEach(item => {
            item.addEventListener('click', () => {
                this.selectPrompt(parseInt(item.dataset.id));
            });
        });
    }

    selectPrompt(promptId) {
        this.selectedPromptId = promptId;
        const prompt = this.prompts.find(p => p.id === promptId);
        
        if (prompt) {
            document.getElementById('prompt-name-input').value = prompt.name;
            document.getElementById('prompt-content-input').value = prompt.content;
            document.getElementById('prompt-default-check').checked = prompt.is_default;
            document.getElementById('prompt-char-count').textContent = 
                `${prompt.content.length} characters`;
            document.getElementById('delete-prompt-btn').style.display = 
                this.prompts.length > 1 ? 'inline-flex' : 'none';
        }
        
        this.renderPromptList();
    }

    newPrompt() {
        this.selectedPromptId = null;
        document.getElementById('prompt-name-input').value = '';
        document.getElementById('prompt-content-input').value = '';
        document.getElementById('prompt-default-check').checked = false;
        document.getElementById('prompt-char-count').textContent = '0 characters';
        document.getElementById('delete-prompt-btn').style.display = 'none';
        this.renderPromptList();
    }

    clearEditor() {
        if (this.selectedPromptId) {
            this.selectPrompt(this.selectedPromptId);
        } else {
            this.newPrompt();
        }
    }

    async savePrompt() {
        const name = document.getElementById('prompt-name-input').value.trim();
        const content = document.getElementById('prompt-content-input').value.trim();
        const isDefault = document.getElementById('prompt-default-check').checked;

        if (!name) {
            alert('Please enter a prompt name');
            return;
        }
        if (!content) {
            alert('Please enter prompt content');
            return;
        }

        try {
            let result;
            if (this.selectedPromptId) {
                result = await APIService.request(`/prompts/${this.selectedPromptId}`, {
                    method: 'PUT',
                    body: JSON.stringify({ name, content, is_default: isDefault })
                });
            } else {
                result = await APIService.request('/prompts', {
                    method: 'POST',
                    body: JSON.stringify({ name, content, is_default: isDefault })
                });
            }

            if (result.success) {
                await this.loadPrompts();
                if (!this.selectedPromptId && result.data.id) {
                    this.selectPrompt(result.data.id);
                }
                eventBus.emit('prompts:updated');
            } else {
                alert(result.error || 'Failed to save prompt');
            }
        } catch (error) {
            console.error('Save prompt error:', error);
            alert('Failed to save prompt');
        }
    }

    async deletePrompt() {
        if (!this.selectedPromptId) return;
        
        if (!confirm('Are you sure you want to delete this prompt?')) return;

        try {
            const result = await APIService.request(`/prompts/${this.selectedPromptId}`, {
                method: 'DELETE'
            });

            if (result.success) {
                this.selectedPromptId = null;
                await this.loadPrompts();
                if (this.prompts.length > 0) {
                    this.selectPrompt(this.prompts[0].id);
                } else {
                    this.newPrompt();
                }
                eventBus.emit('prompts:updated');
            } else {
                alert(result.error || 'Failed to delete prompt');
            }
        } catch (error) {
            console.error('Delete prompt error:', error);
        }
    }

    async open() {
        await this.loadPrompts();
        if (this.prompts.length > 0 && !this.selectedPromptId) {
            this.selectPrompt(this.prompts[0].id);
        }
        this.modal.style.display = 'flex';
    }

    close() {
        this.modal.style.display = 'none';
    }

    getPrompts() {
        return this.prompts;
    }

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}