const jwt = require('jsonwebtoken');
const https = require('https');

let cachedKeys = null;
let cacheTime = 0;

function fetchKeys() {
    return new Promise((resolve, reject) => {
        https.get('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com', res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
        }).on('error', reject);
    });
}

async function getKeys() {
    if (cachedKeys && Date.now() - cacheTime < 3_600_000) return cachedKeys;
    cachedKeys = await fetchKeys();
    cacheTime = Date.now();
    return cachedKeys;
}

async function verifyFirebaseToken(token) {
    const keys = await getKeys();
    const header = jwt.decode(token, { complete: true })?.header;
    if (!header) throw new Error('Invalid token');
    const publicKey = keys[header.kid];
    if (!publicKey) throw new Error('Key not found');
    return jwt.verify(token, publicKey, {
        algorithms: ['RS256'],
        audience: 'projectdamta',
        issuer: 'https://securetoken.google.com/projectdamta'
    });
}

module.exports = { verifyFirebaseToken };
