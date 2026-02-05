import dotenv from 'dotenv';
import { improveCVContent, validateAIService } from './services/aiService.js';

dotenv.config();

console.log('🧪 AI Service Test Suite\n');
console.log('='.repeat(60));

const tests = {
    passed: 0,
    failed: 0,
    errors: []
};

/**
 * Test 1: API Key Validation
 */
async function testAPIKeyValidation() {
    console.log('\n📋 Test 1: API Key Validation');
    console.log('-'.repeat(60));

    try {
        console.log('Checking GROQ_API_KEY environment variable...');

        if (!process.env.GROQ_API_KEY) {
            throw new Error('OPENAI_API_KEY not found in environment');
        }

        if (process.env.GROQ_API_KEY === 'your_groq_api_key_here') {
            throw new Error('OPENAI_API_KEY is still using placeholder value');
        }

        console.log('✅ API key present');
        console.log('   Length:', process.env.GROQ_API_KEY.length);
        console.log('   Starts with:', process.env.GROQ_API_KEY.substring(0, 7) + '...');

        // Test service validation
        validateAIService();
        console.log('✅ Service validation passed');

        tests.passed++;
        return true;
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        tests.failed++;
        tests.errors.push({ test: 'API Key Validation', error: error.message });
        return false;
    }
}

/**
 * Test 2: Input Validation
 */
async function testInputValidation() {
    console.log('\n📋 Test 2: Input Validation');
    console.log('-'.repeat(60));

    const testCases = [
        { input: '', section: 'general', shouldFail: true, name: 'Empty string' },
        { input: '   ', section: 'general', shouldFail: true, name: 'Whitespace only' },
        { input: 'Valid content', section: 'invalid_section', shouldFail: true, name: 'Invalid section' },
        { input: 'a'.repeat(2001), section: 'general', shouldFail: true, name: 'Content too long' },
        { input: 'Valid CV content', section: 'summary', shouldFail: false, name: 'Valid input' }
    ];

    let passed = 0;
    let failed = 0;

    for (const testCase of testCases) {
        try {
            console.log(`\nTesting: ${testCase.name}`);
            await improveCVContent(testCase.input, testCase.section);

            if (testCase.shouldFail) {
                console.error('❌ Should have failed but passed');
                failed++;
            } else {
                console.log('✅ Passed as expected');
                passed++;
            }
        } catch (error) {
            if (testCase.shouldFail) {
                console.log('✅ Failed as expected:', error.message);
                passed++;
            } else {
                console.error('❌ Should have passed but failed:', error.message);
                failed++;
            }
        }
    }

    console.log(`\nInput Validation: ${passed}/${testCases.length} tests passed`);

    if (failed === 0) {
        tests.passed++;
        return true;
    } else {
        tests.failed++;
        tests.errors.push({ test: 'Input Validation', error: `${failed} sub-tests failed` });
        return false;
    }
}

/**
 * Test 3: AI Generation (requires valid API key and network)
 */
async function testAIGeneration() {
    console.log('\n📋 Test 3: AI Generation');
    console.log('-'.repeat(60));

    const testContent = 'I worked as a software developer and built some applications.';

    try {
        console.log('Sending test request to Groq...');
        console.log('Test content:', testContent);

        const startTime = Date.now();
        const improved = await improveCVContent(testContent, 'experience');
        const duration = Date.now() - startTime;

        console.log('\n✅ AI generation successful!');
        console.log('   Duration:', `${duration}ms`);
        console.log('   Original length:', testContent.length);
        console.log('   Improved length:', improved.length);
        console.log('\n📝 Improved content:');
        console.log('   ' + improved.substring(0, 100) + (improved.length > 100 ? '...' : ''));

        tests.passed++;
        return true;
    } catch (error) {
        console.error('❌ Test failed:', error.message);

        if (error.message.includes('Network error') || error.message.includes('ENOTFOUND')) {
            console.error('\n⚠️  Network Issue Detected:');
            console.error('   Cannot reach Groq servers');
            console.error('   This may be due to:');
            console.error('   - No internet connection');
            console.error('   - Firewall blocking api.groq.com');
            console.error('   - DNS resolution issues');
        } else if (error.message.includes('Configuration error')) {
            console.error('\n⚠️  API Key Issue:');
            console.error('   The API key appears to be invalid');
            console.error('   Please verify your GROQ_API_KEY');
        }

        tests.failed++;
        tests.errors.push({ test: 'AI Generation', error: error.message });
        return false;
    }
}

/**
 * Test 4: Error Handling
 */
async function testErrorHandling() {
    console.log('\n📋 Test 4: Error Handling');
    console.log('-'.repeat(60));

    // Save original API key
    const originalKey = process.env.GROQ_API_KEY;

    try {
        // Test with invalid API key
        console.log('Testing with invalid API key...');
        process.env.GROQ_API_KEY = 'gsk-invalid-key-for-testing';

        try {
            await improveCVContent('Test content', 'general');
            console.error('❌ Should have thrown authentication error');
            tests.failed++;
            return false;
        } catch (error) {
            if (error.message.includes('Configuration error') || error.message.includes('API key')) {
                console.log('✅ Correctly handled invalid API key');
                tests.passed++;
                return true;
            } else {
                console.error('❌ Wrong error type:', error.message);
                tests.failed++;
                tests.errors.push({ test: 'Error Handling', error: 'Wrong error type for invalid key' });
                return false;
            }
        }
    } finally {
        // Restore original API key
        process.env.GROQ_API_KEY = originalKey;
    }
}

/**
 * Run all tests
 */
async function runAllTests() {
    console.log('\n🚀 Starting AI Service Tests...\n');

    await testAPIKeyValidation();
    await testInputValidation();
    await testAIGeneration();
    await testErrorHandling();

    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    console.log(`✅ Passed: ${tests.passed}`);
    console.log(`❌ Failed: ${tests.failed}`);
    console.log(`📈 Success Rate: ${((tests.passed / (tests.passed + tests.failed)) * 100).toFixed(1)}%`);

    if (tests.errors.length > 0) {
        console.log('\n❌ Errors:');
        tests.errors.forEach((err, i) => {
            console.log(`   ${i + 1}. ${err.test}: ${err.error}`);
        });
    }

    console.log('\n' + '='.repeat(60));

    if (tests.failed === 0) {
        console.log('✅ ALL TESTS PASSED!');
        process.exit(0);
    } else {
        console.log('❌ SOME TESTS FAILED');
        process.exit(1);
    }
}

// Run tests
runAllTests().catch(error => {
    console.error('\n💥 Fatal error running tests:', error);
    process.exit(1);
});
