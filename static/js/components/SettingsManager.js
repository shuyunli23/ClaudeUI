// ============================================
// 10. static/js/components/SettingsManager.js - 设置管理
// ============================================
import { StorageService } from '../services/storage.js';
import { CONFIG } from '../config.js';

export class SettingsManager {
    constructor() {
        this.settings = StorageService.getSettings();
        this.modal = document.getElementById('settings-modal');
        this.setupControls();
        this.applySettings();
    }
    
    /**
     * 设置控件
     */
    setupControls() {
        const fontSlider = document.getElementById('font-size-slider');
        const fontValue = document.getElementById('font-size-value');
        const codeThemeSelect = document.getElementById('code-theme');
        const autoScrollCheck = document.getElementById('auto-scroll');
        const soundCheck = document.getElementById('sound-notifications');
        
        // 初始化值
        fontSlider.value = this.settings.fontSize;
        fontValue.textContent = `${this.settings.fontSize}px`;
        codeThemeSelect.value = this.settings.codeTheme;
        autoScrollCheck.checked = this.settings.autoScroll;
        soundCheck.checked = this.settings.soundNotifications;
        
        // 字体大小
        fontSlider.addEventListener('input', (e) => {
            this.settings.fontSize = parseInt(e.target.value);
            fontValue.textContent = `${this.settings.fontSize}px`;
            this.applySettings();
            this.saveSettings();
        });
        
        // 代码主题
        codeThemeSelect.addEventListener('change', async (e) => {
            this.settings.codeTheme = e.target.value;
            await this.loadCodeTheme(this.settings.codeTheme);
            this.saveSettings();
        });
        
        // 自动滚动
        autoScrollCheck.addEventListener('change', (e) => {
            this.settings.autoScroll = e.target.checked;
            this.saveSettings();
        });
        
        // 声音通知
        soundCheck.addEventListener('change', (e) => {
            this.settings.soundNotifications = e.target.checked;
            this.saveSettings();
        });
    }
    
    /**
     * 应用设置
     */
    applySettings() {
        document.documentElement.style.setProperty(
            '--message-font-size', 
            `${this.settings.fontSize}px`
        );
        document.getElementById('chat-box').style.fontSize = 
            `${this.settings.fontSize}px`;
    }
    
    /**
     * 保存设置
     */
    saveSettings() {
        StorageService.saveSettings(this.settings);
    }
    
    /**
     * 加载代码主题
     */
    async loadCodeTheme(theme) {
        const themeLink = document.getElementById('code-theme-link');
        if (themeLink) {
            themeLink.remove();
        }
        
        const link = document.createElement('link');
        link.id = 'code-theme-link';
        link.rel = 'stylesheet';
        link.href = `https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/${theme}.min.css`;
        document.head.appendChild(link);
    }
    
    /**
     * 打开设置
     */
    open() {
        this.modal.style.display = 'flex';
    }
    
    /**
     * 关闭设置
     */
    close() {
        this.modal.style.display = 'none';
    }
    
    /**
     * 获取设置
     */
    getSettings() {
        return this.settings;
    }
}