const mongoose = require("mongoose");
const Grade = require("./models/Grade");
const BlockchainGrade = require("./models/BlockchainGrade");

async function cleanupIncompleteGrades() {
  try {
    // Kết nối MongoDB
    await mongoose.connect("mongodb://127.0.0.1:27017/blockchain", {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ MongoDB connected");

    // Tìm các điểm chưa có đầy đủ ĐTP và ĐCK trong Grade model
    const gradesWithoutComponents = await Grade.find({
      $or: [
        { componentScores: { $exists: false } },
        { componentScores: { $size: 0 } },
        { finalScore: { $exists: false } },
        { finalScore: null }
      ]
    });

    console.log(`\n📋 Tìm thấy ${gradesWithoutComponents.length} bản ghi Grade chưa có đầy đủ ĐTP/ĐCK:`);
    gradesWithoutComponents.forEach(g => {
      console.log(`   - Sinh viên ${g.studentId}, Môn: ${g.subject}, Score: ${g.score}`);
    });

    // Tìm các điểm chưa có đầy đủ trong BlockchainGrade cache
    const cacheWithoutComponents = await BlockchainGrade.find({
      $or: [
        { componentScores: { $exists: false } },
        { componentScores: { $size: 0 } },
        { finalExamScore: { $exists: false } },
        { finalExamScore: null }
      ]
    });

    console.log(`\n📋 Tìm thấy ${cacheWithoutComponents.length} bản ghi Cache chưa có đầy đủ ĐTP/ĐCK:`);
    cacheWithoutComponents.forEach(g => {
      console.log(`   - Sinh viên ${g.studentId}, Môn: ${g.subject}, Score: ${g.score}`);
    });

    // Xác nhận xóa
    const readline = require("readline").createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    readline.question("\n⚠️  Bạn có chắc muốn XÓA các bản ghi này? (yes/no): ", async (answer) => {
      if (answer.toLowerCase() === "yes") {
        // Xóa từ Grade
        const deleteGradeResult = await Grade.deleteMany({
          $or: [
            { componentScores: { $exists: false } },
            { componentScores: { $size: 0 } },
            { finalScore: { $exists: false } },
            { finalScore: null }
          ]
        });

        // Xóa từ BlockchainGrade
        const deleteCacheResult = await BlockchainGrade.deleteMany({
          $or: [
            { componentScores: { $exists: false } },
            { componentScores: { $size: 0 } } ,
            { finalExamScore: { $exists: false } },
            { finalExamScore: null }
          ]
        });

        console.log(`\n✅ Đã xóa ${deleteGradeResult.deletedCount} bản ghi từ Grade`);
        console.log(`✅ Đã xóa ${deleteCacheResult.deletedCount} bản ghi từ BlockchainGrade cache`);
        console.log("\n🎉 Hoàn tất! Bạn có thể nhập lại điểm mới với đầy đủ ĐTP và ĐCK.");
      } else {
        console.log("\n❌ Hủy bỏ thao tác xóa.");
      }

      readline.close();
      await mongoose.connection.close();
      console.log("\n👋 Đã ngắt kết nối MongoDB");
      process.exit(0);
    });

  } catch (error) {
    console.error("❌ Lỗi:", error.message);
    process.exit(1);
  }
}

cleanupIncompleteGrades();
