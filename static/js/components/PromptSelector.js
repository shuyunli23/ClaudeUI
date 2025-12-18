// ============================================
// PromptSelector.js - Prompt Selection for New Sessions
// ============================================
import { APIService } from '../services/api.js';
import { eventBus } from '../utils/events.js';

export class PromptSelector {
    constructor() {
        this.prompts = [];
        this.selectedPromptId = null;
        this.onSelectCallback = null;
        this.modal = null;
        this.createModal();
        this.setupEventListeners();
    }

    createModal() {
        const modalHtml = `
            <div id="prompt-selector-modal" class="modal" style="display: none;">
                <div class="modal-content modal-md">
                    <div class="modal-header">
                        <h3><i class="fas fa-robot"></i> Select System Prompt</h3>
                        <button class="modal-close" id="selector-modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p class="selector-description">
                            Choose a system prompt for your new conversation. 
                            This defines how the AI assistant will behave.
                        </p>
                        <div class="prompt-selector-list" id="prompt-selector-list"></div>
                        <div class="selector-footer">
                            <button class="btn-link" id="manage-prompts-link">
                                <i class="fas fa-cog"></i> Manage Prompts
                            </button>
                            <div class="selector-actions">
                                <button class="btn-secondary" id="selector-cancel-btn">Cancel</button>
                                <button class="btn-primary" id="selector-confirm-btn">
                                    <i class="fas fa-plus"></i> Create Chat
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        this.modal = document.getElementById('prompt-selector-modal');
    }

    setupEventListeners() {
        document.getElementById('selector-modal-close')?.addEventListener('click', () => this.close());
        document.getElementById('selector-cancel-btn')?.addEventListener('click', () => this.close());
        document.getElementById('selector-confirm-btn')?.addEventListener('click', () => this.confirm());
        document.getElementById('manage-prompts-link')?.addEventListener('click', () => {
            this.close();
            window.chatUI?.promptManager?.open();
        });

        this.modal?.addEventListener('click', (e) => {
            if (e.target === this.modal) this.close();
        });

        // Listen for prompt updates
        eventBus.on('prompts:updated', () => {
            if (this.modal.style.display !== 'none') {
                this.loadPrompts();
            }
        });
    }

    async loadPrompts() {
        try {
            const result = await APIService.request('/prompts');
            if (result.success) {
                this.prompts = result.data;
                this.renderPromptList();
                
                // Auto-select default prompt
                const defaultPrompt = this.prompts.find(p => p.is_default);
                if (defaultPrompt) {
                    this.selectedPromptId = defaultPrompt.id;
                    this.renderPromptList();
                }
            }
        } catch (error) {
            console.error('Failed to load prompts:', error);
        }
    }

    renderPromptList() {
        const list = document.getElementById('prompt-selector-list');
        if (!list) return;

        if (this.prompts.length === 0) {
            list.innerHTML = `
                <div class="empty-prompts">
                    <i class="fas fa-inbox"></i>
                    <p>No prompts available</p>
                    <button class="btn-primary btn-sm" id="create-first-prompt">
                        Create Your First Prompt
                    </button>
                </div>
            `;
            document.getElementById('create-first-prompt')?.addEventListener('click', () => {
                this.close();
                window.chatUI?.promptManager?.open();
            });
            return;
        }

        list.innerHTML = this.prompts.map(prompt => `
            <div class="prompt-selector-item ${prompt.id === this.selectedPromptId ? 'selected' : ''}"
                 data-id="${prompt.id}">
                <div class="selector-item-radio">
                    <i class="fas ${prompt.id === this.selectedPromptId ? 'fa-check-circle' : 'fa-circle'}"></i>
                </div>
                <div class="selector-item-content">
                    <div class="selector-item-header">
                        <span class="selector-item-name">${this.escapeHtml(prompt.name)}</span>
                        ${prompt.is_default ? '<span class="default-badge">Default</span>' : ''}
                    </div>
                    <div class="selector-item-preview">
                        ${this.escapeHtml(prompt.content.substring(0, 120))}${prompt.content.length > 120 ? '...' : ''}
                    </div>
                </div>
            </div>
        `).join('');

        // Add click handlers
        list.querySelectorAll('.prompt-selector-item').forEach(item => {
            item.addEventListener('click', () => {
                this.selectedPromptId = parseInt(item.dataset.id);
                this.renderPromptList();
            });
        });
    }

    async open(callback) {
        this.onSelectCallback = callback;
        this.selectedPromptId = null;
        await this.loadPrompts();
        this.modal.style.display = 'flex';
    }

    close() {
        this.modal.style.display = 'none';
        this.onSelectCallback = null;
    }

    confirm() {
        if (this.onSelectCallback) {
            this.onSelectCallback(this.selectedPromptId);
        }
        this.close();
    }

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}