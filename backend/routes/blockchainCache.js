const express = require("express");
const router = express.Router();
const { auth, authorize } = require("../middleware/auth");
const BlockchainGrade = require("../models/BlockchainGrade");
const { getContract } = require("../config/blockchain");

// Rebuild cache from current blockchain state
router.post("/snapshot", auth, authorize("teacher"), async (_req, res) => {
  try {
    const contract = getContract();
    if (!contract || !contract.getAllStudentIds) {
      return res.status(500).json({ success: false, message: "Contract not configured" });
    }

    const studentIds = await contract.getAllStudentIds();

    const docs = [];
    for (const studentId of studentIds) {
      const grades = await contract.getGrades(studentId);
      for (const g of grades) {
        // g = { subject, score }
        const subject = g.subject ?? g[0];
        const score = Number(g.score ?? g[1]);
        docs.push({ studentId, subject, score, source: "snapshot" });
      }
    }

    // Replace collection content atomically-ish
    await BlockchainGrade.deleteMany({});
    if (docs.length) await BlockchainGrade.insertMany(docs, { ordered: false });

    return res.json({ success: true, message: "Snapshot updated", count: docs.length });
  } catch (err) {
    console.error("[blockchain-cache] snapshot error:", err.message);
    return res.status(500).json({ success: false, message: "Snapshot error", error: err.message });
  }
});

// Get cached grades
router.get("/grades", auth, async (_req, res) => {
  try {
    const items = await BlockchainGrade.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Simple cached statistics
router.get("/stats", auth, async (req, res) => {
  try {
    const Student = require("../models/Student");
    const Subject = require("../models/Subject");
    const registeredSubjects = await Subject.find({ isActive: true });
    const validSubjectNames = new Set(registeredSubjects.map(s => s.subjectName));
    
    const { academicYear, semester } = req.query;
    const filter = {};
    if (academicYear) filter.academicYear = academicYear;
    if (semester) filter.semester = Number(semester);
    const rows = await BlockchainGrade.find(filter).lean();
    
    // Lọc chỉ môn đã đăng ký
    const validRows = rows.filter(r => validSubjectNames.has(r.subject));
    
    const scores = validRows.map(r => r.score || 0);
    const overall = {
      totalGrades: validRows.length,
      averageScore: validRows.length ? scores.reduce((s, r) => s + r, 0) / validRows.length : 0,
      maxScore: scores.length ? Math.max(...scores) : 0,
      minScore: scores.length ? Math.min(...scores) : 0,
      studentCount: new Set(validRows.map((r) => r.studentId)).size,
      subjectCount: new Set(validRows.map((r) => r.subject)).size,
    };

    const byStudent = {};
    const bySubject = {};
    for (const r of validRows) {
      if (!byStudent[r.studentId]) {
        byStudent[r.studentId] = { studentId: r.studentId, count: 0, total: 0, scores: [] };
      }
      byStudent[r.studentId].count += 1;
      byStudent[r.studentId].total += r.score || 0;
      byStudent[r.studentId].scores.push(r.score || 0);

      if (!bySubject[r.subject]) {
        bySubject[r.subject] = { subject: r.subject, students: new Set(), total: 0, scores: [] };
      }
      bySubject[r.subject].students.add(r.studentId); // Đếm sinh viên duy nhất
      bySubject[r.subject].total += r.score || 0;
      bySubject[r.subject].scores.push(r.score || 0);
    }

    // Lấy tên sinh viên từ DB
    const studentIds = Object.keys(byStudent);
    const students = await Student.find({ studentId: { $in: studentIds } }).lean();
    const studentMap = {};
    students.forEach(s => {
      studentMap[s.studentId] = s.name;
    });

    const byStudentArr = Object.values(byStudent).map((x) => ({
      studentId: x.studentId,
      name: studentMap[x.studentId] || x.studentId, // fallback to studentId if name not found
      totalGrades: x.count,
      averageScore: x.count ? x.total / x.count : 0,
      maxScore: x.scores.length ? Math.max(...x.scores) : 0,
      minScore: x.scores.length ? Math.min(...x.scores) : 0,
    }));

    const bySubjectArr = Object.values(bySubject).map((x) => ({
      subject: x.subject,
      totalGrades: x.students.size, // Số sinh viên duy nhất
      averageScore: x.scores.length ? x.total / x.scores.length : 0,
      maxScore: x.scores.length ? Math.max(...x.scores) : 0,
      minScore: x.scores.length ? Math.min(...x.scores) : 0,
    }));

    res.json({ success: true, data: { overall, byStudent: byStudentArr, bySubject: bySubjectArr } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Detailed stats for a student from cache
router.get("/student/:studentId", auth, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { academicYear, semester } = req.query;
    const filter = { studentId };
    if (academicYear) filter.academicYear = academicYear;
    if (semester) filter.semester = Number(semester);
    const rows = await BlockchainGrade.find(filter).lean();
    if (!rows.length) {
      return res.json({ success: true, data: { studentId, totalGrades: 0, averageScore: 0, maxScore: 0, minScore: 0, grades: [] } });
    }
    const scores = rows.map(r => r.score || 0);
    const totalGrades = rows.length;
    const averageScore = Number((scores.reduce((a,b)=>a+b,0) / totalGrades).toFixed(2));
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);
    const grades = rows.map(r => ({
      subject: r.subject,
      score: r.score,
      componentScores: r.componentScores || [],
      finalExamScore: r.finalExamScore,
      finalScore: r.finalScore || r.score
    }));
    res.json({ success: true, data: { studentId, totalGrades, averageScore, maxScore, minScore, grades } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

// Ranking by class (average score) with optional filters
// Ranking - cho phép cả sinh viên và giáo viên xem
router.get("/ranking", auth, async (req, res) => {
  try {
    const { academicYear, semester, className } = req.query;
    const filter = {};
    if (academicYear) filter.academicYear = academicYear;
    if (semester) filter.semester = Number(semester);
    
    // Lấy danh sách môn học đã đăng ký
    const Subject = require("../models/Subject");
    const registeredSubjects = await Subject.find({ isActive: true });
    const validSubjectNames = new Set(registeredSubjects.map(s => s.subjectName));
    
    const rows = await BlockchainGrade.find(filter).lean();
    
    // Lọc chỉ môn đã đăng ký
    const validRows = rows.filter(r => validSubjectNames.has(r.subject));

    // Group by studentId và loại bỏ trùng lặp môn học
    const byStudent = {};
    for (const r of validRows) {
      if (!byStudent[r.studentId]) {
        byStudent[r.studentId] = { subjects: new Map(), total: 0 };
      }
      
      // Chỉ giữ 1 bản ghi cho mỗi môn (tránh trùng lặp)
      if (!byStudent[r.studentId].subjects.has(r.subject)) {
        byStudent[r.studentId].subjects.set(r.subject, r.score || 0);
        byStudent[r.studentId].total += r.score || 0;
      }
    }

    const Student = require("../models/Student");
    const studentIds = Object.keys(byStudent);
    const students = await Student.find({ studentId: { $in: studentIds } }).lean();
    const classFiltered = className ? students.filter(s => s.className === className) : students;

    const ranking = classFiltered.map(s => {
      const stats = byStudent[s.studentId] || { subjects: new Map(), total: 0 };
      const count = stats.subjects.size; // Số môn duy nhất
      const avg = count ? stats.total / count : 0;
      return { 
        studentId: s.studentId, 
        studentName: s.name, 
        className: s.className, 
        averageScore: Number(avg.toFixed(2)), 
        gradeCount: count // Số môn học duy nhất
      };
    }).sort((a,b)=>b.averageScore - a.averageScore);

    // Thêm rank
    ranking.forEach((item, index) => {
      item.rank = index + 1;
    });

    res.json({ success: true, data: ranking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
 
// Enrich existing cache entries with component details from DB Grade model
router.post("/enrich", auth, authorize("teacher"), async (_req, res) => {
  try {
    const Grade = require("../models/Grade");
    const cacheRows = await BlockchainGrade.find({}).lean();
    let updated = 0;
    for (const row of cacheRows) {
      const g = await Grade.findOne({ studentId: row.studentId, subject: row.subject }).lean();
      if (!g || !Array.isArray(g.componentScores) || g.componentScores.length === 0) continue;
      const componentScores = g.componentScores.map(x => ({ name: x.name, score: Number(x.score || 0), weight: Number(x.weight || 0) }));
      const componentAvg = componentScores.reduce((s,c)=>s+Number(c.score||0),0) / componentScores.length;
      const finalScore = Number(g.finalScore ?? g.score ?? 0);
      const finalExamScore = Number(((finalScore - (componentAvg * 0.3)) / 0.7).toFixed(2));
      await BlockchainGrade.updateOne({ _id: row._id }, { $set: { componentScores, finalExamScore, finalScore } });
      updated++;
    }
    res.json({ success: true, message: "Enriched cache entries", updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// --- Extra CRUD for cache (teacher only) ---
// Create a manual cache entry
router.post("/grades", auth, authorize("teacher"), async (req, res) => {
  try {
    const { studentId, subject, score, academicYear, semester, attempt, componentScores, finalExamScore, finalScore } = req.body;
    if (!studentId || !subject || typeof score !== "number") {
      return res.status(400).json({ success: false, message: "studentId, subject, score are required" });
    }
    const payload = { studentId, subject, score, source: "manual" };
    if (academicYear) payload.academicYear = academicYear;
    if (semester !== undefined) payload.semester = Number(semester);
    if (attempt !== undefined) payload.attempt = Number(attempt);
    // Ghi nhận chi tiết điểm nếu có
    if (Array.isArray(componentScores)) payload.componentScores = componentScores;
    if (finalExamScore !== undefined) payload.finalExamScore = Number(finalExamScore);
    if (finalScore !== undefined) payload.finalScore = Number(finalScore);
    const doc = await BlockchainGrade.create(payload);
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update a cache entry
router.put("/grades/:id", auth, authorize("teacher"), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    ["studentId", "subject", "score", "componentScores", "finalExamScore", "finalScore", "academicYear", "semester", "attempt"].forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const doc = await BlockchainGrade.findByIdAndUpdate(id, updates, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a single cache entry
router.delete("/grades/:id", auth, authorize("teacher"), async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await BlockchainGrade.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Clear all cache
router.delete("/clear", auth, authorize("teacher"), async (_req, res) => {
  try {
    await BlockchainGrade.deleteMany({});
    res.json({ success: true, message: "Cache cleared" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
