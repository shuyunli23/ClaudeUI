// ============================================
// 1. static/js/config.js - 配置常量
// ============================================
export const CONFIG = {
    // API配置
    API_BASE_URL: '',
    
    // 消息配置
    MAX_MESSAGE_LENGTH: 100000,
    CHAR_WARN_THRESHOLD: 150000,
    CHAR_DANGER_THRESHOLD: 190000,
    
    // UI配置
    MAX_TEXTAREA_HEIGHT: 150,
    AUTO_SCROLL: true,
    
    // 存储键
    STORAGE_KEYS: {
        THEME: 'theme',
        SETTINGS: 'chatSettings',
        LAST_SESSION: 'lastSessionId'
    },
    
    // 默认设置
    DEFAULT_SETTINGS: {
        fontSize: 14,
        codeTheme: 'atom-one-dark',
        autoScroll: true,
        soundNotifications: false
    },
    
    // 主题
    THEMES: {
        LIGHT: 'light',
        DARK: 'dark'
    },
    
    // CDN资源
    CDN: {
        FONT_AWESOME: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
        HIGHLIGHT_JS: 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js',
        MARKED: 'https://cdnjs.cloudflare.com/ajax/libs/marked/11.1.1/marked.min.js'
    }
};