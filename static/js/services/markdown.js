// ============================================
// 6. static/js/services/markdown.js - Markdown处理
// ============================================
import { helpers } from '../utils/helpers.js';

export class MarkdownService {
    static initialized = false;
    
    /**
     * 初始化Markdown库
     */
    static async init() {
        if (this.initialized) return;
        
        if (window.marked && window.hljs) {
            marked.setOptions({
                highlight: (code, lang) => {
                    if (lang && hljs.getLanguage(lang)) {
                        try {
                            return hljs.highlight(code, { language: lang }).value;
                        } catch (err) {
                            console.error('Highlight error:', err);
                        }
                    }
                    return hljs.highlightAuto(code).value;
                },
                breaks: true,
                gfm: true,
                tables: true,
                pedantic: false,
                sanitize: false,
                smartLists: true,
                smartypants: true
            });
            
            this.initialized = true;
        }
    }
    
    /**
     * 解析Markdown
     */
    static parse(text) {
        if (!this.initialized || !window.marked) {
            return this.basicFormatting(text);
        }
        
        return marked.parse(text);
    }
    
    /**
     * 基础格式化（fallback）
     */
    static basicFormatting(text) {
        const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
        let formatted = text;
        let blocks = [];
        let blockIndex = 0;
        
        // 提取代码块
        formatted = formatted.replace(codeBlockRegex, (match, lang, code) => {
            const placeholder = `__CODE_BLOCK_${blockIndex}__`;
            blocks.push({ lang: lang || 'plaintext', code: code.trim() });
            blockIndex++;
            return placeholder;
        });
        
        // 转义HTML
        formatted = helpers.escapeHtml(formatted);
        
        // 基本格式化
        formatted = formatted
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
        
        // 恢复代码块
        blocks.forEach((block, index) => {
            const highlighted = this.highlightCode(block.code, block.lang);
            const codeHtml = `
                <div class="code-block">
                    <div class="code-header">
                        <span class="code-language">${block.lang}</span>
                        <button class="copy-code-btn" onclick="window.copyCode(this, '${helpers.escapeForAttribute(block.code)}')">
                            <i class="fas fa-copy"></i> Copy
                        </button>
                    </div>
                    <div class="code-container">
                        <pre><code class="language-${block.lang}">${highlighted}</code></pre>
                    </div>
                </div>
            `;
            formatted = formatted.replace(`__CODE_BLOCK_${index}__`, codeHtml);
        });
        
        return formatted;
    }
    
    /**
     * 高亮代码
     */
    static highlightCode(code, language) {
        if (window.hljs && language && hljs.getLanguage(language)) {
            try {
                return hljs.highlight(code, { language }).value;
            } catch (err) {
                console.error('Highlight error:', err);
            }
        }
        return helpers.escapeHtml(code);
    }
}
