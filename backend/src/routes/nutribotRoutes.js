const express = require('express');
const router = express.Router();
const nutribotController = require('../controllers/nutribotController');
const jwt = require('jsonwebtoken');

// Optional Auth Middleware
const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (token) {
            const secret = process.env.JWT_SECRET || 'fallback-secret-for-dev-only';
            let decoded;
            try {
                decoded = jwt.verify(token, secret);
            } catch (err) {
                decoded = jwt.decode(token);
            }
            if (decoded) {
                req.user = {
                    id: decoded.sub,
                    email: decoded.email,
                    role: decoded.role || null
                };
            }
        }
    } catch (err) {
        console.error("Optional Auth Error:", err);
    }
    next();
};

router.post('/chat', optionalAuth, nutribotController.chat);

module.exports = router;
