import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

/**
 * Initialize a payment transaction
 * @param {string} email - User's email
 * @param {number} amount - Amount in kobo (NGN smallest unit)
 * @param {Object} metadata - Transaction metadata
 * @returns {Promise<Object>} - Payment initialization response
 */
export async function initializePayment(email, amount, metadata = {}) {
    try {
        console.log('🔵 Initializing payment:', { email, amount, metadata });

        const paymentData = {
            email,
            amount: amount * 100, // Convert to kobo
            currency: 'NGN',
            metadata: {
                ...metadata,
                custom_fields: [
                    {
                        display_name: 'Token Package',
                        variable_name: 'token_package',
                        value: metadata.tokenPackage || 'Custom'
                    }
                ]
            },
            callback_url: metadata.callbackUrl
        };

        console.log('🔵 Paystack request data:', JSON.stringify(paymentData, null, 2));

        const response = await axios.post(
            `${PAYSTACK_BASE_URL}/transaction/initialize`,
            paymentData,
            {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('✅ Paystack response:', response.data);

        return {
            success: true,
            data: response.data.data
        };
    } catch (error) {
        console.error('❌ Payment initialization error:');
        console.error('  Status:', error.response?.status);
        console.error('  Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('  Message:', error.message);

        return {
            success: false,
            error: error.response?.data?.message || error.message || 'Failed to initialize payment'
        };
    }
}

/**
 * Verify a payment transaction
 * @param {string} reference - Payment reference
 * @returns {Promise<Object>} - Verification response
 */
export async function verifyPayment(reference) {
    try {
        const response = await axios.get(
            `${PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
            {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`
                }
            }
        );

        const data = response.data.data;

        return {
            success: data.status === 'success',
            data: {
                amount: data.amount / 100, // Convert from kobo to naira
                reference: data.reference,
                status: data.status,
                paidAt: data.paid_at,
                metadata: data.metadata
            }
        };
    } catch (error) {
        console.error('Payment verification error:', error.response?.data || error.message);
        return {
            success: false,
            error: error.response?.data?.message || 'Failed to verify payment'
        };
    }
}

/**
 * Validate payment service configuration
 */
export function validatePaymentService() {
    if (!PAYSTACK_SECRET_KEY) {
        throw new Error('PAYSTACK_SECRET_KEY is not configured');
    }
    return true;
}

/**
 * Calculate tokens for amount paid
 * @param {number} amount - Amount in NGN
 * @param {Array} packages - Available token packages
 * @returns {number} - Number of tokens to award
 */
export function calculateTokensForAmount(amount, packages) {
    const matchedPackage = packages.find(pkg => pkg.price === amount);

    if (matchedPackage) {
        return matchedPackage.tokens + (matchedPackage.bonus || 0);
    }

    // Default: 1 token per 5 NGN if no package matches
    return Math.floor(amount / 5);
}
