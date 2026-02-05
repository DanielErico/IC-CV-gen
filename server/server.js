import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import session from 'express-session';
import dotenv from 'dotenv';
import { improveCVContent, validateAIService } from './services/aiService.js';
import {
    getTokenBalance,
    deductTokens,
    addTokens,
    hasEnoughTokens,
    getTokenPricing,
    initializeUser
} from './services/tokenService.js';
import {
    initializePayment,
    verifyPayment,
    validatePaymentService,
    calculateTokensForAmount
} from './services/paymentService.js';
import { calculateATSScore, analyzeSections, identifyWeakSections } from './services/atsService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Validate required services
try {
    validateAIService();
    validatePaymentService();
    console.log('✅ All services configured correctly');
} catch (error) {
    console.error('❌ Service configuration error:', error.message);
    console.error('Please check your .env file and ensure all API keys are set');
    process.exit(1);
}


// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            connectSrc: ["'self'", "http://localhost:*", "http://127.0.0.1:*", "https://api.paystack.co"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);

        // Allow any localhost origin in development
        if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
            return callback(null, true);
        }

        // In production, use specific origin from env
        if (process.env.NODE_ENV === 'production' && origin === process.env.FRONTEND_URL) {
            return callback(null, true);
        }

        callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session middleware
app.use(session({
    secret: process.env.SESSION_SECRET || 'cv-generator-secret-key-change-in-production',
    resave: false,
    saveUninitialized: true,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Rate limiting for AI endpoints
const aiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10, // 10 requests per minute
    message: 'Too many AI requests, please try again later'
});

// Initialize user session
app.use((req, res, next) => {
    if (!req.session.userId) {
        req.session.userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        initializeUser(req.session.userId);
    }
    next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'CV Generator API is running',
        timestamp: new Date().toISOString()
    });
});

// Get token balance
app.get('/api/tokens/balance', (req, res) => {
    try {
        const balance = getTokenBalance(req.session.userId);
        res.json({
            success: true,
            balance,
            userId: req.session.userId
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get token balance'
        });
    }
});

// Get token pricing
app.get('/api/tokens/pricing', (req, res) => {
    try {
        const pricing = getTokenPricing();
        res.json({
            success: true,
            ...pricing,
            paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get pricing information'
        });
    }
});

// AI suggestion endpoint
app.post('/api/ai/suggest', aiLimiter, async (req, res) => {
    try {
        const { content, section } = req.body;

        // Validation
        if (!content || typeof content !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Content is required and must be a string'
            });
        }

        if (content.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Content cannot be empty'
            });
        }

        // Check token balance
        if (!hasEnoughTokens(req.session.userId)) {
            return res.status(402).json({
                success: false,
                error: 'Insufficient tokens',
                balance: getTokenBalance(req.session.userId)
            });
        }

        // Deduct tokens
        const deductionResult = deductTokens(req.session.userId);
        if (!deductionResult.success) {
            return res.status(402).json({
                success: false,
                error: deductionResult.message,
                balance: deductionResult.balance
            });
        }

        // Get 3 AI suggestion variations with different temperatures
        const variations = [];
        const temperatures = [0.6, 0.75, 0.9]; // Different temps for variety

        for (let i = 0; i < 3; i++) {
            const improvedContent = await improveCVContent(content, section, { temperature: temperatures[i] });
            variations.push(improvedContent);
        }

        res.json({
            success: true,
            original: content,
            suggestions: variations, // Changed from 'suggestion' to 'suggestions' array
            tokensUsed: deductionResult.deducted,
            remainingTokens: deductionResult.balance
        });
    } catch (error) {
        console.error('AI suggestion error:', error);

        // Refund tokens on error
        addTokens(req.session.userId, 20);

        res.status(500).json({
            success: false,
            error: error.message || 'Failed to generate AI suggestion'
        });
    }
});

// Initialize payment
app.post('/api/payment/initialize', async (req, res) => {
    try {
        const { email, packageIndex } = req.body;

        if (!email || typeof email !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Valid email is required'
            });
        }

        const pricing = getTokenPricing();
        const selectedPackage = pricing.packages[packageIndex];

        if (!selectedPackage) {
            return res.status(400).json({
                success: false,
                error: 'Invalid package selected'
            });
        }

        // Mock payment mode for development/testing
        if (process.env.MOCK_PAYMENTS === 'true') {
            console.log('🧪 Mock payment mode - simulating successful payment');

            // Immediately add tokens (simulate successful payment)
            const tokens = selectedPackage.tokens + (selectedPackage.bonus || 0);
            const newBalance = addTokens(req.session.userId, tokens);

            return res.json({
                success: true,
                mock: true,
                message: 'Mock payment successful - tokens added immediately',
                tokensAdded: tokens,
                newBalance
            });
        }

        const result = await initializePayment(
            email,
            selectedPackage.price,
            {
                userId: req.session.userId,
                tokenPackage: selectedPackage.name,
                tokens: selectedPackage.tokens + (selectedPackage.bonus || 0),
                callbackUrl: req.body.callbackUrl || `${req.protocol}://${req.get('host')}`
            }
        );

        if (!result.success) {
            return res.status(500).json(result);
        }

        res.json(result);
    } catch (error) {
        console.error('Payment initialization error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to initialize payment'
        });
    }
});

// Verify payment
app.post('/api/payment/verify', async (req, res) => {
    try {
        const { reference } = req.body;

        if (!reference) {
            return res.status(400).json({
                success: false,
                error: 'Payment reference is required'
            });
        }

        const result = await verifyPayment(reference);

        if (!result.success) {
            return res.status(400).json(result);
        }

        // Calculate and add tokens
        const pricing = getTokenPricing();
        const tokens = calculateTokensForAmount(result.data.amount, pricing.packages);
        const newBalance = addTokens(req.session.userId, tokens);

        res.json({
            success: true,
            payment: result.data,
            tokensAdded: tokens,
            newBalance
        });
    } catch (error) {
        console.error('Payment verification error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to verify payment'
        });
    }
});

// ==================== ATS Scoring Endpoints ====================

// Calculate ATS score
app.post('/api/ats/score', (req, res) => {
    try {
        const { cvData } = req.body;
        if (!cvData) {
            return res.status(400).json({ success: false, error: 'CV data is required' });
        }
        const result = calculateATSScore(cvData);
        res.json({ success: true, ...result });
    } catch (error) {
        console.error('ATS score error:', error);
        res.status(500).json({ success: false, error: 'Failed to calculate ATS score' });
    }
});

// Get detailed ATS analysis
app.post('/api/ats/analyze', (req, res) => {
    try {
        const { cvData } = req.body;
        if (!cvData) {
            return res.status(400).json({ success: false, error: 'CV data is required' });
        }
        const analysis = analyzeSections(cvData);
        const weakSections = identifyWeakSections(analysis);
        res.json({ success: true, ...analysis, weakSections });
    } catch (error) {
        console.error('ATS analysis error:', error);
        res.status(500).json({ success: false, error: 'Failed to analyze CV' });
    }
});

// Get AI recommendations for section
app.post('/api/ats/recommend', async (req, res) => {
    try {
        const { section, content, score } = req.body;
        if (!section || !content) {
            return res.status(400).json({ success: false, error: 'Section and content are required' });
        }
        if (!hasEnoughTokens(req.session.userId)) {
            return res.status(402).json({ success: false, error: 'Insufficient tokens', balance: getTokenBalance(req.session.userId) });
        }
        const deductionResult = deductTokens(req.session.userId);
        if (!deductionResult.success) {
            return res.status(402).json({ success: false, error: deductionResult.message, balance: deductionResult.balance });
        }
        const atsPrompt = `Improve this ${section} section (score: ${score}/100) for ATS optimization. Use action verbs, quantifiable achievements, and relevant keywords.\n\n${content}`;
        const improvedContent = await improveCVContent(atsPrompt, 'general');
        res.json({
            success: true,
            improvedContent,
            tokensUsed: deductionResult.deducted,
            remainingTokens: deductionResult.balance
        });
    } catch (error) {
        console.error('ATS recommendation error:', error);
        addTokens(req.session.userId, 20);
        res.status(500).json({ success: false, error: 'Failed to generate recommendations' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 CV Generator API Server`);
    console.log(`📍 Running on: http://localhost:${PORT}`);
    console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL}`);
    console.log(`🔐 Environment: ${process.env.NODE_ENV || 'development'}\n`);
});
