// ============================================
// 14. static/js/components/LibraryLoader.js - 库加载器
// ============================================
import { CONFIG } from '../config.js';
import { MarkdownService } from '../services/markdown.js';

export class LibraryLoader {
    static loaded = false;
    
    /**
     * 加载所有外部库
     */
    static async loadAll() {
        if (this.loaded) return;
        
        try {
            // 加载 Font Awesome
            await this.loadResource(CONFIG.CDN.FONT_AWESOME, 'link');
            
            // 加载 Highlight.js
            await this.loadResource(
                'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.min.css',
                'link'
            );
            await this.loadResource(CONFIG.CDN.HIGHLIGHT_JS, 'script');
            
            // 加载常用语言支持
            const languages = ['python', 'javascript', 'java', 'cpp', 'bash', 'json', 'sql'];
            for (const lang of languages) {
                await this.loadResource(
                    `https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/languages/${lang}.min.js`,
                    'script'
                ).catch(() => {}); // 忽略失败
            }
            
            // 加载 Marked.js
            await this.loadResource(CONFIG.CDN.MARKED, 'script');
            
            // 初始化 Markdown 服务
            await MarkdownService.init();
            
            this.loaded = true;
            console.log('All libraries loaded successfully');
        } catch (error) {
            console.error('Failed to load libraries:', error);
        }
    }
    
    /**
     * 加载单个资源
     */
    static loadResource(url, type) {
        return new Promise((resolve, reject) => {
            const element = document.createElement(type);
            
            if (type === 'link') {
                element.rel = 'stylesheet';
                element.href = url;
            } else {
                element.src = url;
            }
            
            element.onload = resolve;
            element.onerror = reject;
            
            document.head.appendChild(element);
        });
    }
}