// Test script to verify Paystack API connectivity
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

console.log('Testing Paystack API connection...');
console.log('API Key (first 10 chars):', PAYSTACK_SECRET_KEY?.substring(0, 10));

async function testPaystackConnection() {
    try {
        // Test with a simple API call to verify credentials
        const response = await axios.get(
            `${PAYSTACK_BASE_URL}/transaction`,
            {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('✅ Paystack API connection successful!');
        console.log('Response status:', response.status);
        return true;
    } catch (error) {
        console.error('❌ Paystack API connection failed:');
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('Response status:', error.response?.status);
        console.error('Response data:', error.response?.data);
        return false;
    }
}

testPaystackConnection();
