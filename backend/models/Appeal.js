const mongoose = require("mongoose");

const appealSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    gradeType: {
      type: String,
      enum: ["component", "final", "total"], // ĐTP, ĐCK, Tổng kết
      required: true,
      default: "total",
    },
    componentIndex: {
      type: Number,
      default: null, // Chỉ dùng khi gradeType = "component" để xác định điểm thành phần nào
    },
    originalScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    appealScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null, // null khi chưa được duyệt
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    gradeIndex: {
      type: Number,
      required: true, // index của điểm gốc trong blockchain
    },
    academicYear: {
      type: String,
      trim: true,
    },
    semester: {
      type: Number,
      min: 1,
      max: 3,
    },
    // Thông tin người duyệt
    reviewedBy: {
      type: String,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNote: {
      type: String,
      default: "",
    },
    // Blockchain transaction hash (khi được duyệt)
    blockchainTxHash: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index để tìm kiếm nhanh
appealSchema.index({ studentId: 1, status: 1 });
appealSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Appeal", appealSchema);
