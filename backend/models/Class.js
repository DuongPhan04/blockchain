const mongoose = require("mongoose");

const ClassSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 50,
    },
    academicYear: {
      type: String,
      required: true,
      // Ví dụ: "2024-2025"
    },
    semester: {
      type: Number,
      required: true,
      enum: [1, 2],
      // 1 = Học kỳ 1, 2 = Học kỳ 2
    },
    majorCode: {
      type: String,
      required: false,
      // Ví dụ: "CNPM" (Công nghệ phần mềm)
    },
    description: {
      type: String,
      required: false,
      maxlength: 500,
    },
    studentCount: {
      type: Number,
      default: 0,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Class", ClassSchema);
