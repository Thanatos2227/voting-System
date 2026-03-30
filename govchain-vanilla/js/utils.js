const Utils = {
    generateId: () => {
        return 'id_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    },

    formatDate: (date) => {
        if (typeof date === 'string') {
            date = new Date(date);
        }
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    formatDateForInput: (date) => {
        if (typeof date === 'string') {
            date = new Date(date);
        }
        return date.toISOString().slice(0, 16);
    },

    calculatePercentage: (value, total) => {
        if (total === 0) return 0;
        return Math.round((value / total) * 100 * 10) / 10;
    },

    isValidEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    sanitizeHtml: (str) => {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    showLoading: () => {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = 'flex';
        }
    },

    hideLoading: () => {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = 'none';
        }
    },

    showToast: (message, type = 'info', duration = 3000) => {
        const existingToasts = document.querySelectorAll('.toast');
        existingToasts.forEach(toast => toast.remove());

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${Utils.sanitizeHtml(message)}</span>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        if (!document.querySelector('#toast-styles')) {
            const style = document.createElement('style');
            style.id = 'toast-styles';
            style.textContent = `
                .toast {
                    position: fixed;
                    top: 2rem;
                    right: 2rem;
                    z-index: 10000;
                    min-width: 300px;
                    max-width: 500px;
                    border-radius: var(--radius);
                    box-shadow: var(--shadow-lg);
                    animation: slideInRight 0.3s ease-out;
                }
                
                .toast-content {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 1rem;
                    background: var(--surface);
                    border-radius: var(--radius);
                }
                
                .toast-success .toast-content {
                    background: var(--success-color);
                    color: white;
                }
                
                .toast-error .toast-content {
                    background: var(--danger-color);
                    color: white;
                }
                
                .toast-info .toast-content {
                    background: var(--primary-color);
                    color: white;
                }
                
                .toast-close {
                    background: none;
                    border: none;
                    color: inherit;
                    cursor: pointer;
                    padding: 0.25rem;
                    border-radius: 0.25rem;
                    margin-left: auto;
                }
                
                .toast-close:hover {
                    background: rgba(255, 255, 255, 0.2);
                }
                
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(toast);

        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, duration);
    },

    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    deepClone: (obj) => {
        return JSON.parse(JSON.stringify(obj));
    },

    storage: {
        set: (key, value) => {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (e) {
                console.error('Storage set error:', e);
                return false;
            }
        },

        get: (key, defaultValue = null) => {
            try {
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : defaultValue;
            } catch (e) {
                console.error('Storage get error:', e);
                return defaultValue;
            }
        },

        remove: (key) => {
            try {
                localStorage.removeItem(key);
                return true;
            } catch (e) {
                console.error('Storage remove error:', e);
                return false;
            }
        },

        clear: () => {
            try {
                localStorage.clear();
                return true;
            } catch (e) {
                console.error('Storage clear error:', e);
                return false;
            }
        }
    },


    api: {

        delay: (ms = 500) => {
            return new Promise(resolve => setTimeout(resolve, ms));
        },

        loadData: async (filename) => {
            try {
                const response = await fetch(`data/${filename}`);
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return await response.json();
            } catch (error) {
                console.error(`Error loading ${filename}:`, error);
                if (filename === 'users.json') {
                    return { users: [] };
                }
                if (filename === 'votes.json') {
                    return { votes: [] };
                }
                return {};
            }
        },

        saveData: async (filename, data) => {

            await Utils.api.delay(300);
            
            const key = filename.replace('.json', '_data');
            Utils.storage.set(key, data);
            
            console.log(`Saved ${filename}:`, data);
            return { success: true };
        }
    },

    validation: {
        required: (value, fieldName) => {
            if (!value || value.trim() === '') {
                return `${fieldName} is required`;
            }
            return null;
        },

        email: (value) => {
            if (value && !Utils.isValidEmail(value)) {
                return 'Please enter a valid email address';
            }
            return null;
        },

        minLength: (value, min, fieldName) => {
            if (value && value.length < min) {
                return `${fieldName} must be at least ${min} characters`;
            }
            return null;
        },

        maxLength: (value, max, fieldName) => {
            if (value && value.length > max) {
                return `${fieldName} must be no more than ${max} characters`;
            }
            return null;
        },

        futureDate: (value, fieldName) => {
            if (value) {
                const date = new Date(value);
                const now = new Date();
                if (date <= now) {
                    return `${fieldName} must be in the future`;
                }
            }
            return null;
        },

        dateRange: (startDate, endDate) => {
            if (startDate && endDate) {
                const start = new Date(startDate);
                const end = new Date(endDate);
                if (end <= start) {
                    return 'End date must be after start date';
                }
            }
            return null;
        }
    }
};

window.Utils = Utils;