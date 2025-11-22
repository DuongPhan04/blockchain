// Script để sync dữ liệu Student từ User collection
// Chạy: node scripts/sync-students.js

const mongoose = require('mongoose');
require('dotenv').config({ path: './.env' });

const User = require('../models/User');
const Student = require('../models/Student');

async function syncStudents() {
  try {
    // Kết nối MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/grade_system');
    console.log('✅ MongoDB connected');

    // Lấy tất cả sinh viên từ User collection
    const students = await User.find({ role: 'student' });
    console.log(`📚 Tìm thấy ${students.length} sinh viên trong User collection`);

    let created = 0;
    let skipped = 0;

    // Tạo Student document cho mỗi sinh viên
    for (const user of students) {
      const existingStudent = await Student.findOne({ studentId: user.studentId });

      if (existingStudent) {
        console.log(`⏭️  ${user.studentId} - đã tồn tại, bỏ qua`);
        skipped++;
      } else {
        const student = new Student({
          studentId: user.studentId,
          name: user.fullName,
          className: 'N/A'
        });

        await student.save();
        console.log(`✅ ${user.studentId} - ${user.fullName} - tạo thành công`);
        created++;
      }
    }

    console.log(`\n📊 Kết quả:`);
    console.log(`   - Tạo mới: ${created}`);
    console.log(`   - Bỏ qua: ${skipped}`);
    console.log(`   - Tổng: ${students.length}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi:', error);
    process.exit(1);
  }
}

syncStudents();
