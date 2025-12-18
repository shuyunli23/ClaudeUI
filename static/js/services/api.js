// ============================================
// 5. static/js/services/api.js - API封装
// ============================================
import { CONFIG } from '../config.js';

export class APIService {
    /**
     * 通用请求方法
     */
    static async request(url, options = {}) {
        try {
            const response = await fetch(CONFIG.API_BASE_URL + url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });
            
            if (response.status === 401) {
                window.location.href = '/login';
                return { success: false, error: 'Authentication required', status: 401 };
            }
            
            const data = await response.json();
            
            if (!response.ok) {
                 return { 
                    success: false, 
                    error: data.error || 'Request failed',
                    status: response.status,
                    data 
                };
            }
            
            return { success: true, data, status: response.status };
        } catch (error) {
            console.error('API request error:', error);
            return { success: false, error: error.message, status: 0 };
        }
    }
    
    /**
     * 认证相关API
     */
    static auth = {
        async getUserInfo() {
            return APIService.request('/user/info');
        },
        
        async logout() {
            return APIService.request('/logout', { method: 'POST' });
        },
        
        async deleteAccount(password) {
            return APIService.request('/user/delete', {
                method: 'DELETE',
                body: JSON.stringify({ password })
            });
        }
    };
    
    /**
     * 会话相关API
     */
    static sessions = {
        async list() {
            return APIService.request('/sessions');
        },
        
        async create(name = 'New Chat') {
            return APIService.request('/sessions', {
                method: 'POST',
                body: JSON.stringify({ name })
            });
        },
        
        async getMessages(sessionId) {
            return APIService.request(`/sessions/${sessionId}/messages`);
        },
        
        async update(sessionId, name) {
            return APIService.request(`/sessions/${sessionId}`, {
                method: 'PUT',
                body: JSON.stringify({ name })
            });
        },
        
        async delete(sessionId) {
            return APIService.request(`/sessions/${sessionId}`, {
                method: 'DELETE'
            });
        }
    };
    
    /**
     * 聊天相关API
     */
    static chat = {
        async send(sessionId, message) {
            return APIService.request('/chat', {
                method: 'POST',
                body: JSON.stringify({ session_id: sessionId, message })
            });
        }
    };
}
