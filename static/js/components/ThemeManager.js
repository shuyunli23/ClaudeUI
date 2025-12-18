// ============================================
// 12. static/js/components/ThemeManager.js - 主题管理
// ============================================
import { StorageService } from '../services/storage.js';
import { CONFIG } from '../config.js';

export class ThemeManager {
    constructor() {
        this.currentTheme = StorageService.getTheme();
        this.applyTheme();
        this.setupToggle();
    }
    
    /**
     * 设置主题切换
     */
    setupToggle() {
        const themeToggle = document.querySelector('.theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }
    }
    
    /**
     * 切换主题
     */
    toggleTheme() {
        this.currentTheme = this.currentTheme === CONFIG.THEMES.LIGHT ? 
            CONFIG.THEMES.DARK : CONFIG.THEMES.LIGHT;
        StorageService.saveTheme(this.currentTheme);
        this.applyTheme();
    }
    
    /**
     * 应用主题
     */
    applyTheme() {
        const body = document.body;
        const icon = document.querySelector('.theme-toggle i');
        
        if (this.currentTheme === CONFIG.THEMES.DARK) {
            body.classList.add('dark-theme');
            if (icon) {
                icon.classList.remove('fa-moon');
                icon.classList.add('fa-sun');
            }
        } else {
            body.classList.remove('dark-theme');
            if (icon) {
                icon.classList.remove('fa-sun');
                icon.classList.add('fa-moon');
            }
        }
    }
}