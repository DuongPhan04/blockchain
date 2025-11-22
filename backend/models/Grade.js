const mongoose = require("mongoose");

const GradeSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
  },
  subject: {
    type: String,
    required: true,
  },
  subjectCode: {
    type: String,
    default: "",
  },
  credits: {
    type: Number,
    default: 0,
  },
  // Điểm thành phần (số lượng = số tín chỉ)
  componentScores: [{
    name: String,        // Tên điểm (Điểm 1, Điểm 2, ...)
    score: Number,       // Điểm số
    weight: Number,      // Trọng số (%)
  }],
  // Điểm tổng kết (tính từ componentScores)
  finalScore: {
    type: Number,
    default: 0,
  },
  // Deprecated: giữ để tương thích
  score: {
    type: Number,
    default: 0,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

// Tính điểm tổng kết trước khi lưu
GradeSchema.pre('save', function(next) {
  if (this.componentScores && this.componentScores.length > 0) {
    const totalWeight = this.componentScores.reduce((sum, comp) => sum + (comp.weight || 0), 0);
    if (totalWeight > 0) {
      const weightedSum = this.componentScores.reduce((sum, comp) => 
        sum + (comp.score * (comp.weight || 0) / 100), 0
      );
      this.finalScore = Math.round(weightedSum * 100) / 100;
      this.score = this.finalScore; // Cập nhật score cũ
    }
  }
  next();
});

module.exports = mongoose.model("Grade", GradeSchema);
