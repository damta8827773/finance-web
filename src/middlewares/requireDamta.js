const { verifyFirebaseToken } = require('../lib/verifyFirebase');

const requireDamta = async (req, res, next) => {
    try {
        const token = req.cookies.crepes_auth;
        if (!token) return res.status(401).json({ error: "Sesi kosong. Silakan login." });

        const decoded = await verifyFirebaseToken(token);
        if (decoded.email !== process.env.ALLOWED_EMAIL) {
            return res.status(403).json({ error: "Akses Ditolak. Anda bukan Owner!" });
        }
        req.user = { email: decoded.email, name: decoded.name || decoded.email, picture: decoded.picture || '' };
        next();
    } catch {
        res.clearCookie('crepes_auth');
        return res.status(401).json({ error: "Sesi tidak sah atau kadaluarsa." });
    }
};

module.exports = requireDamta;
