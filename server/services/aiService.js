import Groq from 'groq-sdk';

// Initialize Groq client
let groq = null;

/**
 * Initialize the Groq client with API key
 */
function initializeGroq() {
    if (!process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY is not configured');
    }

    groq = new Groq({
        apiKey: process.env.GROQ_API_KEY,
    });

    console.log('✅ Groq client initialized');
}

/**
 * Validate that the AI service is properly configured
 */
export function validateAIService() {
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'your_groq_api_key_here') {
        throw new Error('GROQ_API_KEY is not set or is using placeholder value');
    }

    try {
        initializeGroq();
    } catch (error) {
        throw new Error(`Failed to initialize Groq: ${error.message}`);
    }
}

/**
 * Validate input content
 */
function validateInput(content, section) {
    const errors = [];

    if (!content || typeof content !== 'string') {
        errors.push('Content must be a non-empty string');
    }

    if (content && content.trim().length === 0) {
        errors.push('Content cannot be empty or whitespace only');
    }

    if (content && content.length > 2000) {
        errors.push('Content exceeds maximum length of 2000 characters');
    }

    const validSections = ['summary', 'experience', 'education', 'project', 'general'];
    if (section && !validSections.includes(section)) {
        errors.push(`Invalid section type. Must be one of: ${validSections.join(', ')}`);
    }

    if (errors.length > 0) {
        throw new Error(`Validation failed: ${errors.join('; ')}`);
    }
}

/**
 * Get section-specific system prompt
 */
function getSystemPrompt(section) {
    const prompts = {
        summary: `You are a professional CV writer specializing in creating impactful professional summaries. 
Your task is to improve the given summary to be:
- Concise (under 150 words)
- Achievement-focused with quantifiable results where possible
- Written with strong action verbs
- Tailored to highlight unique value proposition
- Professional and compelling

Return ONLY the improved summary text, no additional commentary.`,

        experience: `You are a professional CV writer specializing in work experience descriptions.
Your task is to improve the given work experience to:
- Use strong action verbs (led, developed, implemented, achieved, etc.)
- Quantify achievements with numbers, percentages, or metrics
- Focus on results and impact, not just responsibilities
- Be concise and impactful
- Highlight contributions and value delivered

Return ONLY the improved description text, no additional commentary.`,

        education: `You are a professional CV writer specializing in education sections.
Your task is to improve the given education description to:
- Highlight relevant coursework and academic achievements
- Include honors, awards, or notable projects if mentioned
- Emphasize skills and knowledge gained
- Be concise and relevant to career goals
- Professional tone

Return ONLY the improved description text, no additional commentary.`,

        project: `You are a professional CV writer specializing in project descriptions.
Your task is to improve the given project description to:
- Clearly state the project goal and your role
- Highlight technologies, tools, and methodologies used
- Emphasize the impact and results achieved
- Use technical but accessible language
- Be concise and focused

Return ONLY the improved description text, no additional commentary.`,

        general: `You are a professional CV writer.
Your task is to improve the given CV content to be:
- More professional and polished
- Impactful and achievement-focused
- Written with strong action verbs
- Concise and clear
- Compelling to recruiters

Return ONLY the improved content text, no additional commentary.`
    };

    return prompts[section] || prompts.general;
}

/**
 * Improve CV content using Groq AI (Llama 3.3 70B)
 * @param {string} content - The content to improve
 * @param {string} section - The CV section type (summary, experience, education, project, general)
 * @returns {Promise<string>} - Improved content
 */
export async function improveCVContent(content, section = 'general', options = {}) {
    const startTime = Date.now();

    // Check for Mock Mode
    if (process.env.MOCK_AI === 'true') {
        console.log('🧪 Mock AI Mode: Simulating response');
        await new Promise(resolve => setTimeout(resolve, 1500));
        return `[MOCK AI] Improved version of your ${section}:

${content}

✓ Enhanced with action verbs
✓ Improved professional tone
✓ Better structure and flow

(Mock mode enabled - using simulated response)`;
    }

    try {
        console.log('🤖 AI Service called:', {
            section,
            contentLength: content?.length,
            timestamp: new Date().toISOString()
        });

        // Validate input
        validateInput(content, section);
        console.log('✅ Input validation passed');

        // Ensure Groq is initialized
        if (!groq) {
            initializeGroq();
        }

        // Get section-specific prompt
        const systemPrompt = getSystemPrompt(section);

        console.log('🔵 Sending request to Groq API...');
        console.log('   Model: llama-3.3-70b-versatile');

        // Make API call with error handling
        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: systemPrompt
                },
                {
                    role: 'user',
                    content: `Please improve this ${section} content:\n\n${content}`
                }
            ],
            temperature: options?.temperature || 0.7,
            max_tokens: 500,
        });

        console.log('✅ Received response from Groq');

        // Extract and validate response
        const improvedContent = completion.choices[0]?.message?.content?.trim();

        if (!improvedContent) {
            throw new Error('No content received from Groq');
        }

        const duration = Date.now() - startTime;
        console.log('✅ AI improvement successful:', {
            originalLength: content.length,
            improvedLength: improvedContent.length,
            duration: `${duration}ms`,
            tokensUsed: completion.usage?.total_tokens || 'unknown'
        });

        return improvedContent;

    } catch (error) {
        const duration = Date.now() - startTime;

        console.error('❌ AI Service Error:');
        console.error('   Duration:', `${duration}ms`);
        console.error('   Error type:', error.constructor.name);
        console.error('   Error message:', error.message);

        // Detailed error logging for different error types
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            console.error('   ⚠️  Network Error: Cannot reach Groq servers');
            console.error('   Possible causes: DNS issues, firewall blocking, no internet');
            throw new Error('Network error: Unable to reach AI service. Please check your internet connection.');
        }

        if (error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
            console.error('   ⚠️  Timeout Error: Request took too long');
            throw new Error('Request timeout: AI service took too long to respond. Please try again.');
        }

        if (error.status === 401 || error.message?.includes('API key') || error.message?.includes('authentication')) {
            console.error('   ⚠️  Authentication Error: Invalid API key');
            throw new Error('Configuration error: Invalid AI service credentials.');
        }

        if (error.status === 429) {
            console.error('   ⚠️  Rate Limit Error: Too many requests');
            throw new Error('Rate limit exceeded: Please wait a moment before trying again.');
        }

        if (error.status === 400) {
            console.error('   ⚠️  Bad Request:', error.message);
            throw new Error('Invalid request: Please check your input and try again.');
        }

        // Log full error for debugging
        console.error('   Full error:', JSON.stringify({
            name: error.name,
            message: error.message,
            code: error.code,
            status: error.status,
            type: error.type
        }, null, 2));

        // Generic error
        throw new Error(`AI service error: ${error.message}`);
    }
}
