// In-memory token storage (can be upgraded to database later)
const userTokens = new Map();

const TOKEN_COSTS = {
    AI_SUGGESTION: 20,
    INITIAL_FREE_TOKENS: 100
};

/**
 * Initialize a new user with free tokens
 * @param {string} userId - User session ID
 * @returns {number} - Initial token balance
 */
export function initializeUser(userId) {
    if (!userTokens.has(userId)) {
        userTokens.set(userId, TOKEN_COSTS.INITIAL_FREE_TOKENS);
    }
    return userTokens.get(userId);
}

/**
 * Get user's token balance
 * @param {string} userId - User session ID
 * @returns {number} - Current token balance
 */
export function getTokenBalance(userId) {
    if (!userTokens.has(userId)) {
        return initializeUser(userId);
    }
    return userTokens.get(userId);
}

/**
 * Deduct tokens for AI usage
 * @param {string} userId - User session ID
 * @param {number} amount - Tokens to deduct (default: AI_SUGGESTION cost)
 * @returns {Object} - Result with success status and new balance
 */
export function deductTokens(userId, amount = TOKEN_COSTS.AI_SUGGESTION) {
    const currentBalance = getTokenBalance(userId);

    if (currentBalance < amount) {
        return {
            success: false,
            balance: currentBalance,
            message: 'Insufficient tokens'
        };
    }

    const newBalance = currentBalance - amount;
    userTokens.set(userId, newBalance);

    return {
        success: true,
        balance: newBalance,
        deducted: amount
    };
}

/**
 * Add tokens to user's balance (after purchase)
 * @param {string} userId - User session ID
 * @param {number} amount - Tokens to add
 * @returns {number} - New token balance
 */
export function addTokens(userId, amount) {
    const currentBalance = getTokenBalance(userId);
    const newBalance = currentBalance + amount;
    userTokens.set(userId, newBalance);
    return newBalance;
}

/**
 * Check if user has enough tokens
 * @param {string} userId - User session ID
 * @param {number} required - Required token amount
 * @returns {boolean} - True if user has enough tokens
 */
export function hasEnoughTokens(userId, required = TOKEN_COSTS.AI_SUGGESTION) {
    return getTokenBalance(userId) >= required;
}

/**
 * Get token pricing information
 * @returns {Object} - Token costs and packages
 */
export function getTokenPricing() {
    return {
        costs: TOKEN_COSTS,
        packages: [
            { tokens: 100, price: 500, currency: 'NGN', name: 'Starter Pack' },
            { tokens: 500, price: 2000, currency: 'NGN', name: 'Professional Pack', bonus: 50 },
            { tokens: 1000, price: 3500, currency: 'NGN', name: 'Premium Pack', bonus: 150 }
        ]
    };
}

export { TOKEN_COSTS };
