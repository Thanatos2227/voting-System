class ComponentManager {
    constructor() {
        this.init();
    }

    init() {
        this.initializeGlobalEvents();
    }

    initializeGlobalEvents() {
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                e.target.remove();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const modals = document.querySelectorAll('.modal-overlay');
                modals.forEach(modal => modal.remove());
            }
        });
    }

    static createConfirmDialog(title, message, onConfirm, onCancel = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-lg max-w-md w-full">
                <div class="p-6">
                    <h3 class="text-lg font-bold mb-2">${title}</h3>
                    <p class="text-gray-600 mb-6">${message}</p>
                    <div class="flex gap-3 justify-end">
                        <button class="btn btn-outline cancel-btn">Cancel</button>
                        <button class="btn btn-danger confirm-btn">Confirm</button>
                    </div>
                </div>
            </div>
        `;

        const cancelBtn = modal.querySelector('.cancel-btn');
        const confirmBtn = modal.querySelector('.confirm-btn');

        cancelBtn.addEventListener('click', () => {
            modal.remove();
            if (onCancel) onCancel();
        });

        confirmBtn.addEventListener('click', () => {
            modal.remove();
            onConfirm();
        });

        document.body.appendChild(modal);
        return modal;
    }

    static createLoadingSpinner(message = 'Loading...') {
        const spinner = document.createElement('div');
        spinner.className = 'loading-overlay';
        spinner.innerHTML = `
            <div class="spinner"></div>
            <p>${message}</p>
        `;
        return spinner;
    }

    static createVoteCard(vote, options = {}) {
        const user = authService.getCurrentUser();
        const hasVoted = blockchain.hasUserVoted(user.id, vote.id);
        const canVote = vote.status === 'active' && !hasVoted;
        
        const card = document.createElement('div');
        card.className = 'card bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow';
        card.innerHTML = `
            <div class="card-header">
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="card-title">${vote.title}</h3>
                        <p class="text-sm text-gray-600">by ${vote.creator}</p>
                    </div>
                    <div class="flex gap-2">
                        <span class="badge ${vote.status === 'active' ? 'badge-success' : 'badge-secondary'}">${vote.status}</span>
                        <span class="badge badge-outline">${vote.organizationType}</span>
                    </div>
                </div>
            </div>
            <div class="card-content">
                <p class="text-gray-600 mb-4">${vote.description}</p>
                
                <div class="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                        <span class="text-gray-500">Start:</span>
                        <span class="font-medium">${Utils.formatDate(vote.startDate)}</span>
                    </div>
                    <div>
                        <span class="text-gray-500">End:</span>
                        <span class="font-medium">${Utils.formatDate(vote.endDate)}</span>
                    </div>
                    <div>
                        <span class="text-gray-500">Total Votes:</span>
                        <span class="font-medium">${vote.totalVotes}</span>
                    </div>
                    <div>
                        <span class="text-gray-500">Quorum:</span>
                        <span class="font-medium">${vote.requiredQuorum || 'None'}</span>
                    </div>
                </div>

                ${hasVoted ? `
                    <div class="alert alert-info mb-4">
                        <i class="fas fa-check-circle"></i>
                        You have already voted in this election
                    </div>
                ` : ''}

                <div class="space-y-2 mb-4">
                    ${vote.options.map(option => `
                        <div class="p-3 border rounded-lg bg-white/40">
                            <div class="flex justify-between items-center mb-2">
                                <span class="font-medium">${option.text}</span>
                                <span class="text-sm text-gray-600">${option.votes} votes (${option.percentage}%)</span>
                            </div>
                            <div class="w-full bg-gray-200 rounded-full h-2">
                                <div class="bg-blue-600 h-2 rounded-full transition-all duration-300" style="width: ${option.percentage}%"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="flex gap-2">
                    ${canVote ? `
                        <button class="btn btn-primary vote-btn" data-vote-id="${vote.id}">
                            <i class="fas fa-vote-yea"></i>
                            Cast Vote
                        </button>
                    ` : ''}
                    <button class="btn btn-outline details-btn" data-vote-id="${vote.id}">
                        <i class="fas fa-eye"></i>
                        View Details
                    </button>
                    ${options.showActions && (user.role === 'admin' || vote.creator === user.username) ? `
                        <button class="btn btn-danger delete-btn" data-vote-id="${vote.id}">
                            <i class="fas fa-trash"></i>
                            Delete
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        const voteBtn = card.querySelector('.vote-btn');
        const detailsBtn = card.querySelector('.details-btn');
        const deleteBtn = card.querySelector('.delete-btn');

        if (voteBtn) {
            voteBtn.addEventListener('click', () => window.openVoteModal(vote.id));
        }

        if (detailsBtn) {
            detailsBtn.addEventListener('click', () => window.viewVoteDetails(vote.id));
        }

        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                ComponentManager.createConfirmDialog(
                    'Delete Vote',
                    `Are you sure you want to delete "${vote.title}"? This action cannot be undone.`,
                    async () => {
                        try {
                            await blockchain.deleteVote(vote.id, user.id);
                            Utils.showToast('Vote deleted successfully', 'success');
                            router.handleRoute();
                        } catch (error) {
                            Utils.showToast(error.message, 'error');
                        }
                    }
                );
            });
        }

        return card;
    }

    static createOrganizationCard(org) {
        const card = document.createElement('div');
        card.className = 'card bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow';
        card.innerHTML = `
            <div class="card-header">
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="card-title text-lg">${org.name}</h3>
                        <span class="badge badge-outline mt-1">${org.type}</span>
                    </div>
                </div>
            </div>
            <div class="card-content">
                <p class="text-sm text-gray-600 mb-4">${org.description}</p>
                <div class="space-y-2">
                    <div class="flex justify-between text-sm">
                        <span class="text-gray-600">Members:</span>
                        <span class="font-medium">${org.memberCount.toLocaleString()}</span>
                    </div>
                    <div class="flex justify-between text-sm">
                        <span class="text-gray-600">Active Votes:</span>
                        <span class="font-medium text-green-600">${org.activeVotes}</span>
                    </div>
                    <div class="flex justify-between text-sm">
                        <span class="text-gray-600">Total Votes:</span>
                        <span class="font-medium">${org.totalVotes}</span>
                    </div>
                </div>
            </div>
        `;
        return card;
    }

    static createStatsCard(title, value, icon, color) {
        const card = document.createElement('div');
        card.className = 'card bg-white/60 backdrop-blur-sm border-0 shadow-lg';
        card.innerHTML = `
            <div class="card-content">
                <div class="flex justify-between items-center">
                    <div>
                        <p class="text-sm font-medium text-gray-600">${title}</p>
                        <p class="text-3xl font-bold text-gray-900">${value}</p>
                    </div>
                    <i class="fas fa-${icon} text-2xl ${color}"></i>
                </div>
            </div>
        `;
        return card;
    }

    static createEmptyState(icon, title, message, actionButton = null) {
        const container = document.createElement('div');
        container.className = 'card bg-white/60 backdrop-blur-sm border-0 shadow-lg';
        container.innerHTML = `
            <div class="card-content text-center py-12">
                <i class="fas fa-${icon} text-4xl text-gray-400 mb-4"></i>
                <h3 class="text-lg font-medium text-gray-900 mb-2">${title}</h3>
                <p class="text-gray-600 mb-4">${message}</p>
                ${actionButton ? `<div class="empty-action"></div>` : ''}
            </div>
        `;

        if (actionButton) {
            container.querySelector('.empty-action').appendChild(actionButton);
        }

        return container;
    }

    static createUserProfileDropdown(user) {
        const dropdown = document.createElement('div');
        dropdown.className = 'relative';
        dropdown.innerHTML = `
            <button class="btn btn-outline user-menu-trigger">
                <i class="fas fa-user"></i>
                ${user.username}
                <i class="fas fa-chevron-down"></i>
            </button>
            <div class="user-menu hidden absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border z-50">
                <div class="p-3 border-b">
                    <div class="font-medium">${user.fullName || user.username}</div>
                    <div class="text-sm text-gray-500">${user.email}</div>
                    <span class="badge badge-primary mt-1">${user.role}</span>
                </div>
                <div class="p-1">
                    <button class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded logout-btn">
                        <i class="fas fa-sign-out-alt text-red-500"></i>
                        Logout
                    </button>
                </div>
            </div>
        `;
        const trigger = dropdown.querySelector('.user-menu-trigger');
        const menu = dropdown.querySelector('.user-menu');
        const logoutBtn = dropdown.querySelector('.logout-btn');

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.classList.toggle('hidden');
        });

        logoutBtn.addEventListener('click', () => {
            authService.logout();
        });
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) {
                menu.classList.add('hidden');
            }
        });

        return dropdown;
    }
    static createBreadcrumb(items) {
        const breadcrumb = document.createElement('nav');
        breadcrumb.className = 'flex items-center space-x-2 text-sm text-gray-600 mb-4';
        
        items.forEach((item, index) => {
            if (index > 0) {
                const separator = document.createElement('i');
                separator.className = 'fas fa-chevron-right text-xs';
                breadcrumb.appendChild(separator);
            }

            const link = document.createElement(item.href ? 'a' : 'span');
            if (item.href) {
                link.href = item.href;
                link.className = 'hover:text-blue-600 cursor-pointer';
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    router.navigate(item.href);
                });
            } else {
                link.className = 'font-medium text-gray-900';
            }
            link.textContent = item.label;
            breadcrumb.appendChild(link);
        });

        return breadcrumb;
    }
    static createPagination(currentPage, totalPages, onPageChange) {
        const pagination = document.createElement('div');
        pagination.className = 'flex justify-center items-center space-x-2 mt-6';

        const prevBtn = document.createElement('button');
        prevBtn.className = `btn btn-outline btn-sm ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : ''}`;
        prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevBtn.disabled = currentPage === 1;
        if (currentPage > 1) {
            prevBtn.addEventListener('click', () => onPageChange(currentPage - 1));
        }
        pagination.appendChild(prevBtn);
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);

        for (let i = startPage; i <= endPage; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `btn btn-sm ${i === currentPage ? 'btn-primary' : 'btn-outline'}`;
            pageBtn.textContent = i;
            if (i !== currentPage) {
                pageBtn.addEventListener('click', () => onPageChange(i));
            }
            pagination.appendChild(pageBtn);
        }
        const nextBtn = document.createElement('button');
        nextBtn.className = `btn btn-outline btn-sm ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : ''}`;
        nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextBtn.disabled = currentPage === totalPages;
        if (currentPage < totalPages) {
            nextBtn.addEventListener('click', () => onPageChange(currentPage + 1));
        }
        pagination.appendChild(nextBtn);

        return pagination;
    }
    static createSearchInput(placeholder, onSearch) {
        const container = document.createElement('div');
        container.className = 'relative';
        container.innerHTML = `
            <input type="text" class="form-input pl-10" placeholder="${placeholder}">
            <i class="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
        `;

        const input = container.querySelector('input');
        const debouncedSearch = Utils.debounce(onSearch, 300);
        
        input.addEventListener('input', (e) => {
            debouncedSearch(e.target.value);
        });

        return container;
    }
    static createFilterDropdown(label, options, onFilter) {
        const container = document.createElement('div');
        container.className = 'relative';
        container.innerHTML = `
            <label class="form-label">${label}</label>
            <select class="form-select">
                <option value="">All</option>
                ${options.map(option => `
                    <option value="${option.value}">${option.label}</option>
                `).join('')}
            </select>
        `;

        const select = container.querySelector('select');
        select.addEventListener('change', (e) => {
            onFilter(e.target.value);
        });

        return container;
    }
}
const componentManager = new ComponentManager();
window.ComponentManager = ComponentManager;