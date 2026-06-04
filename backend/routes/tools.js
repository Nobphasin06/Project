// backend/routes/tools.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware'); // ดึงยามเฝ้าประตูมาใช้งาน

// ======================================================
// 1. API: ดึงรายการเครื่องมือทั้งหมด (ทุกคนเข้าดูได้ ไม่ต้องใส่ Token ก็ได้)
// ======================================================
router.get('/', async (req, res) => {
    try {
        // สั่งดึงเครื่องมือทั้งหมดเรียงจากใหม่ไปเก่า
        const [tools] = await db.query('SELECT * FROM equipments ORDER BY equipment_id DESC');
        res.json(tools);
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลเครื่องมือ', error: err.message });
    }
});

// ======================================================
// 2. API: ดึงข้อมูลเครื่องมือแบบเจาะจงรายชิ้น (ด้วย ID)
// ======================================================
router.get('/:id', async (req, res) => {
    const toolId = req.params.id;
    try {
        const [tools] = await db.query('SELECT * FROM equipments WHERE equipment_id = ?', [toolId]);
        if (tools.length === 0) {
            return res.status(404).json({ message: 'ไม่พบเครื่องมือชิ้นนี้ในระบบ' });
        }
        res.json(tools[0]);
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
    }
});

// ======================================================
// 3. API: เพิ่มเครื่องมือใหม่ในระบบ (🔒 เฉพาะ Admin เท่านั้น)
// ======================================================
router.post('/', authMiddleware('admin'), async (req, res) => {
    const { name, description } = req.body;

    // ตรวจสอบข้อมูลเบื้องต้น
    if (!name) {
        return res.status(400).json({ message: 'กรุณากรอกชื่อเครื่องมือช่างด้วยครับ' });
    }

    try {
        // บันทึกเครื่องมือใหม่ลงตาราง equipments (ค่าเริ่มต้น status จะเป็น 'available' อัตโนมัติ)
        await db.query(
            'INSERT INTO equipments (name, description, status) VALUES (?, ?, "available")',
            [name, description || '']
        );
        res.status(201).json({ message: 'เพิ่มเครื่องมือชิ้นใหม่เข้าสู่ระบบสำเร็จแล้ว' });
    } catch (err) {
        res.status(500).json({ message: 'ไม่สามารถเพิ่มเครื่องมือได้', error: err.message });
    }
});

module.exports = router;