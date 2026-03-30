class AuthService {
    constructor() {
        this.currentUser = null;
        this.sessionKey = 'govchain_session';
        this.init();
    }

    async init() {
        this.loadSession();
    }

    loadSession() {
        const session = Utils.storage.get(this.sessionKey);
        if (session && session.user && session.expiresAt > Date.now()) {
            this.currentUser = session.user;
        } else {
            this.clearSession();
        }
    }

    saveSession(user) {
        const session = {
            user: user,
            expiresAt: Date.now() + (24 * 60 * 60 * 1000)
        };
        Utils.storage.set(this.sessionKey, session);
        this.currentUser = user;
    }

    clearSession() {
        Utils.storage.remove(this.sessionKey);
        this.currentUser = null;
    }

    async login(username, password) {
        try {
            Utils.showLoading();

            const res = await fetch("http://localhost:5000/api/users/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();

            if (data.message !== "Login Success") {
                throw new Error("Invalid username or password");
            }

            const sessionUser = {
                username: username,
                role: "voter"
            };

            this.saveSession(sessionUser);

            Utils.hideLoading();
            return { success: true, user: sessionUser };

        } catch (error) {
            Utils.hideLoading();
            throw error;
        }
    }

    async register(userData) {
        try {
            Utils.showLoading();

            const res = await fetch("http://localhost:5000/api/users/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: userData.username,
                    password: userData.password
                })
            });

            const data = await res.json();

            if (data.message !== "User Registered") {
                throw new Error("Registration Failed");
            }

            Utils.hideLoading();
            return { success: true };

        } catch (error) {
            Utils.hideLoading();
            throw error;
        }
    }

    logout() {
        this.clearSession();
        Utils.showToast('Logged out successfully', 'success');
        router.navigate('/');
    }

    isAuthenticated() {
        return this.currentUser !== null;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    hasRole(role) {
        return this.currentUser && this.currentUser.role === role;
    }

    canCreateVotes() {
        return true;
    }

    canVote() {
        return this.currentUser !== null;
    }
    getDemoCredentials() {
    return [
        {
            username: 'admin',
            password: 'admin123',
            role: 'Administrator'
        },
        {
            username: 'creator1',
            password: 'creator123',
            role: 'Vote Creator'
        },
        {
            username: 'voter1',
            password: 'voter123',
            role: 'Voter'
        }
    ];
}

    updateLastLogin() {
        return true;
    }
}

const authService = new AuthService();
window.authService = authService;