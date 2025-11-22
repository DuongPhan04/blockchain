const mongoose = require("mongoose");

const BlockchainGradeSchema = new mongoose.Schema(
  {
    studentId: { type: String, index: true, required: true },
    subject: { type: String, index: true, required: true },
    score: { type: Number, required: true },
    blockNumber: { type: Number },
    txHash: { type: String, index: true },
    logIndex: { type: Number, index: true },
    academicYear: { type: String, index: true }, // ví dụ: "2024-2025"
    semester: { type: Number, index: true },     // 1 hoặc 2
    attempt: { type: Number, default: 1 },       // lần thi (1,2,...)
    snapAt: { type: Date, default: Date.now },
    source: { type: String, default: "snapshot" },
    // Thêm các trường điểm chi tiết
    componentScores: [{
      name: String,
      score: Number,
      weight: Number
    }],
    finalExamScore: { type: Number },
    finalScore: { type: Number }
  },
  { timestamps: true }
);

// Đảm bảo không nhân đôi quá nhiều: key tạm theo studentId+subject+score
BlockchainGradeSchema.index({ studentId: 1, subject: 1, score: 1 });
BlockchainGradeSchema.index({ studentId: 1, subject: 1, academicYear: 1, semester: 1, attempt: 1 });
// Khóa duy nhất theo (txHash, logIndex) để tránh trùng event khi backfill
BlockchainGradeSchema.index({ txHash: 1, logIndex: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("BlockchainGrade", BlockchainGradeSchema);
