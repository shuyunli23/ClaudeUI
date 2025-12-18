// ============================================
// 11. static/js/components/UserManager.js - 用户管理
// ============================================
import { APIService } from '../services/api.js';

export class UserManager {
    constructor() {
        this.userInfo = null;
        this.deleteModal = document.getElementById('delete-account-modal');
        this.setupEventListeners();
    }
    
    /**
     * 设置事件监听
     */
    setupEventListeners() {
        // 切换账号
        document.getElementById('switch-account-btn')?.addEventListener('click', () => {
            this.switchAccount();
        });
        
        // 删除账号
        document.getElementById('delete-account-btn')?.addEventListener('click', () => {
            this.openDeleteModal();
        });
        
        // 删除确认
        document.getElementById('confirm-delete-btn')?.addEventListener('click', () => {
            this.confirmDelete();
        });
        
        // 取消删除
        document.getElementById('cancel-delete-btn')?.addEventListener('click', () => {
            this.closeDeleteModal();
        });
        
        // 关闭模态框
        document.getElementById('delete-modal-close')?.addEventListener('click', () => {
            this.closeDeleteModal();
        });
        
        // 回车键确认删除
        document.getElementById('delete-password')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.confirmDelete();
            }
        });
    }
    
    /**
     * 加载用户信息
     */
    async loadUserInfo() {
        const result = await APIService.auth.getUserInfo();
        
        if (result.success) {
            this.userInfo = result.data;
            this.updateDisplay();
        } else if (result.status === 401 || !result.success) {
            window.location.href = '/login';
        }
    }
    
    /**
     * 更新显示
     */
    updateDisplay() {
        const userNameEl = document.getElementById('user-name');
        if (userNameEl && this.userInfo) {
            userNameEl.textContent = this.userInfo.name || 'User';
        }
    }
    
    /**
     * 切换账号
     */
    async switchAccount() {
        if (confirm('Are you sure you want to switch accounts?')) {
            const result = await APIService.auth.logout();
            window.location.href = '/login';
        }
    }
    
    /**
     * 打开删除模态框
     */
    openDeleteModal() {
        this.deleteModal.style.display = 'flex';
        document.getElementById('delete-password').value = '';
        document.getElementById('delete-password').focus();
    }
    
    /**
     * 关闭删除模态框
     */
    closeDeleteModal() {
        this.deleteModal.style.display = 'none';
        document.getElementById('delete-password').value = '';
    }
    
    /**
     * 确认删除账号
     */
    async confirmDelete() {
        const password = document.getElementById('delete-password').value.trim();
        
        if (!password) {
            alert('Please enter your password to confirm account deletion.');
            return;
        }
        
        const confirmBtn = document.getElementById('confirm-delete-btn');
        const originalText = confirmBtn.textContent;
        
        try {
            confirmBtn.disabled = true;
            confirmBtn.textContent = 'Deleting...';
            
            const result = await APIService.auth.deleteAccount(password);
            
            if (result.success) {
                alert('Account deleted successfully.');
                window.location.href = '/login';
            } else {
                alert(result.error || 'Failed to delete account.');
            }
        } catch (error) {
            console.error('Delete account error:', error);
            alert('Network error. Please try again.');
        } finally {
            confirmBtn.disabled = false;
            confirmBtn.textContent = originalText;
            document.getElementById('delete-password').value = '';
        }
    }
}