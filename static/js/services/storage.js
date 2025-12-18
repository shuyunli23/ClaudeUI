// ============================================
// 4. static/js/services/storage.js - 存储管理
// ============================================
import { CONFIG } from '../config.js';

export class StorageService {
    /**
     * 获取存储的值
     */
    static get(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        } catch (error) {
            console.error('Storage get error:', error);
            return defaultValue;
        }
    }
    
    /**
     * 设置存储的值
     */
    static set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Storage set error:', error);
            return false;
        }
    }
    
    /**
     * 删除存储的值
     */
    static remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Storage remove error:', error);
            return false;
        }
    }
    
    /**
     * 清空存储
     */
    static clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Storage clear error:', error);
            return false;
        }
    }
    
    /**
     * 获取设置
     */
    static getSettings() {
        return this.get(CONFIG.STORAGE_KEYS.SETTINGS, CONFIG.DEFAULT_SETTINGS);
    }
    
    /**
     * 保存设置
     */
    static saveSettings(settings) {
        return this.set(CONFIG.STORAGE_KEYS.SETTINGS, settings);
    }
    
    /**
     * 获取主题
     */
    static getTheme() {
        return this.get(CONFIG.STORAGE_KEYS.THEME, CONFIG.THEMES.LIGHT);
    }
    
    /**
     * 保存主题
     */
    static saveTheme(theme) {
        return this.set(CONFIG.STORAGE_KEYS.THEME, theme);
    }
}