// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db'); // ดึงไฟล์เชื่อมฐานข้อมูลที่เราทำสำเร็จเมื่อกี้มาใช้
require('dotenv').config();

// ======================================================
// 1. API สำหรับสมัครสมาชิก (Register)
// ======================================================
router.post('/register', async (req, res) => {
    const { username, password, fullname, role } = req.body;

    try {
        // ตรวจสอบก่อนว่ามีชื่อผู้ใช้งานนี้ในระบบหรือยัง
        const [existingUser] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (existingUser.length > 0) {
            return res.status(400).json({ message: 'ชื่อผู้ใช้งานนี้ถูกใช้ไปแล้ว' });
        }

        // เข้ารหัสผ่าน (Hash Password) ด้วย bcrypt เพื่อความปลอดภัยสูงสุด
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // บันทึกข้อมูลลงฐานข้อมูลตาราง users
        await db.query(
            'INSERT INTO users (username, password, fullname, role) VALUES (?, ?, ?, ?)',
            [username, hashedPassword, fullname, role || 'user']
        );

        res.status(201).json({ message: 'สมัครสมาชิกสำเร็จเรียบร้อยแล้ว' });
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดที่ระบบหลังบ้าน', error: err.message });
    }
});

// ======================================================
// 2. API สำหรับเข้าสู่ระบบ (Login)
// ======================================================
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        // ค้นหาผู้ใช้จากชื่อ username
        const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (users.length === 0) {
            return res.status(400).json({ message: 'ไม่พบชื่อผู้ใช้งานนี้ในระบบ' });
        }

        const user = users[0];

        // ตรวจสอบรหัสผ่านที่ผู้ใช้พิมพ์เข้ามา เปรียบเทียบกับรหัสที่แฮชไว้ในฐานข้อมูล
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'รหัสผ่านไม่ถูกต้อง' });
        }

        // หากรหัสถูกต้อง ให้สร้าง JWT Token (มีอายุใช้งาน 1 วัน)
        const token = jwt.sign(
            { id: user.user_id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        // ส่งตั๋ว Token และข้อมูลเบื้องต้นกลับไปให้หน้าบ้าน (React) เอาไปใช้งานต่อ
        res.json({
            message: 'เข้าสู่ระบบสำเร็จ',
            token,
            role: user.role,
            fullname: user.fullname
        });

    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดที่ระบบหลังบ้าน', error: err.message });
    }
});

module.exports = router;