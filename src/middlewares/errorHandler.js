const errorHandler = (err, req, res, next) => {
    console.error("[SERVER ERROR LOG]:", err.message);

    const statusCode = err.statusCode || 500;
    const message = err.message || "Terjadi kesalahan internal pada server.";

    res.status(statusCode).json({
        success: false,
        error: message,
        // Tampilkan detail error hanya jika sedang di komputer lokal (development)
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined 
    });
};

module.exports = errorHandler;