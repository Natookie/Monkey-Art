const StateManager = {
    storageKey: 'monkeyart:session',

    isAvailable() {
        try {
            const testKey = '__monkeyart_session_test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            return true;
        } catch (error) {
            console.warn('StateManager: localStorage unavailable:', error?.message || error);
            return false;
        }
    },

    parseStoredState() {
        if (!this.isAvailable()) {
            return {};
        }

        try {
            const raw = localStorage.getItem(this.storageKey);
            if (!raw) {
                return {};
            }
            const parsed = JSON.parse(raw);
            return typeof parsed === 'object' && parsed !== null ? parsed : {};
        } catch (error) {
            console.warn('StateManager: invalid session JSON, clearing:', error?.message || error);
            localStorage.removeItem(this.storageKey);
            return {};
        }
    },

    save(key, value) {
        if (!this.isAvailable()) {
            return false;
        }

        try {
            const state = this.parseStoredState();
            state[key] = value;
            localStorage.setItem(this.storageKey, JSON.stringify(state));
            return true;
        } catch (error) {
            console.error('StateManager: failed to save state:', error);
            return false;
        }
    },

    get(key, defaultValue = null) {
        const state = this.parseStoredState();
        if (state && Object.prototype.hasOwnProperty.call(state, key)) {
            return state[key];
        }
        return defaultValue;
    },

    getAll() {
        return this.parseStoredState();
    },

    hasState() {
        const state = this.parseStoredState();
        return Object.keys(state).length > 0;
    },

    clear() {
        if (!this.isAvailable()) {
            return false;
        }

        try {
            localStorage.removeItem(this.storageKey);
            return true;
        } catch (error) {
            console.error('StateManager: failed to clear state:', error);
            return false;
        }
    },
};
