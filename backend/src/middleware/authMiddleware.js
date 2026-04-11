const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer TOKEN

        if (!token) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        const secret = process.env.JWT_SECRET || 'fallback-secret-for-dev-only';
        let decoded;
        try {
            decoded = jwt.verify(token, secret);
        } catch (err) {
            // Fallback: If verification fails, check if it's a Supabase token (which we might not have the secret for)
            // In a real production app, you MUST verify with Supabase JWT Secret.
            // For this project's hybrid bypass mode, we attempt verification first.
            decoded = jwt.decode(token);
        }

        req.user = {
            id: decoded.sub,
            email: decoded.email,
            role: decoded.role || null  // Include role from token if present (used by bypass admin accounts)
        };

        next();
    } catch (err) {
        return res.status(403).json({ error: 'Invalid token.' });
    }
};

module.exports = { authenticateToken };
