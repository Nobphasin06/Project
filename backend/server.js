// backend/server.js
const express = require('express');
const cors = require('cors');
const db = require('./db'); // ดึงไฟล์เชื่อมฐานข้อมูลมาให้ทำงาน
require('dotenv').config();

const app = express();

// Middleware ⚙️
app.use(cors()); // อนุญาตให้หน้าบ้าน (React) ยิง Request ข้ามโดเมนมาหาหลังบ้านได้
app.use(express.json()); // สั่งให้เซิร์ฟเวอร์อ่านข้อมูลรูปแบบ JSON ได้

// เทสหน้าแรกสั้นๆ ว่าหลังบ้านทำงานไหม
app.get('/', (req, res) => {
    res.send('⚙️ Equipment Borrowing System API is running...');
});

// 🌟 เพิ่มบรรทัดนี้: ลงทะเบียนเส้นทางระบบจัดการเครื่องมือ
app.use('/api/tools', require('./routes/tools'));

// 🌟 เพิ่มบรรทัดนี้: ลงทะเบียนเส้นทางระบบยืนยันตัวตน (ถ้าคุณทำไฟล์นี้เสร็จแล้ว)
app.use('/api/auth', require('./routes/auth'));

// 🌟 เพิ่มบรรทัดนี้: ลงทะเบียนเส้นทางระบบ ยืม-คืน เครื่องมือ
app.use('/api/borrow', require('./routes/borrow'));

// ตั้งค่า Port และสั่งให้เซิร์ฟเวอร์เริ่มทำงาน
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`📡 Server is running on port: ${PORT}`);
});