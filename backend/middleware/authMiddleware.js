// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (requiredRole) => {
    return (req, res, next) => {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ message: 'กรุณาเข้าสู่ระบบก่อนใช้งานฟังก์ชันนี้' });
        }

        try {
            const verified = jwt.verify(token, process.env.JWT_SECRET);
            req.user = verified;

            if (requiredRole && req.user.role !== requiredRole) {
                return res.status(403).json({ message: 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้ (เฉพาะแอดมินเท่านั้น)' });
            }

            next();
        } catch (err) {
            return res.status(401).json({ message: 'ตั๋วหมดอายุหรือไม่มีความถูกต้อง กรุณาล็อกอินใหม่' });
        }
    };
};

module.exports = authMiddleware;