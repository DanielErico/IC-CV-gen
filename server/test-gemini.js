import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

console.log('🧪 Testing Gemini API Connection...\n');

console.log('1. Checking API Key:');
console.log('   API Key present:', !!process.env.GEMINI_API_KEY);
console.log('   API Key length:', process.env.GEMINI_API_KEY?.length);
console.log('   API Key starts with:', process.env.GEMINI_API_KEY?.substring(0, 10) + '...\n');

try {
    console.log('2. Initializing Gemini client...');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('   ✅ Client initialized\n');

    /*
    console.log('3. Getting model...');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    console.log('   ✅ Model obtained\n');

    console.log('4. Sending test request...');
    const result = await model.generateContent('Say "Hello, this is a test!"');
    */

    // List models to see what's available
    // Note: older SDKs might not support this directly via client, usually verified via simple request
    // Since we're struggling with model names, let's try a fallback

    console.log('3. Trying "gemini-pro" again with explicit error logging...');
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    try {
        const result = await model.generateContent('Test');
        console.log('   ✅ gemini-pro WORKED!');
    } catch (e) {
        console.error('   ❌ gemini-pro failed:', e.message);
    }

    console.log('\n4. Trying "gemini-1.5-flash" again...');
    const model2 = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    try {
        const result = await model2.generateContent('Test');
        console.log('   ✅ gemini-1.5-flash WORKED!');
    } catch (e) {
        console.error('   ❌ gemini-1.5-flash failed:', e.message);
    }

} catch (error) {
    console.error('\n❌ ERROR Testing Gemini API:');
    console.error('   Error name:', error.name);
    console.error('   Error message:', error.message);
    console.error('   Error code:', error.code);
    console.error('   Error status:', error.status);
    console.error('   Full error:', JSON.stringify(error, null, 2));

    if (error.message?.includes('API_KEY_INVALID')) {
        console.error('\n💡 The API key appears to be invalid. Please check:');
        console.error('   1. The key is correct');
        console.error('   2. The key has no extra spaces');
        console.error('   3. The key is enabled in Google AI Studio');
    } else if (error.message?.includes('timeout') || error.code === 'ETIMEDOUT') {
        console.error('\n💡 Network timeout - similar to Paystack issue');
        console.error('   Your firewall/network may be blocking Google AI API');
    }

    process.exit(1);
}
