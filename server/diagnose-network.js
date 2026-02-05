import https from 'https';
import dns from 'dns';
import os from 'os';

console.log('🔍 Starting Network Diagnostic Tool...\n');

const endpoints = [
    'google.com',
    'generativelanguage.googleapis.com',
    'api.paystack.co'
];

async function checkDNS(hostname) {
    return new Promise((resolve) => {
        console.log(`1️⃣  Checking DNS for ${hostname}...`);
        dns.lookup(hostname, (err, address, family) => {
            if (err) {
                console.log(`   ❌ DNS Lookup Failed: ${err.message}`);
                resolve(false);
            } else {
                console.log(`   ✅ DNS Resolved: ${address} (IPv${family})`);
                resolve(true);
            }
        });
    });
}

function checkConnectivity(hostname, path = '/') {
    return new Promise((resolve) => {
        console.log(`2️⃣  Checking HTTPS connection to https://${hostname}${path}...`);
        const options = {
            hostname: hostname,
            port: 443,
            path: path,
            method: 'GET',
            timeout: 5000 // 5s timeout
        };

        const req = https.request(options, (res) => {
            console.log(`   ✅ Connection Successful! Status Code: ${res.statusCode}`);
            res.on('data', () => { }); // Consume data
            resolve(true);
        });

        req.on('timeout', () => {
            console.log('   ❌ Connection Timed Out (5000ms)');
            req.destroy();
            resolve(false);
        });

        req.on('error', (e) => {
            console.log(`   ❌ Connection Error: ${e.message}`);
            resolve(false);
        });

        req.end();
    });
}

async function runDiagnostics() {
    console.log(`💻 System Info: ${os.type()} ${os.release()} (${os.arch()})`);
    console.log('---------------------------------------------------\n');

    for (const endpoint of endpoints) {
        console.log(`Target: ${endpoint}`);
        const dnsOk = await checkDNS(endpoint);
        if (dnsOk) {
            await checkConnectivity(endpoint);
        }
        console.log('---------------------------------------------------\n');
    }

    console.log('📋 DIAGNOSIS SUMMARY:');
    console.log('If DNS passed but Connection Timed Out/Failed: Firewall or ISP is blocking HTTPS.');
    console.log('If DNS failed: DNS configuration issue.');
    console.log('If Google.com works but API fails: Specific API blocking by Network/ISP.');
}

runDiagnostics();
