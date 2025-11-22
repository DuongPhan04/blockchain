const express = require("express");
const router = express.Router();
const Class = require("../models/Class");
const { auth, authorize } = require("../middleware/auth");

// @route   GET /api/classes
// @desc    Lấy danh sách tất cả các lớp
// @access  Chỉ teacher
router.get("/", auth, authorize("teacher"), async (req, res) => {
  try {
    const classes = await Class.find().sort({ createdAt: -1 });
    const Student = require("../models/Student");

    // Tính lại số lượng sinh viên thực tế cho từng lớp và đồng bộ vào DB
    const enriched = await Promise.all(
      classes.map(async (cls) => {
        const count = await Student.countDocuments({ className: cls.className });
        if (cls.studentCount !== count) {
          // Đồng bộ DB để tránh tình trạng lệch/âm trong tương lai
          await Class.findByIdAndUpdate(cls._id, { studentCount: count });
        }
        return { ...cls.toObject(), studentCount: count };
      })
    );

    res.json({ success: true, data: enriched });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   POST /api/classes
// @desc    Tạo lớp học mới
// @access  Chỉ teacher
router.post("/", auth, authorize("teacher"), async (req, res) => {
  const { className, academicYear, semester, majorCode, description } = req.body;

  try {
    // Kiểm tra lớp đã tồn tại
    let classExists = await Class.findOne({ className });
    if (classExists) {
      return res.status(400).json({
        success: false,
        message: "Lớp học này đã tồn tại",
      });
    }

    // Tạo lớp mới
    const newClass = new Class({
      className,
      academicYear,
      semester,
      majorCode,
      description,
    });

    await newClass.save();
    res.status(201).json({
      success: true,
      message: "Tạo lớp học thành công",
      data: newClass,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   PUT /api/classes/:id
// @desc    Cập nhật thông tin lớp học
// @access  Chỉ teacher
router.put("/:id", auth, authorize("teacher"), async (req, res) => {
  const { className, academicYear, semester, majorCode, description } = req.body;

  try {
    let classToUpdate = await Class.findById(req.params.id);

    if (!classToUpdate) {
      return res.status(404).json({
        success: false,
        message: "Lớp học không tồn tại",
      });
    }

    // Kiểm tra tên lớp đã được dùng bởi lớp khác
    if (className && className !== classToUpdate.className) {
      const existingClass = await Class.findOne({ className });
      if (existingClass) {
        return res.status(400).json({
          success: false,
          message: "Tên lớp này đã được sử dụng",
        });
      }
    }

    // Cập nhật thông tin
    if (className) classToUpdate.className = className;
    if (academicYear) classToUpdate.academicYear = academicYear;
    if (semester) classToUpdate.semester = semester;
    if (majorCode) classToUpdate.majorCode = majorCode;
    if (description) classToUpdate.description = description;

    await classToUpdate.save();

    res.json({
      success: true,
      message: "Cập nhật lớp học thành công",
      data: classToUpdate,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   DELETE /api/classes/:id
// @desc    Xóa lớp học
// @access  Chỉ teacher
router.delete("/:id", auth, authorize("teacher"), async (req, res) => {
  try {
    const classToDelete = await Class.findById(req.params.id);

    if (!classToDelete) {
      return res.status(404).json({
        success: false,
        message: "Lớp học không tồn tại",
      });
    }

    // Kiểm tra xem có sinh viên nào trong lớp không
    const Student = require("../models/Student");
    const studentCount = await Student.countDocuments({
      className: classToDelete.className,
    });

    if (studentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa lớp. Còn ${studentCount} sinh viên trong lớp này`,
      });
    }

    await Class.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Xóa lớp học thành công",
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   GET /api/classes/:id
// @desc    Lấy chi tiết lớp học
// @access  Chỉ teacher
router.get("/:id", auth, authorize("teacher"), async (req, res) => {
  try {
    const classDetail = await Class.findById(req.params.id);

    if (!classDetail) {
      return res.status(404).json({
        success: false,
        message: "Lớp học không tồn tại",
      });
    }

    res.json({ success: true, data: classDetail });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   GET /api/classes/:className/students
// @desc    Lấy danh sách sinh viên theo lớp
// @access  Teacher
router.get("/:className/students", auth, authorize("teacher"), async (req, res) => {
  try {
    const Student = require("../models/Student");
    const students = await Student.find({ className: req.params.className }).sort({ studentId: 1 });
    
    res.json({ success: true, data: students, count: students.length });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   POST /api/classes/:className/assign-student
// @desc    Gán sinh viên vào lớp
// @access  Teacher
router.post("/:className/assign-student", auth, authorize("teacher"), async (req, res) => {
  try {
    const { studentId } = req.body;
    const { className } = req.params;
    
    const Student = require("../models/Student");
    
    // Check if class exists
    const classExists = await Class.findOne({ className });
    if (!classExists) {
      return res.status(404).json({ success: false, message: "Lớp học không tồn tại" });
    }
    
    // Check if student exists
    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ success: false, message: "Sinh viên không tồn tại" });
    }
    
    // Update student's class
    const oldClassName = student.className;
    student.className = className;
    await student.save();
    
    // Update class student counts
    if (oldClassName && oldClassName !== className) {
      const oldClass = await Class.findOne({ className: oldClassName });
      if (oldClass) {
        oldClass.studentCount = Math.max(0, (oldClass.studentCount || 0) - 1);
        await oldClass.save();
      }
    }
    
    classExists.studentCount = (classExists.studentCount || 0) + 1;
    await classExists.save();
    
    res.json({ success: true, message: "Gán sinh viên vào lớp thành công", data: student });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   GET /api/classes/:className/statistics
// @desc    Thống kê điểm theo lớp
// @access  Teacher
router.get("/:className/statistics", auth, authorize("teacher"), async (req, res) => {
  try {
    const Student = require("../models/Student");
    const BlockchainGrade = require("../models/BlockchainGrade");
    const { className } = req.params;
    
    // Get all students in class
    const students = await Student.find({ className });
    const studentIds = students.map(s => s.studentId);
    
    // Get grades from cache
    const grades = await BlockchainGrade.find({ studentId: { $in: studentIds } });
    
    if (grades.length === 0) {
      return res.json({
        success: true,
        data: {
          className,
          totalStudents: students.length,
          totalGrades: 0,
          averageScore: 0,
          maxScore: 0,
          minScore: 0,
          students: []
        }
      });
    }
    
    // Calculate statistics
    const scores = grades.map(g => g.score);
    const studentStats = {};
    
    grades.forEach(g => {
      if (!studentStats[g.studentId]) {
        const student = students.find(s => s.studentId === g.studentId);
        studentStats[g.studentId] = {
          studentId: g.studentId,
          studentName: student?.name || g.studentId,
          grades: [],
          total: 0,
          count: 0,
          average: 0
        };
      }
      studentStats[g.studentId].grades.push({ subject: g.subject, score: g.score });
      studentStats[g.studentId].total += g.score;
      studentStats[g.studentId].count += 1;
    });
    
    // Calculate averages
    Object.values(studentStats).forEach(s => {
      s.average = s.count > 0 ? (s.total / s.count).toFixed(2) : 0;
    });
    
    res.json({
      success: true,
      data: {
        className,
        totalStudents: students.length,
        totalGrades: grades.length,
        averageScore: (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2),
        maxScore: Math.max(...scores),
        minScore: Math.min(...scores),
        students: Object.values(studentStats).sort((a, b) => b.average - a.average)
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

module.exports = router;
