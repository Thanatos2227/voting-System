class BlockchainService {
    constructor() {
        this.votes = [];
        this.blocks = [];
        this.userVotes = new Map();
        this.init();
    }

    async init() {
        await this.loadVotes();
        this.loadUserVotes();
    }

    async loadVotes() {
        try {
            const storedVotes = Utils.storage.get('votes_data');
            
            if (storedVotes && storedVotes.votes) {
                this.votes = storedVotes.votes;
            } else {
                const voteData = await Utils.api.loadData('votes.json');
                this.votes = voteData.votes || [];
                Utils.storage.set('votes_data', { votes: this.votes });
            }
            this.updateVoteStatuses();
        } catch (error) {
            console.error('Error loading votes:', error);
            this.votes = [];
        }
    }
    loadUserVotes() {
        const userVotes = Utils.storage.get('user_votes');
        if (userVotes) {
            this.userVotes = new Map(Object.entries(userVotes));
        }
    }
    saveUserVotes() {
        const userVotesObj = Object.fromEntries(this.userVotes);
        Utils.storage.set('user_votes', userVotesObj);
    }
    saveVotes() {
        Utils.storage.set('votes_data', { votes: this.votes });
    }
    updateVoteStatuses() {
        const now = new Date();
        let updated = false;
        this.votes.forEach(vote => {
            const startDate = new Date(vote.startDate);
            const endDate = new Date(vote.endDate);
            
            let newStatus;
            if (now < startDate) {
                newStatus = 'pending';
            } else if (now >= startDate && now <= endDate) {
                newStatus = 'active';
            } else {
                newStatus = 'completed';
            }
            
            if (vote.status !== newStatus) {
                vote.status = newStatus;
                updated = true;
            }
        });
        
        if (updated) {
            this.saveVotes();
        }
    }

    generateBlockchainHash() {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2);
        return `0x${timestamp.toString(16)}${random}`;
    }

    async createVote(voteData) {
        try {
            Utils.showLoading();
            await Utils.api.delay(1500);
            const newVote = {
                ...voteData,
                id: voteData.id || Utils.generateId(),
                totalVotes: 0,
                blockchainHash: this.generateBlockchainHash(),
                createdAt: new Date().toISOString()
            };
            newVote.options.forEach(option => {
                option.votes = 0;
                option.percentage = 0;
            });
            this.votes.push(newVote);
            this.saveVotes();
            this.createBlock({
                type: 'VOTE_CREATED',
                voteId: newVote.id,
                creator: newVote.creator,
                timestamp: new Date().toISOString(),
                hash: newVote.blockchainHash
            });
            
            Utils.hideLoading();
            return { success: true, vote: newVote };
            
        } catch (error) {
            Utils.hideLoading();
            throw error;
        }
    }

    async submitVote(voteId, optionId, userId) {
        try {
            Utils.showLoading();
            await Utils.api.delay(1000);
            const userVoteKey = `${userId}_${voteId}`;
            if (this.userVotes.has(userVoteKey)) {
                throw new Error('You have already voted in this election');
            }
            const vote = this.votes.find(v => v.id === voteId);
            if (!vote) {
                throw new Error('Vote not found');
            }
            if (vote.status !== 'active') {
                throw new Error('This vote is not currently active');
            }
            const option = vote.options.find(o => o.id === optionId);
            if (!option) {
                throw new Error('Invalid vote option');
            }
            this.userVotes.set(userVoteKey, {
                voteId: voteId,
                optionId: optionId,
                userId: userId,
                timestamp: new Date().toISOString(),
                blockchainHash: this.generateBlockchainHash()
            });
            option.votes += 1;
            vote.totalVotes += 1;
            vote.options.forEach(opt => {
                opt.percentage = Utils.calculatePercentage(opt.votes, vote.totalVotes);
            });
            this.saveVotes();
            this.saveUserVotes();
            this.createBlock({
                type: 'VOTE_CAST',
                voteId: voteId,
                optionId: optionId,
                userId: userId,
                timestamp: new Date().toISOString(),
                hash: this.userVotes.get(userVoteKey).blockchainHash
            });
            
            Utils.hideLoading();
            return { success: true, vote: vote };
            
        } catch (error) {
            Utils.hideLoading();
            throw error;
        }
    }

    createBlock(blockData) {
        const block = {
            id: Utils.generateId(),
            ...blockData,
            previousHash: this.blocks.length > 0 ? this.blocks[this.blocks.length - 1].hash : '0x0',
            merkleRoot: this.generateBlockchainHash(),
            nonce: Math.floor(Math.random() * 1000000)
        };
        
        this.blocks.push(block);
        Utils.storage.set('blockchain_blocks', this.blocks);
        
        console.log('New block created:', block);
    }
    getAllVotes() {
        this.updateVoteStatuses();
        return [...this.votes];
    }
    getVoteById(id) {
        this.updateVoteStatuses();
        return this.votes.find(v => v.id === id);
    }
    getVotesByCreator(creator) {
        this.updateVoteStatuses();
        return this.votes.filter(v => v.creator === creator);
    }
    getVotesByOrganization(organizationType) {
        this.updateVoteStatuses();
        return this.votes.filter(v => v.organizationType === organizationType);
    }
    getActiveVotes() {
        this.updateVoteStatuses();
        return this.votes.filter(v => v.status === 'active');
    }
    getCompletedVotes() {
        this.updateVoteStatuses();
        return this.votes.filter(v => v.status === 'completed');
    }
    hasUserVoted(userId, voteId) {
        const userVoteKey = `${userId}_${voteId}`;
        return this.userVotes.has(userVoteKey);
    }
    getUserVote(userId, voteId) {
        const userVoteKey = `${userId}_${voteId}`;
        return this.userVotes.get(userVoteKey);
    }
    getVoteResults(voteId) {
        const vote = this.getVoteById(voteId);
        if (!vote) return null;
        return {
            voteId: vote.id,
            title: vote.title,
            totalVotes: vote.totalVotes,
            status: vote.status,
            options: vote.options.map(option => ({
                id: option.id,
                text: option.text,
                votes: option.votes,
                percentage: option.percentage
            })),
            winner: vote.options.reduce((prev, current) => 
                (prev.votes > current.votes) ? prev : current
            ),
            quorumMet: vote.requiredQuorum ? vote.totalVotes >= vote.requiredQuorum : true
        };
    }
    async deleteVote(voteId, userId) {
        try {
            Utils.showLoading();
            await Utils.api.delay(500);
            
            const vote = this.votes.find(v => v.id === voteId);
            if (!vote) {
                throw new Error('Vote not found');
            }
            const user = authService.getCurrentUser();
            if (!user || (vote.creator !== user.username && user.role !== 'admin')) {
                throw new Error('You do not have permission to delete this vote');
            }
            this.votes = this.votes.filter(v => v.id !== voteId);
            for (let [key, userVote] of this.userVotes.entries()) {
                if (userVote.voteId === voteId) {
                    this.userVotes.delete(key);
                }
            }
            this.saveVotes();
            this.saveUserVotes();
            this.createBlock({
                type: 'VOTE_DELETED',
                voteId: voteId,
                deletedBy: userId,
                timestamp: new Date().toISOString(),
                hash: this.generateBlockchainHash()
            });
            
            Utils.hideLoading();
            return { success: true };
            
        } catch (error) {
            Utils.hideLoading();
            throw error;
        }
    }

    getBlockchainStats() {
        return {
            totalBlocks: this.blocks.length,
            totalVotes: this.votes.length,
            totalCastVotes: Array.from(this.userVotes.values()).length,
            activeVotes: this.getActiveVotes().length,
            completedVotes: this.getCompletedVotes().length
        };
    }
    getAuditTrail(voteId) {
        return this.blocks.filter(block => block.voteId === voteId);
    }

    verifyVoteIntegrity(voteId) {
        const vote = this.getVoteById(voteId);
        if (!vote) return false;
        if (!vote.blockchainHash) return false;
        const auditTrail = this.getAuditTrail(voteId);
        if (auditTrail.length === 0) return false;
        return true;
    }
}
const blockchain = new BlockchainService();
window.blockchain = blockchain;