const { verifyFirebaseToken } = require('../lib/verifyFirebase');

exports.loginGoogle = async (req, res) => {
    try {
        const { token } = req.body;
        const decoded = await verifyFirebaseToken(token);

        const allowedEmails = [process.env.ALLOWED_EMAIL, process.env.EMPLOYEE_EMAIL].filter(Boolean);
        if (!allowedEmails.includes(decoded.email)) {
            return res.status(403).json({ error: "Email tidak terdaftar." });
        }

        res.cookie('crepes_auth', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 1000
        });

        const role = decoded.email === process.env.ALLOWED_EMAIL ? 'owner' : 'employee';
        res.json({ message: "Login Sukses!", role });
    } catch {
        res.status(401).json({ error: "Login Gagal." });
    }
};

exports.logout = (req, res) => {
    res.clearCookie('crepes_auth');
    res.json({ message: "Berhasil Logout." });
};

exports.cekAuth = (req, res) => {
    const role = req.user.email === process.env.ALLOWED_EMAIL ? 'owner' : 'employee';
    res.json({ loggedIn: true, user: req.user.name, email: req.user.email, picture: req.user.picture, role });
};
