// ============================================
// ModelSelector.js - Model Selection Component
// ============================================
import { APIService } from '../services/api.js';
import { eventBus } from '../utils/events.js';

export class ModelSelector {
    constructor() {
        this.models = [];
        this.currentModel = null;
        this.defaultModel = null;
        this.modal = null;
        this.createModal();
        this.setupEventListeners();
    }

    createModal() {
        const modalHtml = `
            <div id="model-selector-modal" class="modal" style="display: none;">
                <div class="modal-content modal-md">
                    <div class="modal-header">
                        <h3><i class="fas fa-microchip"></i> Select AI Model</h3>
                        <button class="modal-close" id="model-selector-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p class="selector-description">
                            Choose an AI model for this conversation. Different models have different capabilities and costs.
                        </p>
                        <div class="model-list" id="model-list"></div>
                        <div class="model-preference-section">
                            <label class="preference-checkbox">
                                <input type="checkbox" id="set-as-default-model">
                                <span>Set as my default model</span>
                            </label>
                        </div>
                        <div class="selector-footer">
                            <div class="selector-actions">
                                <button class="btn-secondary" id="model-cancel-btn">Cancel</button>
                                <button class="btn-primary" id="model-confirm-btn">
                                    <i class="fas fa-check"></i> Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        this.modal = document.getElementById('model-selector-modal');
    }

    setupEventListeners() {
        document.getElementById('model-selector-close')?.addEventListener('click', () => this.close());
        document.getElementById('model-cancel-btn')?.addEventListener('click', () => this.close());
        document.getElementById('model-confirm-btn')?.addEventListener('click', () => this.confirm());

        this.modal?.addEventListener('click', (e) => {
            if (e.target === this.modal) this.close();
        });

        // Listen for model updates
        eventBus.on('models:updated', () => {
            if (this.modal.style.display !== 'none') {
                this.loadModels();
            }
        });
    }

    async loadModels() {
        try {
            const [modelsResult, preferenceResult] = await Promise.all([
                APIService.request('/models'),
                APIService.request('/models/preference')
            ]);

            if (modelsResult.success) {
                this.models = modelsResult.data;
                this.defaultModel = preferenceResult.success ? 
                    preferenceResult.data.default_model_id : 
                    'claude-3.5-sonnet-v2';
                this.renderModelList();
            }
        } catch (error) {
            console.error('Failed to load models:', error);
        }
    }

    renderModelList() {
        const list = document.getElementById('model-list');
        if (!list) return;

        if (this.models.length === 0) {
            list.innerHTML = `
                <div class="empty-models">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>No models available</p>
                </div>
            `;
            return;
        }

        // Group models by cost tier
        const groupedModels = this.groupModelsByCostTier();

        list.innerHTML = Object.entries(groupedModels).map(([tier, models]) => `
            <div class="model-tier-group">
                <div class="model-tier-header">
                    <span class="tier-badge tier-${tier.toLowerCase()}">${this.getTierLabel(tier)}</span>
                </div>
                ${models.map(model => this.renderModelCard(model)).join('')}
            </div>
        `).join('');

        // Add click handlers
        list.querySelectorAll('.model-card').forEach(card => {
            card.addEventListener('click', () => {
                const modelKey = card.dataset.key;
                this.selectModel(modelKey);
            });
        });
    }

    groupModelsByCostTier() {
        const groups = { premium: [], standard: [], economy: [] };
        this.models.forEach(model => {
            const tier = model.cost_tier || 'standard';
            if (groups[tier]) {
                groups[tier].push(model);
            }
        });
        return groups;
    }

    getTierLabel(tier) {
        const labels = {
            premium: '🌟 Premium',
            standard: '⚡ Standard',
            economy: '💡 Economy'
        };
        return labels[tier] || tier;
    }

    renderModelCard(model) {
        const isSelected = this.currentModel === model.key;
        const isDefault = this.defaultModel === model.key;
        const isAvailable = model.available !== false;

        return `
            <div class="model-card ${isSelected ? 'selected' : ''} ${!isAvailable ? 'unavailable' : ''}" 
                 data-key="${model.key}">
                <div class="model-card-header">
                    <div class="model-card-icon">
                        <i class="fas ${isSelected ? 'fa-check-circle' : 'fa-circle'}"></i>
                    </div>
                    <div class="model-card-title">
                        <span class="model-name">${this.escapeHtml(model.name)}</span>
                        <div class="model-badges">
                            ${isDefault ? '<span class="badge-default">Default</span>' : ''}
                            ${model.supports_vision ? '<span class="badge-feature">👁️ Vision</span>' : ''}
                            ${!isAvailable ? '<span class="badge-unavailable">Unavailable</span>' : ''}
                        </div>
                    </div>
                </div>
                <div class="model-card-description">
                    ${this.escapeHtml(model.description)}
                </div>
                <div class="model-card-specs">
                    <div class="model-spec">
                        <i class="fas fa-database"></i>
                        <span>${this.formatNumber(model.context_window)} tokens</span>
                    </div>
                    <div class="model-spec">
                        <i class="fas fa-arrow-up"></i>
                        <span>${this.formatNumber(model.max_output)} max</span>
                    </div>
                </div>
            </div>
        `;
    }

    selectModel(modelKey) {
        const model = this.models.find(m => m.key === modelKey);
        
        // Don't allow selecting unavailable models
        if (model && model.available === false) {
            alert('This model is not available with your current AWS credentials.');
            return;
        }

        this.currentModel = modelKey;
        this.renderModelList();
    }

    async open(currentModelKey = null, callback = null) {
        this.onSelectCallback = callback;
        this.currentModel = currentModelKey || this.defaultModel;
        await this.loadModels();
        this.modal.style.display = 'flex';
    }

    close() {
        this.modal.style.display = 'none';
        this.onSelectCallback = null;
    }

    async confirm() {
        if (!this.currentModel) {
            alert('Please select a model');
            return;
        }

        const setAsDefault = document.getElementById('set-as-default-model').checked;

        try {
            // Update default preference if checked
            if (setAsDefault) {
                const result = await APIService.request('/models/preference', {
                    method: 'PUT',
                    body: JSON.stringify({ model_key: this.currentModel })
                });

                if (!result.success) {
                    console.error('Failed to update default model:', result.error);
                }
            }

            // Call the callback with selected model
            if (this.onSelectCallback) {
                this.onSelectCallback(this.currentModel);
            }

            this.close();
        } catch (error) {
            console.error('Error confirming model selection:', error);
            alert('Failed to update model preference');
        }
    }

    formatNumber(num) {
        return num.toLocaleString();
    }

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Get current default model
    async getDefaultModel() {
        const result = await APIService.request('/models/preference');
        return result.success ? result.data.default_model_id : 'claude-3.5-sonnet-v2';
    }
}