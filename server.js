require('dotenv').config();

process.on('uncaughtException', (err) => {
    console.error('[CRASH] uncaughtException:', err.message);
    console.error(err.stack);
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    console.error('[CRASH] unhandledRejection:', reason);
    process.exit(1);
});
const express = require('express');
const path = require('path');
const app = require('./src/app');

const publicPath = path.join(__dirname, 'public');

app.use(express.static(publicPath));

// Fallback: semua route non-API arahkan ke index.html
app.get('/*path', (req, res) => {
    const indexFile = path.join(publicPath, 'index.html');
    res.sendFile(indexFile, (err) => {
        if (err) res.status(404).send('Frontend belum di-upload. Upload isi folder <code>out/</code> ke folder <code>public/</code> di server.');
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`[BACKEND] Server Crepes berjalan di port ${PORT}`);
});