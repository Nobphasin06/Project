// backend/routes/borrow.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');

// ======================================================
// 1. API: ยูสเซอร์ส่งคำขอยืมเครื่องมือ (🔒 เฉพาะ user ทั่วไป)
// ======================================================
router.post('/', authMiddleware('user'), async (req, res) => {
    const { equipment_id, return_deadline } = req.body;
    const user_id = req.user.id; // ดึง ID ผู้ยืมมาจาก JWT Token ที่แกะแล้ว

    if (!equipment_id || !return_deadline) {
        return res.status(400).json({ message: 'กรุณาระบุเครื่องมือและวันที่กำหนดส่งคืนด้วยครับ' });
    }

    try {
        // เช็คก่อนว่าเครื่องมือชิ้นนี้ว่างให้ยืมไหม
        const [tool] = await db.query('SELECT status FROM equipments WHERE equipment_id = ?', [equipment_id]);
        if (tool.length === 0) {
            return res.status(404).json({ message: 'ไม่พบเครื่องมือชิ้นนี้ในระบบ' });
        }
        if (tool[0].status !== 'available') {
            return res.status(400).json({ message: 'เครื่องมือนี้ไม่พร้อมใช้งาน (กำลังถูกยืมหรือส่งซ่อม)' });
        }

        // 1. สร้างรายการยืมในตาราง transactions (สถานะเริ่มต้นเป็น 'pending' เสมอ)
        await db.query(
            'INSERT INTO transactions (user_id, equipment_id, return_deadline, status) VALUES (?, ?, ?, "pending")',
            [user_id, equipment_id, return_deadline]
        );

        // 2. ปรับสถานะเครื่องมือในตาราง equipments เป็น 'borrowed' ชั่วคราวเพื่อไม่ให้คนอื่นมากดซ้ำ
        await db.query('UPDATE equipments SET status = "borrowed" WHERE equipment_id = ?', [equipment_id]);

        res.status(201).json({ message: 'ส่งคำขอยืมสำเร็จแล้ว กรุณารอแอดมินอนุมัติ' });

    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการยืม', error: err.message });
    }
});

// ======================================================
// 2. API: แอดมินดูรายการคำขอที่รออนุมัติทั้งหมด (🔒 เฉพาะ Admin)
// ======================================================
router.get('/admin/pending', authMiddleware('admin'), async (req, res) => {
    try {
        const queryText = `
            SELECT t.*, u.fullname, e.name as tool_name 
            FROM transactions t
            JOIN users u ON t.user_id = u.user_id
            JOIN equipments e ON t.equipment_id = e.equipment_id
            WHERE t.status = 'pending'
            ORDER BY t.transaction_id DESC
        `;
        const [requests] = await db.query(queryText);
        res.json(requests);
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
    }
});

// ======================================================
// 3. API: แอดมินกดอนุมัติหรือปฏิเสธคำขอ (🔒 เฉพาะ Admin)
// ======================================================
router.put('/admin/approve/:id', authMiddleware('admin'), async (req, res) => {
    const transaction_id = req.params.id;
    const { status, admin_comment } = req.body; // รับค่า 'approved' หรือ 'rejected' และเหตุผล

    if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'สถานะไม่ถูกต้อง' });
    }

    try {
        // อัปเดตสถานะในรายการยืม
        await db.query(
            'UPDATE transactions SET status = ?, admin_comment = ? WHERE transaction_id = ?',
            [status, admin_comment || null, transaction_id]
        );

        // ถ้าแอดมิน "ไม่อนุมัติ (rejected)" ให้ดีดสถานะเครื่องมือกลับเป็น 'available' เพื่อให้คนอื่นยืมต่อได้
        if (status === 'rejected') {
            const [trans] = await db.query('SELECT equipment_id FROM transactions WHERE transaction_id = ?', [transaction_id]);
            await db.query('UPDATE equipments SET status = "available" WHERE equipment_id = ?', [trans[0].equipment_id]);
        }

        res.json({ message: `จัดการคำขอยืมเรียบร้อยแล้ว สถานะ: ${status}` });

    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการอนุมัติ', error: err.message });
    }
});

module.exports = router;