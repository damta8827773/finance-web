const cloudinary = require('cloudinary').v2;
const multer = require('multer');
require('dotenv').config();

// Trik Ampuh: Ambil library-nya utuh, lalu biarkan Node.js memilih 
// otomatis mana yang tersedia (baik versi lama maupun baru)
const multerCloudinary = require('multer-storage-cloudinary');
const CloudinaryStorage = multerCloudinary.CloudinaryStorage || multerCloudinary;

// 1. Menyambungkan ke akun Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Mengatur folder tujuan di Cloudinary
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'crepes_finance_receipts',
        allowed_formats: ['jpg', 'jpeg', 'png']
    }
});

// 3. Membungkusnya menjadi 'uploadCloud'
const uploadCloud = multer({ storage: storage });

module.exports = { cloudinary, uploadCloud };