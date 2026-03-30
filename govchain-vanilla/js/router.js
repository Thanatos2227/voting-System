class Router {
    constructor() {
        this.routes = new Map();
        this.currentRoute = null;
        this.init();
    }

    init() {
        this.addRoute('/', this.renderLandingPage.bind(this));
        this.addRoute('/login', this.renderLoginPage.bind(this));
        this.addRoute('/dashboard', this.renderDashboardPage.bind(this));
        this.addRoute('/create-vote', this.renderCreateVotePage.bind(this));
        this.addRoute('/vote/:id', this.renderVotePage.bind(this));

        window.addEventListener('popstate', this.handlePopState.bind(this));

        this.handleRoute();
    }

    addRoute(path, handler) {
        this.routes.set(path, handler);
    }

    navigate(path, pushState = true) {
        if (pushState) {
            history.pushState(null, '', path);
        }
        this.handleRoute(path);
    }

    handlePopState() {
        this.handleRoute();
    }

    handleRoute(path = null) {
        const currentPath = path || window.location.pathname;
        this.currentRoute = currentPath;

        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });

        if (this.isProtectedRoute(currentPath) && !authService.isAuthenticated()) {
            this.navigate('/login');
            return;
        }

        const route = this.matchRoute(currentPath);
        if (route) {
            route.handler(route.params);
        } else {
            this.renderLandingPage();
        }
    }

    matchRoute(path) {
        for (let [routePath, handler] of this.routes) {
            const params = this.extractParams(routePath, path);
            if (params !== null) {
                return { handler, params };
            }
        }
        return null;
    }

    extractParams(routePath, actualPath) {
        const routeParts = routePath.split('/');
        const actualParts = actualPath.split('/');

        if (routeParts.length !== actualParts.length) {
            return null;
        }

        const params = {};
        for (let i = 0; i < routeParts.length; i++) {
            const routePart = routeParts[i];
            const actualPart = actualParts[i];

            if (routePart.startsWith(':')) {
                const paramName = routePart.slice(1);
                params[paramName] = actualPart;
            } else if (routePart !== actualPart) {
                return null;
            }
        }

        return params;
    }

    isProtectedRoute(path) {
        const protectedRoutes = ['/dashboard', '/create-vote'];
        return protectedRoutes.some(route => path.startsWith(route)) || path.startsWith('/vote/');
    }

    renderLandingPage() {
        const page = document.getElementById('landing-page');
        page.classList.add('active');

        if (!authService.isAuthenticated()) {
            this.startAutoRedirect();
        }
    }

    startAutoRedirect() {
        const notification = document.getElementById('redirect-notification');
        const countdownElement = document.getElementById('countdown');
        
        if (notification && countdownElement) {
            notification.style.display = 'block';
            
            let countdown = 3;
            countdownElement.textContent = countdown;
            
            const timer = setInterval(() => {
                countdown--;
                if (countdown > 0) {
                    countdownElement.textContent = countdown;
                } else {
                    clearInterval(timer);
                    notification.style.display = 'none';
                    this.navigate('/login');
                }
            }, 1000);
        }
    }

    async renderLoginPage() {
        const page = document.getElementById('login-page');
        
        const content = await this.loadLoginPageContent();
        page.innerHTML = content;
        page.classList.add('active');

        this.initializeLoginForm();
    }

    async loadLoginPageContent() {
        const demoCredentials = authService.getDemoCredentials();
        
        return `
            <div class="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
                <div class="w-full max-w-md">
                    <!-- Login Card -->
                    <div class="card shadow-lg bg-white/80 backdrop-blur-sm mb-6">
                        <div class="card-header text-center">
                            <div class="flex items-center justify-center gap-2 mb-4">
                                <i class="fas fa-shield-alt text-2xl text-blue-600"></i>
                                <div>
                                    <h1 class="text-xl font-bold">GovChain Login</h1>
                                    <p class="text-sm text-gray-500">APEX Foundation</p>
                                </div>
                            </div>
                            <h2 class="card-title">Welcome Back</h2>
                            <p class="card-description">Sign in to access your governance dashboard</p>
                        </div>
                        <div class="card-content">
                            <form id="login-form" class="space-y-4">
                                <div class="form-group">
                                    <label class="form-label" for="username">Username</label>
                                    <input 
                                        type="text" 
                                        id="username" 
                                        name="username"
                                        class="form-input" 
                                        placeholder="Enter your username"
                                        required
                                        autocomplete="username"
                                    >
                                </div>
                                <div class="form-group">
                                    <label class="form-label" for="password">Password</label>
                                    <input 
                                        type="password" 
                                        id="password" 
                                        name="password"
                                        class="form-input" 
                                        placeholder="Enter your password"
                                        required
                                        autocomplete="current-password"
                                    >
                                </div>
                                <div id="login-error" class="alert alert-error" style="display: none;"></div>
                                <button type="submit" class="btn btn-primary w-full" id="login-btn">
                                    <i class="fas fa-sign-in-alt"></i>
                                    Sign In
                                </button>
                            </form>
                            <div class="text-center mt-4">
                                <button class="btn btn-outline btn-sm" onclick="router.navigate('/')">
                                    <i class="fas fa-arrow-left"></i>
                                    Back to Home
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Demo Credentials Card -->
                    <div class="card shadow-lg bg-white/60 backdrop-blur-sm">
                        <div class="card-header">
                            <h3 class="card-title text-lg">
                                <i class="fas fa-key text-blue-600"></i>
                                Demo Credentials
                            </h3>
                            <p class="card-description">Use these credentials to test different user roles</p>
                        </div>
                        <div class="card-content">
                            <div class="space-y-3">
                                ${demoCredentials.map(cred => `
                                    <div class="p-3 border rounded-lg bg-white/40 cursor-pointer hover:bg-white/60 transition-colors"
                                         onclick="fillLoginForm('${cred.username}', '${cred.password}')">
                                        <div class="flex justify-between items-start">
                                            <div>
                                                <div class="font-medium text-sm">${cred.username}</div>
                                                <div class="text-xs text-gray-600">${cred.password}</div>
                                            </div>
                                            <span class="badge badge-primary text-xs">${cred.role}</span>
                                        </div>
                                        <p class="text-xs text-gray-500 mt-1">${cred.description}</p>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    initializeLoginForm() {
        const form = document.getElementById('login-form');
        const errorDiv = document.getElementById('login-error');
        const loginBtn = document.getElementById('login-btn');

        window.fillLoginForm = (username, password) => {
            document.getElementById('username').value = username;
            document.getElementById('password').value = password;
        };

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const username = formData.get('username').trim();
            const password = formData.get('password');

            errorDiv.style.display = 'none';

            if (!username || !password) {
                this.showLoginError('Please enter both username and password');
                return;
            }

            try {
                loginBtn.disabled = true;
                loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';

                const result = await authService.login(username, password);
                
                if (result.success) {
                    Utils.showToast(`Welcome back, ${result.user.fullName || result.user.username}!`, 'success');
                    this.navigate('/dashboard');
                }
            } catch (error) {
                this.showLoginError(error.message);
            } finally {
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
            }
        });
    }

    showLoginError(message) {
        const errorDiv = document.getElementById('login-error');
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    }

    async renderDashboardPage() {
        const page = document.getElementById('dashboard-page');
        
        const content = await this.loadDashboardContent();
        page.innerHTML = content;
        page.classList.add('active');

        this.initializeDashboard();
    }

    async loadDashboardContent() {
        const user = authService.getCurrentUser();
        const votes = blockchain.getAllVotes();
        const activeVotes = blockchain.getActiveVotes();
        const completedVotes = blockchain.getCompletedVotes();
        const totalParticipants = votes.reduce((sum, vote) => sum + vote.totalVotes, 0);
        
        const canCreateVotes = authService.canCreateVotes();

        return `
            <div class="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
                <!-- Header -->
                <header class="navbar">
                    <div class="nav-container">
                        <div class="flex items-center gap-4">
                            <button class="btn btn-outline btn-sm" onclick="router.navigate('/')">
                                <i class="fas fa-arrow-left"></i>
                                Back to Home
                            </button>
                            <div class="nav-brand">
                                <i class="fas fa-shield-alt"></i>
                                <div>
                                    <h1>GovChain Dashboard</h1>
                                    <p>APEX Foundation</p>
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-4">
                            ${canCreateVotes ? `
                                <button class="btn btn-primary" onclick="router.navigate('/create-vote')">
                                    <i class="fas fa-plus"></i>
                                    Create Vote
                                </button>
                            ` : ''}
                            <div class="relative">
                                <button class="btn btn-outline" onclick="toggleUserMenu()" id="user-menu-btn">
                                    <i class="fas fa-user"></i>
                                    ${user.username}
                                    <i class="fas fa-chevron-down"></i>
                                </button>
                                <div id="user-menu" class="hidden absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border z-50">
                                    <div class="p-3 border-b">
                                        <div class="font-medium">${user.fullName || user.username}</div>
                                        <div class="text-sm text-gray-500">${user.email}</div>
                                        <span class="badge badge-primary mt-1">${user.role}</span>
                                    </div>
                                    <div class="p-1">
                                        <button class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded" onclick="authService.logout()">
                                            <i class="fas fa-sign-out-alt text-red-500"></i>
                                            Logout
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                <div class="container py-8">
                    <!-- Welcome Message -->
                    <div class="card mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-0 shadow-lg">
                        <div class="card-content">
                            <div class="flex justify-between items-center">
                                <div>
                                    <h2 class="text-xl font-bold text-gray-900 mb-2">
                                        Welcome back, ${user.username}!
                                    </h2>
                                    <p class="text-gray-600">
                                        ${user.role === 'admin' 
                                            ? 'You have full access to manage the governance platform.'
                                            : user.role === 'creator'
                                            ? 'You can create and manage voting initiatives.'
                                            : 'You can participate in active votes and view results.'}
                                    </p>
                                </div>
                                <div class="flex gap-2">
                                    <span class="badge badge-primary">${user.role}</span>
                                    ${user.organizationType ? `<span class="badge badge-outline">${user.organizationType}</span>` : ''}
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Tabs -->
                    <div class="tabs">
                        <div class="tab-list">
                            <button class="tab-trigger active" data-tab="overview">Overview</button>
                            <button class="tab-trigger" data-tab="active">Active Votes</button>
                            <button class="tab-trigger" data-tab="completed">Completed</button>
                            <button class="tab-trigger" data-tab="organizations">Organizations</button>
                        </div>

                        <!-- Overview Tab -->
                        <div class="tab-content active" id="overview-tab">
                            <!-- Stats Grid -->
                            <div class="grid grid-cols-4 mb-6">
                                <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                    <div class="card-content">
                                        <div class="flex justify-between items-center">
                                            <div>
                                                <p class="text-sm font-medium text-gray-600">Active Votes</p>
                                                <p class="text-3xl font-bold text-gray-900">${activeVotes.length}</p>
                                            </div>
                                            <i class="fas fa-vote-yea text-2xl text-blue-600"></i>
                                        </div>
                                    </div>
                                </div>
                                <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                    <div class="card-content">
                                        <div class="flex justify-between items-center">
                                            <div>
                                                <p class="text-sm font-medium text-gray-600">Total Participants</p>
                                                <p class="text-3xl font-bold text-gray-900">${totalParticipants}</p>
                                            </div>
                                            <i class="fas fa-users text-2xl text-green-600"></i>
                                        </div>
                                    </div>
                                </div>
                                <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                    <div class="card-content">
                                        <div class="flex justify-between items-center">
                                            <div>
                                                <p class="text-sm font-medium text-gray-600">Completed Votes</p>
                                                <p class="text-3xl font-bold text-gray-900">${completedVotes.length}</p>
                                            </div>
                                            <i class="fas fa-chart-line text-2xl text-purple-600"></i>
                                        </div>
                                    </div>
                                </div>
                                <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                    <div class="card-content">
                                        <div class="flex justify-between items-center">
                                            <div>
                                                <p class="text-sm font-medium text-gray-600">Security Score</p>
                                                <p class="text-3xl font-bold text-gray-900">99.9%</p>
                                            </div>
                                            <i class="fas fa-shield-alt text-2xl text-emerald-600"></i>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Recent Activity -->
                            <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                <div class="card-header">
                                    <h3 class="card-title">Recent Voting Activity</h3>
                                    <p class="card-description">Latest votes and governance decisions</p>
                                </div>
                                <div class="card-content">
                                    <div class="space-y-4" id="recent-activity">
                                        ${votes.length > 0 ? votes.slice(0, 5).map(vote => `
                                            <div class="flex justify-between items-center p-4 border rounded-lg bg-white/40">
                                                <div>
                                                    <h4 class="font-medium">${vote.title}</h4>
                                                    <p class="text-sm text-gray-600">${vote.organizationType}</p>
                                                </div>
                                                <span class="badge ${vote.status === 'active' ? 'badge-success' : 'badge-secondary'}">${vote.status}</span>
                                            </div>
                                        `).join('') : `
                                            <div class="text-center py-8 text-gray-500">
                                                <p>No votes created yet.</p>
                                                ${canCreateVotes ? 
                                                    '<p class="text-sm">Create your first vote to get started!</p>' : 
                                                    '<p class="text-sm">Votes will appear here when created by administrators.</p>'
                                                }
                                            </div>
                                        `}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Active Votes Tab -->
                        <div class="tab-content" id="active-tab">
                            <div class="flex justify-between items-center mb-6">
                                <h2 class="text-2xl font-bold text-gray-900">Active Votes</h2>
                                <span class="badge badge-success">${activeVotes.length} Active</span>
                            </div>
                            <div class="space-y-6" id="active-votes-container">
                                <!-- Active votes will be loaded here -->
                            </div>
                        </div>

                        <!-- Completed Votes Tab -->
                        <div class="tab-content" id="completed-tab">
                            <div class="flex justify-between items-center mb-6">
                                <h2 class="text-2xl font-bold text-gray-900">Completed Votes</h2>
                                <span class="badge badge-primary">${completedVotes.length} Completed</span>
                            </div>
                            <div class="space-y-6" id="completed-votes-container">
                                <!-- Completed votes will be loaded here -->
                            </div>
                        </div>

                        <!-- Organizations Tab -->
                        <div class="tab-content" id="organizations-tab">
                            <div class="flex justify-between items-center mb-6">
                                <h2 class="text-2xl font-bold text-gray-900">Governance Organizations</h2>
                                <span class="badge badge-warning">3 Organizations</span>
                            </div>
                            <div class="grid grid-cols-3" id="organizations-container">
                                <!-- Organizations will be loaded here -->
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    initializeDashboard() {
 
        this.initializeTabs();

        this.initializeUserMenu();
        
        this.loadVoteData();

        this.loadOrganizationsData();
    }

    initializeTabs() {
        const tabTriggers = document.querySelectorAll('.tab-trigger');
        const tabContents = document.querySelectorAll('.tab-content');

        tabTriggers.forEach(trigger => {
            trigger.addEventListener('click', () => {
                const tabId = trigger.getAttribute('data-tab');
                
                tabTriggers.forEach(t => t.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                
                trigger.classList.add('active');
                const targetContent = document.getElementById(`${tabId}-tab`);
                if (targetContent) {
                    targetContent.classList.add('active');
                }
            });
        });
    }

    initializeUserMenu() {
        window.toggleUserMenu = () => {
            const menu = document.getElementById('user-menu');
            menu.classList.toggle('hidden');
        };

        document.addEventListener('click', (e) => {
            const menu = document.getElementById('user-menu');
            const btn = document.getElementById('user-menu-btn');
            
            if (menu && btn && !menu.contains(e.target) && !btn.contains(e.target)) {
                menu.classList.add('hidden');
            }
        });
    }

    loadVoteData() {
        const activeVotes = blockchain.getActiveVotes();
        const completedVotes = blockchain.getCompletedVotes();
        
        this.renderVotesList(activeVotes, 'active-votes-container');
        this.renderVotesList(completedVotes, 'completed-votes-container');
    }

    renderVotesList(votes, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (votes.length === 0) {
            container.innerHTML = `
                <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                    <div class="card-content text-center py-12">
                        <i class="fas fa-vote-yea text-4xl text-gray-400 mb-4"></i>
                        <h3 class="text-lg font-medium text-gray-900 mb-2">No ${containerId.includes('active') ? 'Active' : 'Completed'} Votes</h3>
                        <p class="text-gray-600 mb-4">
                            ${authService.canCreateVotes() 
                                ? 'Create a new vote to start the governance process.'
                                : `${containerId.includes('active') ? 'Active' : 'Completed'} votes will appear here when created by administrators.`}
                        </p>
                        ${authService.canCreateVotes() ? `
                            <button class="btn btn-primary" onclick="router.navigate('/create-vote')">
                                <i class="fas fa-plus"></i>
                                Create Vote
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = votes.map(vote => this.renderVoteCard(vote)).join('');
    }

    renderVoteCard(vote) {
        const user = authService.getCurrentUser();
        const hasVoted = blockchain.hasUserVoted(user.id, vote.id);
        const canVote = vote.status === 'active' && !hasVoted;
        
        return `
            <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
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
                            <button class="btn btn-primary" onclick="openVoteModal('${vote.id}')">
                                <i class="fas fa-vote-yea"></i>
                                Cast Vote
                            </button>
                        ` : ''}
                        <button class="btn btn-outline" onclick="viewVoteDetails('${vote.id}')">
                            <i class="fas fa-eye"></i>
                            View Details
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    loadOrganizationsData() {
        const organizationsContainer = document.getElementById('organizations-container');
        if (!organizationsContainer) return;

        const organizations = [
            {
                id: '1',
                name: 'Tech Corp Board',
                type: 'corporation',
                memberCount: 150,
                activeVotes: 2,
                totalVotes: 45,
                description: 'Corporate governance for technology company'
            },
            {
                id: '2',
                name: 'University Senate',
                type: 'university',
                memberCount: 500,
                activeVotes: 1,
                totalVotes: 23,
                description: 'Academic governance and policy decisions'
            },
            {
                id: '3',
                name: 'DeFi Protocol DAO',
                type: 'dao',
                memberCount: 2500,
                activeVotes: 3,
                totalVotes: 67,
                description: 'Decentralized autonomous organization governance'
            }
        ];

        organizationsContainer.innerHTML = organizations.map(org => `
            <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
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
            </div>
        `).join('');
    }

    async renderCreateVotePage() {
        const page = document.getElementById('create-vote-page');
        
        if (!authService.canCreateVotes()) {
            Utils.showToast('You do not have permission to create votes', 'error');
            this.navigate('/dashboard');
            return;
        }
        
        const content = await this.loadCreateVoteContent();
        page.innerHTML = content;
        page.classList.add('active');

        this.initializeCreateVoteForm();
    }

    async loadCreateVoteContent() {
        const user = authService.getCurrentUser();
        
        return `
            <div class="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4">
                <div class="max-w-4xl mx-auto">
                    <!-- Header -->
                    <div class="flex items-center gap-4 mb-8">
                        <button class="btn btn-outline" onclick="router.navigate('/dashboard')">
                            <i class="fas fa-arrow-left"></i>
                            Back to Dashboard
                        </button>
                        <div class="flex items-center gap-2">
                            <i class="fas fa-shield-alt text-2xl text-blue-600"></i>
                            <h1 class="text-2xl font-bold text-gray-900">Create New Vote</h1>
                        </div>
                    </div>

                    <!-- User Info -->
                    <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg mb-6">
                        <div class="card-content">
                            <div class="flex justify-between items-center">
                                <div>
                                    <p class="text-sm text-gray-600">Creating vote as:</p>
                                    <p class="font-medium">${user.username} (${user.role})</p>
                                </div>
                                <span class="badge badge-primary">${user.organizationType || 'General'}</span>
                            </div>
                        </div>
                    </div>

                    <form id="create-vote-form" class="space-y-6">
                        <div class="grid md:grid-cols-2 gap-6">
                            <!-- Basic Information -->
                            <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                <div class="card-header">
                                    <h3 class="card-title flex items-center gap-2">
                                        <i class="fas fa-info-circle text-blue-600"></i>
                                        Basic Information
                                    </h3>
                                    <p class="card-description">Set up the fundamental details of your vote</p>
                                </div>
                                <div class="card-content space-y-4">
                                    <div class="form-group">
                                        <label class="form-label" for="title">Vote Title *</label>
                                        <input 
                                            type="text" 
                                            id="title" 
                                            name="title"
                                            class="form-input" 
                                            placeholder="e.g., Board Member Election 2024"
                                            required
                                        >
                                    </div>

                                    <div class="form-group">
                                        <label class="form-label" for="description">Description *</label>
                                        <textarea 
                                            id="description" 
                                            name="description"
                                            class="form-textarea" 
                                            placeholder="Provide detailed information about this vote..."
                                            rows="4"
                                            required
                                        ></textarea>
                                    </div>

                                    <div class="form-group">
                                        <label class="form-label" for="creator">Creator Name</label>
                                        <input 
                                            type="text" 
                                            id="creator" 
                                            name="creator"
                                            class="form-input" 
                                            placeholder="Your name or organization"
                                            value="${user.username}"
                                        >
                                    </div>

                                    <div class="form-group">
                                        <label class="form-label" for="organizationType">Organization Type *</label>
                                        <select id="organizationType" name="organizationType" class="form-select" required>
                                            <option value="corporation" ${user.organizationType === 'corporation' ? 'selected' : ''}>Corporation</option>
                                            <option value="university" ${user.organizationType === 'university' ? 'selected' : ''}>University</option>
                                            <option value="dao" ${user.organizationType === 'dao' ? 'selected' : ''}>DAO</option>
                                            <option value="government" ${user.organizationType === 'government' ? 'selected' : ''}>Government</option>
                                            <option value="community" ${user.organizationType === 'community' ? 'selected' : ''}>Community</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <!-- Voting Configuration -->
                            <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                                <div class="card-header">
                                    <h3 class="card-title flex items-center gap-2">
                                        <i class="fas fa-cog text-green-600"></i>
                                        Voting Configuration
                                    </h3>
                                    <p class="card-description">Configure voting parameters and timeline</p>
                                </div>
                                <div class="card-content space-y-4">
                                    <div class="grid grid-cols-2 gap-4">
                                        <div class="form-group">
                                            <label class="form-label" for="startDate">Start Date *</label>
                                            <input 
                                                type="datetime-local" 
                                                id="startDate" 
                                                name="startDate"
                                                class="form-input" 
                                                required
                                            >
                                        </div>
                                        <div class="form-group">
                                            <label class="form-label" for="endDate">End Date *</label>
                                            <input 
                                                type="datetime-local" 
                                                id="endDate" 
                                                name="endDate"
                                                class="form-input" 
                                                required
                                            >
                                        </div>
                                    </div>

                                    <div class="form-group">
                                        <label class="form-label" for="quorum">Required Quorum (optional)</label>
                                        <input 
                                            type="number" 
                                            id="quorum" 
                                            name="quorum"
                                            class="form-input" 
                                            placeholder="Minimum number of votes required"
                                            min="1"
                                        >
                                    </div>

                                    <div class="form-checkbox">
                                        <input type="checkbox" id="isPublic" name="isPublic" checked>
                                        <label for="isPublic">
                                            <strong>Public Vote</strong><br>
                                            <span class="text-sm text-gray-600">Allow public viewing of results</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Voting Options -->
                        <div class="card bg-white/60 backdrop-blur-sm border-0 shadow-lg">
                            <div class="card-header">
                                <div class="flex justify-between items-center">
                                    <h3 class="card-title">Voting Options</h3>
                                    <span class="badge badge-outline" id="options-count">2 options</span>
                                </div>
                                <p class="card-description">Add the choices voters can select from (minimum 2 required)</p>
                            </div>
                            <div class="card-content">
                                <div class="space-y-4" id="options-container">
                                    <div class="flex items-center gap-2 option-row">
                                        <input type="text" class="form-input flex-1" placeholder="Option 1" name="option" required>
                                        <button type="button" class="btn btn-outline btn-sm text-red-600 remove-option" disabled>
                                            <i class="fas fa-times"></i>
                                        </button>
                                    </div>
                                    <div class="flex items-center gap-2 option-row">
                                        <input type="text" class="form-input flex-1" placeholder="Option 2" name="option" required>
                                        <button type="button" class="btn btn-outline btn-sm text-red-600 remove-option" disabled>
                                            <i class="fas fa-times"></i>
                                        </button>
                                    </div>
                                </div>
                                
                                <button type="button" class="btn btn-outline w-full mt-4" id="add-option-btn">
                                    <i class="fas fa-plus"></i>
                                    Add Option
                                </button>
                            </div>
                        </div>

                        <!-- Error Display -->
                        <div id="create-vote-error" class="alert alert-error" style="display: none;"></div>

                        <!-- Submit Button -->
                        <div class="flex justify-end gap-4">
                            <button type="button" class="btn btn-outline" onclick="router.navigate('/dashboard')">
                                Cancel
                            </button>
                            <button type="submit" class="btn btn-primary" id="create-vote-btn">
                                <i class="fas fa-plus"></i>
                                Create Vote
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    initializeCreateVoteForm() {
        const form = document.getElementById('create-vote-form');
        const errorDiv = document.getElementById('create-vote-error');
        const createBtn = document.getElementById('create-vote-btn');
        const addOptionBtn = document.getElementById('add-option-btn');
        const optionsContainer = document.getElementById('options-container');
        const optionsCount = document.getElementById('options-count');

        const now = new Date();
        const startDate = new Date(now.getTime() + 60 * 60 * 1000); 
        const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); 
        
        document.getElementById('startDate').value = Utils.formatDateForInput(startDate);
        document.getElementById('endDate').value = Utils.formatDateForInput(endDate);

        addOptionBtn.addEventListener('click', () => {
            const optionRows = optionsContainer.querySelectorAll('.option-row');
            if (optionRows.length >= 10) return;

            const newRow = document.createElement('div');
            newRow.className = 'flex items-center gap-2 option-row';
            newRow.innerHTML = `
                <input type="text" class="form-input flex-1" placeholder="Option ${optionRows.length + 1}" name="option" required>
                <button type="button" class="btn btn-outline btn-sm text-red-600 remove-option">
                    <i class="fas fa-times"></i>
                </button>
            `;

            optionsContainer.appendChild(newRow);
            this.updateOptionsUI();
        });

        optionsContainer.addEventListener('click', (e) => {
            if (e.target.closest('.remove-option')) {
                const optionRow = e.target.closest('.option-row');
                optionRow.remove();
                this.updateOptionsUI();
            }
        });

        optionsContainer.addEventListener('input', () => {
            this.updateOptionsUI();
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleCreateVoteSubmit(form, errorDiv, createBtn);
        });

        this.updateOptionsUI();
    }

    updateOptionsUI() {
        const optionsContainer = document.getElementById('options-container');
        const optionsCount = document.getElementById('options-count');
        const addOptionBtn = document.getElementById('add-option-btn');
        
        const optionRows = optionsContainer.querySelectorAll('.option-row');
        const filledOptions = Array.from(optionRows).filter(row => {
            const input = row.querySelector('input');
            return input && input.value.trim() !== '';
        });

        optionsCount.textContent = `${filledOptions.length} options`;

        optionRows.forEach((row, index) => {
            const removeBtn = row.querySelector('.remove-option');
            removeBtn.disabled = optionRows.length <= 2;
        });

        addOptionBtn.disabled = optionRows.length >= 10;
        if (optionRows.length >= 10) {
            addOptionBtn.innerHTML = '<i class="fas fa-times"></i> Maximum 10 options';
        } else {
            addOptionBtn.innerHTML = '<i class="fas fa-plus"></i> Add Option';
        }
    }

    async handleCreateVoteSubmit(form, errorDiv, createBtn) {
        const formData = new FormData(form);
        
        errorDiv.style.display = 'none';

        try {
            const validation = this.validateCreateVoteForm(formData);
            if (!validation.isValid) {
                this.showCreateVoteError(validation.error);
                return;
            }

            createBtn.disabled = true;
            createBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Vote...';

            const voteData = this.prepareVoteData(formData);
            
            const result = await blockchain.createVote(voteData);
            
            if (result.success) {
                Utils.showToast('Vote created successfully!', 'success');
                this.navigate('/dashboard');
            }
        } catch (error) {
            this.showCreateVoteError(error.message);
        } finally {
            createBtn.disabled = false;
            createBtn.innerHTML = '<i class="fas fa-plus"></i> Create Vote';
        }
    }

    validateCreateVoteForm(formData) {
        const title = formData.get('title')?.trim();
        const description = formData.get('description')?.trim();
        const startDate = formData.get('startDate');
        const endDate = formData.get('endDate');
        const options = formData.getAll('option').filter(opt => opt.trim() !== '');

        if (!title) return { isValid: false, error: 'Vote title is required' };
        if (!description) return { isValid: false, error: 'Vote description is required' };
        if (!startDate) return { isValid: false, error: 'Start date is required' };
        if (!endDate) return { isValid: false, error: 'End date is required' };

        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();

        if (start < now) return { isValid: false, error: 'Start date cannot be in the past' };
        if (end <= start) return { isValid: false, error: 'End date must be after start date' };

        if (options.length < 2) return { isValid: false, error: 'Please provide at least 2 voting options' };

        const quorum = formData.get('quorum');
        if (quorum && parseInt(quorum) < 1) {
            return { isValid: false, error: 'Quorum must be at least 1' };
        }

        return { isValid: true };
    }

    prepareVoteData(formData) {
        const options = formData.getAll('option')
            .filter(opt => opt.trim() !== '')
            .map((text, index) => ({
                id: `option_${index + 1}`,
                text: text.trim(),
                votes: 0,
                percentage: 0
            }));

        return {
            id: Utils.generateId(),
            title: formData.get('title').trim(),
            description: formData.get('description').trim(),
            creator: formData.get('creator').trim() || authService.getCurrentUser().username,
            organizationType: formData.get('organizationType'),
            startDate: new Date(formData.get('startDate')),
            endDate: new Date(formData.get('endDate')),
            status: 'active',
            options: options,
            totalVotes: 0,
            isPublic: formData.has('isPublic'),
            requiredQuorum: formData.get('quorum') ? parseInt(formData.get('quorum')) : undefined
        };
    }

    showCreateVoteError(message) {
        const errorDiv = document.getElementById('create-vote-error');
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
      
        errorDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    async renderVotePage(params) {
        const voteId = params.id;
        const vote = blockchain.getVoteById(voteId);
        
        if (!vote) {
            Utils.showToast('Vote not found', 'error');
            this.navigate('/dashboard');
            return;
        }

        this.navigate('/dashboard');
        setTimeout(() => {
            window.viewVoteDetails && window.viewVoteDetails(voteId);
        }, 100);
    }
}

window.openVoteModal = (voteId) => {
    const vote = blockchain.getVoteById(voteId);
    if (!vote) return;

    const user = authService.getCurrentUser();
    const hasVoted = blockchain.hasUserVoted(user.id, vote.id);
    
    if (hasVoted) {
        Utils.showToast('You have already voted in this election', 'info');
        return;
    }

    if (vote.status !== 'active') {
        Utils.showToast('This vote is not currently active', 'error');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
    modal.innerHTML = `
        <div class="bg-white rounded-lg max-w-md w-full max-h-96 overflow-y-auto">
            <div class="p-6">
                <div class="flex justify-between items-start mb-4">
                    <h3 class="text-lg font-bold">${vote.title}</h3>
                    <button class="text-gray-500 hover:text-gray-700" onclick="this.closest('.fixed').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <p class="text-gray-600 mb-4">${vote.description}</p>
                <div class="space-y-2 mb-4">
                    ${vote.options.map(option => `
                        <label class="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                            <input type="radio" name="vote-option" value="${option.id}" class="mr-3">
                            <span>${option.text}</span>
                        </label>
                    `).join('')}
                </div>
                <div class="flex gap-2">
                    <button class="btn btn-outline flex-1" onclick="this.closest('.fixed').remove()">
                        Cancel
                    </button>
                    <button class="btn btn-primary flex-1" onclick="submitVote('${vote.id}', this)">
                        <i class="fas fa-vote-yea"></i>
                        Submit Vote
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
};

window.submitVote = async (voteId, button) => {
    const modal = button.closest('.fixed');
    const selectedOption = modal.querySelector('input[name="vote-option"]:checked');
    
    if (!selectedOption) {
        Utils.showToast('Please select an option', 'error');
        return;
    }

    try {
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

        const user = authService.getCurrentUser();
        await blockchain.submitVote(voteId, selectedOption.value, user.id);
        
        Utils.showToast('Vote submitted successfully!', 'success');
        modal.remove();
        
        if (router.currentRoute === '/dashboard') {
            router.handleRoute('/dashboard');
        }
    } catch (error) {
        Utils.showToast(error.message, 'error');
        button.disabled = false;
        button.innerHTML = '<i class="fas fa-vote-yea"></i> Submit Vote';
    }
};

window.viewVoteDetails = (voteId) => {
    const vote = blockchain.getVoteById(voteId);
    if (!vote) return;

    const results = blockchain.getVoteResults(voteId);
    
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
    modal.innerHTML = `
        <div class="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto">
            <div class="p-6">
                <div class="flex justify-between items-start mb-4">
                    <h3 class="text-xl font-bold">${vote.title}</h3>
                    <button class="text-gray-500 hover:text-gray-700" onclick="this.closest('.fixed').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div><span class="text-gray-500">Creator:</span> <span class="font-medium">${vote.creator}</span></div>
                    <div><span class="text-gray-500">Organization:</span> <span class="font-medium">${vote.organizationType}</span></div>
                    <div><span class="text-gray-500">Status:</span> <span class="badge badge-${vote.status === 'active' ? 'success' : 'secondary'}">${vote.status}</span></div>
                    <div><span class="text-gray-500">Total Votes:</span> <span class="font-medium">${vote.totalVotes}</span></div>
                    <div><span class="text-gray-500">Start:</span> <span class="font-medium">${Utils.formatDate(vote.startDate)}</span></div>
                    <div><span class="text-gray-500">End:</span> <span class="font-medium">${Utils.formatDate(vote.endDate)}</span></div>
                </div>

                <p class="text-gray-600 mb-4">${vote.description}</p>
                
                <h4 class="font-bold mb-3">Results:</h4>
                <div class="space-y-3 mb-4">
                    ${vote.options.map(option => `
                        <div class="p-3 border rounded-lg">
                            <div class="flex justify-between items-center mb-2">
                                <span class="font-medium">${option.text}</span>
                                <span class="text-sm text-gray-600">${option.votes} votes (${option.percentage}%)</span>
                            </div>
                            <div class="w-full bg-gray-200 rounded-full h-3">
                                <div class="bg-blue-600 h-3 rounded-full transition-all duration-300" style="width: ${option.percentage}%"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                ${results.winner && vote.totalVotes > 0 ? `
                    <div class="alert alert-success">
                        <i class="fas fa-trophy"></i>
                        <strong>Leading Option:</strong> ${results.winner.text} (${results.winner.percentage}%)
                    </div>
                ` : ''}

                <div class="flex justify-end">
                    <button class="btn btn-primary" onclick="this.closest('.fixed').remove()">
                        Close
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
};

const router = new Router();
window.router = router;