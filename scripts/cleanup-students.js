// Script để xóa collection Students cũ và tạo lại
// Chạy: node scripts/cleanup-students.js

const mongoose = require('mongoose');
require('dotenv').config({ path: './.env' });

async function cleanup() {
  try {
    // Kết nối MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/grade_system');
    console.log('✅ MongoDB connected');

    // Xóa collection Students cũ (nếu tồn tại)
    await mongoose.connection.collection('students').drop().catch(() => {
      console.log('⚠️ Collection students không tồn tại hoặc đã xóa');
    });

    console.log('✅ Đã xóa collection students cũ');
    console.log('📝 Schema mới đã được áp dụng');
    console.log('🎉 Bạn có thể tạo sinh viên mới ngay!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi:', error);
    process.exit(1);
  }
}

cleanup();
