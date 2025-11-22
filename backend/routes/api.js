const express = require("express");
const router = express.Router();
const Student = require("../models/Student");
const Grade = require("../models/Grade");
const { auth, authorize } = require("../middleware/auth");

// @route   GET api/students
// @desc    Get all students (yêu cầu đăng nhập)
router.get("/students", auth, async (req, res) => {
  try {
    const students = await Student.find();
    res.json(students);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST api/students
// @desc    Add a new student (chỉ teacher)
router.post("/students", auth, authorize("teacher"), async (req, res) => {
  const { studentId, name, className } = req.body;
  try {
    const Class = require("../models/Class");
    let student = new Student({
      studentId,
      name,
      className,
    });
    await student.save();

    // Nếu có className, tăng studentCount của lớp
    if (className) {
      await Class.findOneAndUpdate(
        { className },
        { $inc: { studentCount: 1 } },
        { new: true }
      );
    }

    res.json(student);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   PUT api/students/:id
// @desc    Update student info (chỉ teacher)
router.put("/students/:id", auth, authorize("teacher"), async (req, res) => {
  try {
    const { name, className } = req.body;
    const Class = require("../models/Class");
    let student = await Student.findById(req.params.id);

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Sinh viên không tồn tại" });
    }

    // Nếu đổi lớp, cập nhật số lượng sinh viên
    if (className && className !== student.className) {
      if (student.className) {
        // Giảm nhưng không để âm
        const oldCls = await Class.findOne({ className: student.className });
        if (oldCls) {
          oldCls.studentCount = Math.max((oldCls.studentCount || 0) - 1, 0);
          await oldCls.save();
        }
      }
      // Tăng lớp mới
      await Class.findOneAndUpdate(
        { className },
        { $inc: { studentCount: 1 } },
        { new: true }
      );
      student.className = className;
    }
    if (name) student.name = name;

    await student.save();

    res.json({ success: true, student });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   DELETE api/students/:id
// @desc    Delete a student (chỉ teacher) - cũng giảm studentCount lớp
router.delete("/students/:id", auth, authorize("teacher"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Sinh viên không tồn tại" });
    }

    const Class = require("../models/Class");

    // Giảm studentCount của lớp nếu có (không để âm)
    if (student.className) {
      try {
        const cls = await Class.findOne({ className: student.className });
        if (cls) {
          cls.studentCount = Math.max((cls.studentCount || 0) - 1, 0);
          await cls.save();
        }
      } catch (e) {
        console.error("Failed to decrement class studentCount:", e.message);
      }
    }

    // Xóa bản ghi Student
    await Student.findByIdAndDelete(req.params.id);

    // Xóa tài khoản User liên quan (nếu có)
    try {
      const User = require("../models/User");
      await User.findOneAndDelete({ studentId: student.studentId });
    } catch (e) {
      console.error("Failed to delete user for student:", e.message);
    }

    res.json({ success: true, message: "Đã xóa sinh viên" });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   GET api/grades/:studentId
// @desc    Get all grades for a student (yêu cầu đăng nhập)
router.get("/grades/:studentId", auth, async (req, res) => {
  try {
    // Nếu là student, chỉ được xem điểm của chính mình
    if (
      req.user.role === "student" &&
      req.user.studentId !== req.params.studentId
    ) {
      return res
        .status(403)
        .json({ message: "Bạn chỉ có thể xem điểm của chính mình" });
    }

    const grades = await Grade.find({ studentId: req.params.studentId });
    res.json(grades);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST api/grades
// @desc    Add a new grade (chỉ teacher) - hỗ trợ điểm thành phần
router.post("/grades", auth, authorize("teacher"), async (req, res) => {
  const {
    studentId,
    subject,
    score,
    subjectCode,
    credits,
    componentScores,
    finalScore,
  } = req.body;
  try {
    // Ngăn trùng lặp: mỗi (studentId, subject) chỉ 1 bản ghi
    const existing = await Grade.findOne({ studentId, subject });
    if (existing) {
      return res
        .status(400)
        .json({
          success: false,
          message: `Điểm cho môn '${subject}' của sinh viên ${studentId} đã tồn tại.`,
        });
    }
    let grade = new Grade({
      studentId,
      subject,
      subjectCode: subjectCode || "",
      credits: credits || 0,
      componentScores: componentScores || [],
      finalScore: finalScore || score || 0,
      score: finalScore || score || 0,
    });
    await grade.save();
    res.json({ success: true, data: grade });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   GET api/grades
// @desc    Get all grades (yêu cầu teacher)
router.get("/grades", auth, authorize("teacher"), async (req, res) => {
  try {
    const grades = await Grade.find().sort({ createdAt: -1 });
    res.json(grades);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
