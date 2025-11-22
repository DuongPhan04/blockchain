const express = require("express");
const router = express.Router();
const Grade = require("../models/Grade");
const Student = require("../models/Student");
const { auth, authorize } = require("../middleware/auth");
const { getContract } = require("../config/blockchain");

// @route   GET /api/statistics/overall
// @desc    Get overall grade statistics (yêu cầu teacher)
router.get("/overall", auth, authorize('teacher'), async (req, res) => {
  try {
    const grades = await Grade.find();
    
    if (grades.length === 0) {
      return res.json({
        success: true,
        data: {
          totalGrades: 0,
          averageScore: 0,
          maxScore: 0,
          minScore: 0,
        },
      });
    }

    const scores = grades.map(g => g.score);
    const averageScore = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);

    res.json({
      success: true,
      data: {
        totalGrades: grades.length,
        averageScore: parseFloat(averageScore),
        maxScore,
        minScore,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, error: "Lỗi server" });
  }
});

// @route   GET /api/statistics/by-student
// @desc    Get statistics by student
router.get("/by-student", auth, authorize('teacher'), async (req, res) => {
  try {
    const students = await Student.find();
    
    const statistics = await Promise.all(
      students.map(async (student) => {
        const grades = await Grade.find({ studentId: student.studentId });
        
        if (grades.length === 0) {
          return {
            studentId: student.studentId,
            name: student.name,
            totalGrades: 0,
            averageScore: 0,
            maxScore: 0,
            minScore: 0,
          };
        }

        const scores = grades.map(g => g.score);
        const averageScore = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);

        return {
          studentId: student.studentId,
          name: student.name,
          totalGrades: grades.length,
          averageScore: parseFloat(averageScore),
          maxScore,
          minScore,
        };
      })
    );

    res.json({ success: true, data: statistics });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, error: "Lỗi server" });
  }
});

// Blockchain-based statistics
// @route   GET /api/statistics/blockchain/overall
// @desc    Get overall grade statistics from blockchain (teacher only)
router.get("/blockchain/overall", auth, authorize('teacher'), async (req, res) => {
  try {
    const contract = getContract();
    const ids = await contract.getAllStudentIds();
    let totalGrades = 0;
    let sum = 0;
    let maxScore = 0;
    let minScore = 100;

    for (const id of ids) {
      const grades = await contract.getGrades(id);
      for (const g of grades) {
        // ethers v6 struct: { subject: string, score: bigint }
        const score = Number(g.score ?? g[1]);
        totalGrades += 1;
        sum += score;
        if (score > maxScore) maxScore = score;
        if (score < minScore) minScore = score;
      }
    }

    const averageScore = totalGrades === 0 ? 0 : parseFloat((sum / totalGrades).toFixed(2));
    if (totalGrades === 0) {
      minScore = 0;
      maxScore = 0;
    }

    res.json({
      success: true,
      data: { totalGrades, averageScore, maxScore, minScore }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Lỗi server (blockchain overall)" });
  }
});

// @route   GET /api/statistics/blockchain/by-student
// @desc    Get statistics by student from blockchain (teacher only)
router.get("/blockchain/by-student", auth, authorize('teacher'), async (req, res) => {
  try {
    const contract = getContract();
    const ids = await contract.getAllStudentIds();
    // Lấy thông tin sinh viên từ DB
    const Student = require("../models/Student");
    const students = await Student.find({ studentId: { $in: ids } });
    const studentMap = {};
    students.forEach(s => { studentMap[s.studentId] = s.name; });
    const result = [];
    for (const id of ids) {
      const grades = await contract.getGrades(id);
      const scores = grades.map(g => Number(g.score ?? g[1]));
      const name = studentMap[id] || id;
      if (scores.length === 0) {
        result.push({ studentId: id, name, totalGrades: 0, averageScore: 0, maxScore: 0, minScore: 0 });
        continue;
      }
      const totalGrades = scores.length;
      const sum = scores.reduce((a,b)=>a+b,0);
      const avg = sum / totalGrades;
      const max = Math.max(...scores);
      const min = Math.min(...scores);
      result.push({ studentId: id, name, totalGrades, averageScore: Number(avg.toFixed(2)), maxScore: max, minScore: min });
    }
    res.json({ success: true, data: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Lỗi server (blockchain by-student)" });
  }
});

// @route   GET /api/statistics/blockchain/by-subject
// @desc    Get statistics by subject from blockchain (teacher only)
router.get("/blockchain/by-subject", auth, authorize('teacher'), async (req, res) => {
  try {
    const Subject = require("../models/Subject");
    const registeredSubjects = await Subject.find({ isActive: true });
    const validSubjectNames = new Set(registeredSubjects.map(s => s.subjectName));
    
    const contract = getContract();
    const ids = await contract.getAllStudentIds();
    const subjectMap = {};
    for (const id of ids) {
      const grades = await contract.getGrades(id);
      for (const g of grades) {
        const subject = (g.subject ?? g[0]);
        if (!validSubjectNames.has(subject)) continue; // Bỏ qua môn chưa đăng ký
        const score = Number(g.score ?? g[1]);
        if (!subjectMap[subject]) {
          subjectMap[subject] = { students: new Set(), sum: 0, maxScore: 0, minScore: 100 };
        }
        const s = subjectMap[subject];
        s.students.add(id); // Đếm sinh viên duy nhất
        s.sum += score;
        if (score > s.maxScore) s.maxScore = score;
        if (score < s.minScore) s.minScore = score;
      }
    }
    const data = {};
    for (const [subject, s] of Object.entries(subjectMap)) {
      const totalGrades = s.students.size; // Số SV có điểm
      const averageScore = totalGrades === 0 ? 0 : Number((s.sum / totalGrades).toFixed(2));
      const minScore = totalGrades === 0 ? 0 : s.minScore;
      const maxScore = totalGrades === 0 ? 0 : s.maxScore;
      data[subject] = { totalGrades, averageScore, maxScore, minScore };
    }
    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Lỗi server (blockchain by-subject)" });
  }
});

// @route   GET /api/statistics/by-subject
// @desc    Get statistics by subject
router.get("/by-subject", auth, authorize('teacher'), async (req, res) => {
  try {
    const Subject = require("../models/Subject");
    const registeredSubjects = await Subject.find({ isActive: true });
    const validSubjectNames = new Set(registeredSubjects.map(s => s.subjectName));
    
    const grades = await Grade.find();
    
    if (grades.length === 0) {
      return res.json({ success: true, data: {} });
    }

    const subjects = {};
    
    grades.forEach(grade => {
      if (!validSubjectNames.has(grade.subject)) return; // Bỏ qua môn chưa đăng ký
      if (!subjects[grade.subject]) {
        subjects[grade.subject] = { students: new Set(), scores: [] };
      }
      subjects[grade.subject].students.add(grade.studentId);
      subjects[grade.subject].scores.push(grade.score);
    });

    const statistics = {};
    Object.keys(subjects).forEach(subject => {
      const data = subjects[subject];
      const scores = data.scores;
      const totalGrades = data.students.size; // Đếm sinh viên duy nhất
      const averageScore = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
      const maxScore = Math.max(...scores);
      const minScore = Math.min(...scores);

      statistics[subject] = {
        totalGrades: scores.length,
        averageScore: parseFloat(averageScore),
        maxScore,
        minScore,
      };
    });

    res.json({ success: true, data: statistics });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, error: "Lỗi server" });
  }
});

// @route   GET /api/statistics/student/:studentId
// @desc    Get statistics for specific student
router.get("/student/:studentId", auth, authorize('teacher'), async (req, res) => {
  try {
    const { studentId } = req.params;
    const grades = await Grade.find({ studentId });
    
    if (grades.length === 0) {
      return res.json({
        success: true,
        data: {
          studentId,
          totalGrades: 0,
          averageScore: 0,
          maxScore: 0,
          minScore: 0,
          grades: [],
        },
      });
    }

    const scores = grades.map(g => g.score);
    const averageScore = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);

    res.json({
      success: true,
      data: {
        studentId,
        totalGrades: grades.length,
        averageScore: parseFloat(averageScore),
        maxScore,
        minScore,
        grades: grades.map(g => ({ subject: g.subject, score: g.score })),
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, error: "Lỗi server" });
  }
});

module.exports = router;
 
// --- Blockchain student detail (with grades) ---
// @route   GET /api/statistics/blockchain/student/:studentId
// @desc    Get detailed statistics for a specific student from blockchain (teacher only)
router.get("/blockchain/student/:studentId", auth, authorize('teacher'), async (req, res) => {
  try {
    const { studentId } = req.params;
    const contract = getContract();
    const grades = await contract.getGrades(studentId);
    const scores = grades.map(g => Number(g.score ?? g[1]));
    if (scores.length === 0) {
      return res.json({
        success: true,
        data: { studentId, totalGrades: 0, averageScore: 0, maxScore: 0, minScore: 0, grades: [] }
      });
    }
    const total = scores.length;
    const sum = scores.reduce((a,b)=>a+b,0);
    const avg = Number((sum / total).toFixed(2));
    const max = Math.max(...scores);
    const min = Math.min(...scores);
    const gradeList = grades.map(g => ({ subject: (g.subject ?? g[0]), score: Number(g.score ?? g[1]) }));
    res.json({ success: true, data: { studentId, totalGrades: total, averageScore: avg, maxScore: max, minScore: min, grades: gradeList } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Lỗi server (blockchain student detail)" });
  }
});
