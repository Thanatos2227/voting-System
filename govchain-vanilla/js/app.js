class GovChainApp {
    constructor() {
        this.init();
    }

    async init() {
        try {
            Utils.showLoading();
            await this.initializeServices();
            this.initializeUI();
            this.start();
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            Utils.showToast('Failed to initialize application. Please refresh the page.', 'error');
        } finally {
            Utils.hideLoading();
        }
    }

    async initializeServices() {
        await Promise.all([
            authService.init(),
            blockchain.init()
        ]);
    }

    initializeUI() {
        this.initializeTheme();
        this.initializeKeyboardShortcuts();
        this.initializeOfflineDetection();
    }

    initializeTheme() {
        const savedTheme = Utils.storage.get('theme', 'light');
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    initializeKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'k':
                        e.preventDefault();
                        this.openSearchModal();
                        break;
                    case '/':
                        e.preventDefault();
                        this.focusSearch();
                        break;
                }
            }
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    initializeOfflineDetection() {
        window.addEventListener('online', () => {
            Utils.showToast('Connection restored', 'success');
        });

        window.addEventListener('offline', () => {
            Utils.showToast('You are offline. Some features may not work.', 'warning', 5000);
        });
    }

    start() {
        console.log('🚀 GovChain application started successfully');
        this.setupDataRefresh();
        this.setupAutoSave();
    }

    setupDataRefresh() {
        setInterval(() => {
            if (router.currentRoute === '/dashboard' && authService.isAuthenticated()) {
                blockchain.updateVoteStatuses();
                this.refreshDashboardData();
            }
        }, 30000);
    }

    setupAutoSave() {
        const autoSaveInterval = 10000; 
        setInterval(() => {
            const forms = document.querySelectorAll('form[data-auto-save]');
            forms.forEach(form => {
                const formData = new FormData(form);
                const formId = form.id || 'unnamed-form';
                const data = {};
                
                for (let [key, value] of formData.entries()) {
                    data[key] = value;
                }
                
                Utils.storage.set(`autosave_${formId}`, {
                    data: data,
                    timestamp: Date.now()
                });
            });
        }, autoSaveInterval);
    }
    refreshDashboardData() {
        const event = new CustomEvent('dashboardRefresh');
        document.dispatchEvent(event);
    }

    openSearchModal() {
        if (!authService.isAuthenticated()) return;

        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50 p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-lg w-full max-w-2xl">
                <div class="p-4 border-b">
                    <div class="relative">
                        <input type="text" class="form-input pl-10 w-full" placeholder="Search votes, organizations, users..." id="global-search">
                        <i class="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                    </div>
                </div>
                <div class="max-h-96 overflow-y-auto" id="search-results">
                    <div class="p-4 text-center text-gray-500">
                        <i class="fas fa-search text-2xl mb-2"></i>
                        <p>Start typing to search...</p>
                    </div>
                </div>
                <div class="p-4 border-t text-xs text-gray-500">
                    Press <kbd class="px-2 py-1 bg-gray-100 rounded">Esc</kbd> to close
                </div>
            </div>
        `;

        const searchInput = modal.querySelector('#global-search');
        const resultsContainer = modal.querySelector('#search-results');
        setTimeout(() => searchInput.focus(), 100);
        const performSearch = Utils.debounce(async (query) => {
            if (!query.trim()) {
                resultsContainer.innerHTML = `
                    <div class="p-4 text-center text-gray-500">
                        <i class="fas fa-search text-2xl mb-2"></i>
                        <p>Start typing to search...</p>
                    </div>
                `;
                return;
            }

            resultsContainer.innerHTML = `
                <div class="p-4 text-center">
                    <i class="fas fa-spinner fa-spin text-2xl text-blue-600"></i>
                    <p>Searching...</p>
                </div>
            `;
            await Utils.api.delay(300);
            
            const votes = blockchain.getAllVotes();
            const searchResults = votes.filter(vote => 
                vote.title.toLowerCase().includes(query.toLowerCase()) ||
                vote.description.toLowerCase().includes(query.toLowerCase()) ||
                vote.creator.toLowerCase().includes(query.toLowerCase())
            );

            if (searchResults.length === 0) {
                resultsContainer.innerHTML = `
                    <div class="p-4 text-center text-gray-500">
                        <i class="fas fa-search text-2xl mb-2"></i>
                        <p>No results found for "${query}"</p>
                    </div>
                `;
                return;
            }

            resultsContainer.innerHTML = `
                <div class="p-2">
                    ${searchResults.map(vote => `
                        <div class="p-3 hover:bg-gray-50 rounded cursor-pointer search-result" data-vote-id="${vote.id}">
                            <div class="font-medium">${vote.title}</div>
                            <div class="text-sm text-gray-600">${vote.creator} • ${vote.organizationType}</div>
                            <div class="text-xs text-gray-500 mt-1">${vote.description.substring(0, 100)}...</div>
                        </div>
                    `).join('')}
                </div>
            `;
            resultsContainer.querySelectorAll('.search-result').forEach(result => {
                result.addEventListener('click', () => {
                    const voteId = result.dataset.voteId;
                    modal.remove();
                    window.viewVoteDetails(voteId);
                });
            });
        }, 300);

        searchInput.addEventListener('input', (e) => {
            performSearch(e.target.value);
        });
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        document.body.appendChild(modal);
    }

    focusSearch() {
        const searchInput = document.querySelector('input[type="search"], input[placeholder*="search" i]');
        if (searchInput) {
            searchInput.focus();
        } else {
            this.openSearchModal();
        }
    }

    closeAllModals() {
        const modals = document.querySelectorAll('.fixed.inset-0');
        modals.forEach(modal => {
            if (modal.classList.contains('z-50') || modal.classList.contains('z-40')) {
                modal.remove();
            }
        });
    }
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        Utils.storage.set('theme', newTheme);
        
        Utils.showToast(`Switched to ${newTheme} theme`, 'success');
    }
    async exportData() {
        if (!authService.isAuthenticated()) return;

        try {
            Utils.showLoading();
            
            const user = authService.getCurrentUser();
            const votes = blockchain.getAllVotes();
            const userVotes = [];
            votes.forEach(vote => {
                const userVote = blockchain.getUserVote(user.id, vote.id);
                if (userVote) {
                    userVotes.push({
                        voteTitle: vote.title,
                        selectedOption: vote.options.find(opt => opt.id === userVote.optionId)?.text,
                        timestamp: userVote.timestamp
                    });
                }
            });

            const exportData = {
                user: {
                    username: user.username,
                    email: user.email,
                    role: user.role,
                    organizationType: user.organizationType
                },
                votingHistory: userVotes,
                exportDate: new Date().toISOString()
            };
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `govchain-data-${user.username}-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            Utils.showToast('Data exported successfully', 'success');
            
        } catch (error) {
            console.error('Export error:', error);
            Utils.showToast('Failed to export data', 'error');
        } finally {
            Utils.hideLoading();
        }
    }
    clearAllData() {
        ComponentManager.createConfirmDialog(
            'Clear All Data',
            'This will remove all votes, user data, and reset the application to its initial state. This action cannot be undone.',
            () => {
                Utils.storage.clear();
                window.location.reload();
            }
        );
    }
    getAppStats() {
        const votes = blockchain.getAllVotes();
        const users = authService.users || [];
        
        return {
            totalVotes: votes.length,
            activeVotes: votes.filter(v => v.status === 'active').length,
            completedVotes: votes.filter(v => v.status === 'completed').length,
            totalUsers: users.length,
            totalParticipants: votes.reduce((sum, vote) => sum + vote.totalVotes, 0),
            organizationTypes: [...new Set(votes.map(v => v.organizationType))].length,
            averageParticipation: votes.length > 0 ? 
                Math.round(votes.reduce((sum, vote) => sum + vote.totalVotes, 0) / votes.length) : 0
        };
    }
}
window.GovChainApp = {
    search: () => app.openSearchModal(),
    exportData: () => app.exportData(),
    toggleTheme: () => app.toggleTheme(),
    clearData: () => app.clearAllData(),
    stats: () => app.getAppStats(),
    dev: {
        createTestVote: async () => {
            if (!authService.canCreateVotes()) {
                Utils.showToast('You need creator or admin permissions', 'error');
                return;
            }
            
            const testVote = {
                id: Utils.generateId(),
                title: `Test Vote ${Date.now()}`,
                description: 'This is a test vote created for development purposes.',
                creator: authService.getCurrentUser().username,
                organizationType: 'corporation',
                startDate: new Date(),
                endDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
                status: 'active',
                options: [
                    { id: 'option_1', text: 'Option A', votes: 0, percentage: 0 },
                    { id: 'option_2', text: 'Option B', votes: 0, percentage: 0 }
                ],
                totalVotes: 0,
                isPublic: true
            };
            
            try {
                await blockchain.createVote(testVote);
                Utils.showToast('Test vote created', 'success');
                router.handleRoute(); 
            } catch (error) {
                Utils.showToast('Failed to create test vote', 'error');
            }
        },
        
        simulateVotes: async (voteId, count = 10) => {
            const vote = blockchain.getVoteById(voteId);
            if (!vote) {
                Utils.showToast('Vote not found', 'error');
                return;
            }
            
            for (let i = 0; i < count; i++) {
                const randomOption = vote.options[Math.floor(Math.random() * vote.options.length)];
                const fakeUserId = `fake_user_${i}_${Date.now()}`;
                
                try {
                    const originalHasVoted = blockchain.hasUserVoted;
                    blockchain.hasUserVoted = () => false;
                    
                    await blockchain.submitVote(voteId, randomOption.id, fakeUserId);
                    blockchain.hasUserVoted = originalHasVoted;
                } catch (error) {
                    console.error('Simulation vote error:', error);
                }
            }
            
            Utils.showToast(`Simulated ${count} votes`, 'success');
            router.handleRoute(); 
        }
    }
};
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.app = new GovChainApp();
    });
} else {
    window.app = new GovChainApp();
}
window.app = window.app || {};

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
    });
}

console.log('🎯 GovChain vanilla JavaScript application loaded');   