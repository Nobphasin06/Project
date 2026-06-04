// backend/db.js
const mysql = require('mysql2/promise');
require('dotenv').config(); // โหลดค่าจากไฟล์ .env มาใช้งาน

// สร้าง Connection Pool เพื่อจำกัดและจัดการคิวการเชื่อมต่อฐานข้อมูลให้มีประสิทธิภาพ
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10, // อนุญาตให้เชื่อมต่อพร้อมกันสูงสุด 10 Connection
    queueLimit: 0
});

// ฟังก์ชันทดสอบการเชื่อมต่อเบื้องต้นตอนเปิดเซิร์ฟเวอร์
pool.getConnection()
    .then(connection => {
        console.log('🚀 database: Connected to MySQL successfully!');
        connection.release(); // คืนตั๋วการเชื่อมต่อกลับเข้า Pool
    })
    .catch(err => {
        console.error('❌ database: Connection failed!', err.message);
    });

module.exports = pool;