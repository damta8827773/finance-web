const { OAuth2Client } = require('google-auth-library');
require('dotenv').config();

// Mengambil Client ID dari .env
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

module.exports = googleClient;