// Direct HTTP test of Gemini API key
import https from 'https';

const API_KEY = 'AIzaSyDxBtJGt6htHsYAKW_zjMJIVNekiXdFGSQ';
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`;

const data = JSON.stringify({
    contents: [{
        parts: [{
            text: "Say hello"
        }]
    }]
});

const options = {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

console.log('🧪 Testing Gemini API key directly via HTTPS...\n');
console.log('URL:', url.replace(API_KEY, 'AIza...'));
console.log('');

const req = https.request(url, options, (res) => {
    console.log('✅ Response received!');
    console.log('Status Code:', res.statusCode);
    console.log('Status Message:', res.statusMessage);
    console.log('');

    let responseData = '';

    res.on('data', (chunk) => {
        responseData += chunk;
    });

    res.on('end', () => {
        try {
            const parsed = JSON.parse(responseData);

            if (res.statusCode === 200) {
                console.log('✅ SUCCESS! API key is valid and working!');
                console.log('Response:', JSON.stringify(parsed, null, 2));
            } else {
                console.log('❌ API Error:');
                console.log(JSON.stringify(parsed, null, 2));

                if (parsed.error?.message?.includes('expired')) {
                    console.log('\n💡 The API key has expired. Please create a new one at:');
                    console.log('   https://aistudio.google.com/app/apikey');
                } else if (parsed.error?.message?.includes('API_KEY_INVALID')) {
                    console.log('\n💡 The API key is invalid. Please check:');
                    console.log('   1. Key is from Google AI Studio (not Google Cloud)');
                    console.log('   2. Key has no extra spaces or characters');
                }
            }
        } catch (e) {
            console.log('Raw response:', responseData);
        }
    });
});

req.on('error', (error) => {
    console.error('❌ Network Error:');
    console.error('   Code:', error.code);
    console.error('   Message:', error.message);

    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNREFUSED') {
        console.error('\n💡 Network timeout - your firewall/network is blocking Google AI API');
        console.error('   This is the same issue as with Paystack.');
    }
});

req.write(data);
req.end();
