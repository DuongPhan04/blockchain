import React, { useState, useEffect } from "react";
import GradeList from "./GradeList";
import { getGradesFromBlockchain } from "../services/web3Service";
import {
  getOverallStatistics,
  getStatisticsByStudent,
  getStatisticsBySubject,
  getStudentStatistics,
  getStudentStatisticsBlockchain,
  getStudentStatisticsFromCache,
  getOverallStatisticsBlockchain,
  getStatisticsByStudentBlockchain,
  getStatisticsBySubjectBlockchain,
  getBlockchainCacheStats,
  getAllSubjects,
} from "../services/authService";

function GradeStatistics() {
  const [statistics, setStatistics] = useState({
    overall: null,
    byStudent: [],
    bySubject: {},
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overall");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentStats, setStudentStats] = useState(null);
  const [useBlockchain, setUseBlockchain] = useState(true);

  useEffect(() => {
    loadStatistics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useBlockchain]);

  const loadStatistics = async () => {
    setLoading(true);
    if (useBlockchain) {
      // Try to read directly from blockchain; if that fails (local chain reset), fallback to cache
      try {
        const [overall, byStudent, bySubject] = await Promise.all([
          getOverallStatisticsBlockchain(),
          getStatisticsByStudentBlockchain(),
          getStatisticsBySubjectBlockchain(),
        ]);

        if (overall.success && byStudent.success && bySubject.success) {
          // Normalize scores from blockchain (0-100) to 0-10 scale
          const normalizeStats = (data) => {
            if (Array.isArray(data)) {
              return data.map(item => ({
                ...item,
                averageScore: item.averageScore > 10 ? item.averageScore / 10 : item.averageScore,
                maxScore: item.maxScore > 10 ? item.maxScore / 10 : item.maxScore,
                minScore: item.minScore > 10 ? item.minScore / 10 : item.minScore
              }));
            } else if (typeof data === 'object' && data !== null) {
              const normalized = {};
              Object.keys(data).forEach(key => {
                const item = data[key];
                normalized[key] = {
                  ...item,
                  averageScore: item.averageScore > 10 ? item.averageScore / 10 : item.averageScore,
                  maxScore: item.maxScore > 10 ? item.maxScore / 10 : item.maxScore,
                  minScore: item.minScore > 10 ? item.minScore / 10 : item.minScore
                };
              });
              return normalized;
            }
            return data;
          };

          setStatistics({
            overall: {
              ...overall.data,
              averageScore: overall.data.averageScore > 10 ? overall.data.averageScore / 10 : overall.data.averageScore,
              maxScore: overall.data.maxScore > 10 ? overall.data.maxScore / 10 : overall.data.maxScore,
              minScore: overall.data.minScore > 10 ? overall.data.minScore / 10 : overall.data.minScore
            },
            byStudent: normalizeStats(byStudent.data),
            bySubject: normalizeStats(bySubject.data),
          });
          setLoading(false);
          return;
        }
        // otherwise throw to go to cache
        throw new Error("Blockchain stats not available");
      } catch (e) {
        // fallback to cache
        const cache = await getBlockchainCacheStats();
        if (cache.success && cache.data) {
          const { overall, byStudent, bySubject } = cache.data;
          
          // Normalize function for cache data
          const normalizeItem = (item) => ({
            ...item,
            averageScore: item.averageScore > 10 ? item.averageScore / 10 : item.averageScore,
            maxScore: item.maxScore > 10 ? item.maxScore / 10 : item.maxScore,
            minScore: item.minScore > 10 ? item.minScore / 10 : item.minScore
          });
          
          // Convert cache format to match UI expectations
          const bySubjectMap = {};
          if (Array.isArray(bySubject)) {
            bySubject.forEach((item) => {
              bySubjectMap[item.subject] = normalizeItem({
                totalGrades: item.totalGrades || 0,
                averageScore: item.averageScore || 0,
                maxScore: item.maxScore || 0,
                minScore: item.minScore || 0,
              });
            });
          }

          setStatistics({
            overall: normalizeItem(overall || { totalGrades: 0, averageScore: 0, maxScore: 0, minScore: 0 }),
            byStudent: Array.isArray(byStudent) ? byStudent.map(normalizeItem) : [],
            bySubject: bySubjectMap,
          });
          setLoading(false);
          return;
        }
        // if cache also fails, fall back to DB below
      }
    }

    // Default: read from DB
    const [overall, byStudent, bySubject] = await Promise.all([
      getOverallStatistics(),
      getStatisticsByStudent(),
      getStatisticsBySubject(),
    ]);

    // Normalize function for DB data
    const normalizeItem = (item) => ({
      ...item,
      averageScore: item.averageScore > 10 ? item.averageScore / 10 : item.averageScore,
      maxScore: item.maxScore > 10 ? item.maxScore / 10 : item.maxScore,
      minScore: item.minScore > 10 ? item.minScore / 10 : item.minScore
    });

    setStatistics({
      overall: overall.success ? normalizeItem(overall.data) : null,
      byStudent: byStudent.success ? byStudent.data.map(normalizeItem) : [],
      bySubject: bySubject.success ? (() => {
        const normalized = {};
        Object.keys(bySubject.data).forEach(key => {
          normalized[key] = normalizeItem(bySubject.data[key]);
        });
        return normalized;
      })() : {},
    });
    setLoading(false);
  };

  const handleSelectStudent = async (student) => {
    setSelectedStudent(student);
    setLoading(true);
    let result;
    if (useBlockchain) {
      // Try blockchain first
      result = await getStudentStatisticsBlockchain(student.studentId);
      if (!result.success) {
        // Fallback to cache
        result = await getStudentStatisticsFromCache(student.studentId);
      }
      // If still not success, final fallback to DB
      if (!result.success) {
        result = await getStudentStatistics(student.studentId);
      }
    } else {
      result = await getStudentStatistics(student.studentId);
    }
    setStudentStats(result.success ? result.data : null);
    setLoading(false);
  };

  const renderOverallStats = () => {
    if (!statistics.overall) {
      return <p className="no-data">Chưa có dữ liệu</p>;
    }

    const overall = statistics.overall;
    return (
      <div className="stats-grid">
        <div className="stat-card">
          <h4>Tổng Số Điểm</h4>
          <p className="stat-value">{overall.totalGrades || 0}</p>
        </div>
        <div className="stat-card">
          <h4>Điểm Trung Bình</h4>
          <p className="stat-value">{(overall.averageScore || 0).toFixed(2)}</p>
        </div>
        <div className="stat-card">
          <h4>Điểm Cao Nhất</h4>
          <p className="stat-value">{overall.maxScore || 0}</p>
        </div>
        <div className="stat-card">
          <h4>Điểm Thấp Nhất</h4>
          <p className="stat-value">{overall.minScore || 0}</p>
        </div>
      </div>
    );
  };

  const renderByStudentStats = () => {
    if (statistics.byStudent.length === 0) {
      return <p className="no-data">Chưa có dữ liệu</p>;
    }

    return (
      <div className="stats-table-container">
        <table className="stats-table">
          <thead>
            <tr>
              <th>MSSV</th>
              <th>Tên Sinh Viên</th>
              <th>Số Điểm</th>
              <th>Trung Bình</th>
              <th>Cao Nhất</th>
              <th>Thấp Nhất</th>
              <th>Chi Tiết</th>
            </tr>
          </thead>
          <tbody>
            {statistics.byStudent.map((student) => (
              <tr key={student.studentId}>
                <td>{student.studentId}</td>
                <td>{student.name || student.studentId}</td>
                <td>{student.totalGrades || 0}</td>
                <td className="highlight-avg">{(student.averageScore || 0).toFixed(2)}</td>
                <td className="highlight-max">{student.maxScore || 0}</td>
                <td className="highlight-min">{student.minScore || 0}</td>
                <td>
                  <button
                    onClick={() => handleSelectStudent(student)}
                    className="btn-detail"
                  >
                    👁️ Xem
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderBySubjectStats = () => {
    const subjects = Object.keys(statistics.bySubject);
    if (subjects.length === 0) {
      return <p className="no-data">Chưa có dữ liệu</p>;
    }

    return (
      <div className="stats-table-container">
        <table className="stats-table">
          <thead>
            <tr>
              <th>Môn Học</th>
              <th>Số Điểm</th>
              <th>Trung Bình</th>
              <th>Cao Nhất</th>
              <th>Thấp Nhất</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => {
              const subj = statistics.bySubject[subject];
              return (
                <tr key={subject}>
                  <td>{subject}</td>
                  <td>{subj.totalGrades || 0}</td>
                  <td className="highlight-avg">
                    {(subj.averageScore || 0).toFixed(2)}
                  </td>
                  <td className="highlight-max">
                    {subj.maxScore || 0}
                  </td>
                  <td className="highlight-min">
                    {subj.minScore || 0}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderStudentDetail = () => {
    if (!selectedStudent) {
      return <p className="no-data">Vui lòng chọn sinh viên</p>;
    }

    let externalGrades = null;
    if (useBlockchain) {
      // Merge blockchain + cache for this student
      externalGrades = mergedBlockchainGrades[selectedStudent.studentId] || [];
    }

    return (
      <div className="student-detail">
        <h3>📊 Chi tiết điểm - {selectedStudent.name} ({selectedStudent.studentId})</h3>
        <GradeList studentId={selectedStudent.studentId} externalGrades={externalGrades} />
        <button onClick={() => setSelectedStudent(null)} className="btn-close" style={{ marginTop: "16px" }}>
          ❌ Đóng
        </button>
      </div>
    );
  };

  // Cache merged grades by studentId (state outside render)
  const [mergedBlockchainGrades, setMergedBlockchainGrades] = useState({});

  // Preload merged grades when toggling blockchain mode or selecting student list
  useEffect(() => {
    const preload = async () => {
      if (!useBlockchain) return;
      // Fetch valid registered subjects
      const subjectsResult = await getAllSubjects();
      const validSubjectNames = new Set(
        subjectsResult.success ? subjectsResult.data.filter(s => s.isActive).map(s => s.subjectName) : []
      );
      
      // For each student in statistics.byStudent fetch merged detail once
      const map = {};
      for (const s of statistics.byStudent) {
        try {
          const [bc, cache] = await Promise.all([
            getGradesFromBlockchain(s.studentId),
            getStudentStatisticsFromCache(s.studentId)
          ]);
          const gradeMap = new Map();
          // Blockchain raw (score stored *10) -> normalize
            if (bc.success && bc.grades?.length) {
              bc.grades.forEach(g => {
                const raw = Number(g.score);
                const normalized = raw > 10 ? raw / 10 : raw;
                // componentScores may not exist on chain directly
                gradeMap.set(g.subject, {
                  subject: g.subject,
                  score: normalized,
                  componentScores: g.componentScores || [],
                  finalExamScore: g.finalExamScore,
                });
              });
            }
          // Cache enrich
          if (cache.success && cache.data?.grades?.length) {
            cache.data.grades.forEach(g => {
              const raw = Number(g.score);
              const normalized = raw > 10 ? raw / 10 : raw;
              if (gradeMap.has(g.subject)) {
                const existing = gradeMap.get(g.subject);
                gradeMap.set(g.subject, {
                  ...existing,
                  componentScores: g.componentScores || existing.componentScores || [],
                  finalExamScore: g.finalExamScore ?? existing.finalExamScore,
                });
              } else {
                gradeMap.set(g.subject, {
                  subject: g.subject,
                  score: normalized,
                  componentScores: g.componentScores || [],
                  finalExamScore: g.finalExamScore,
                });
              }
            });
          }
          // Compute componentAvg & finalExam backfill
          const merged = Array.from(gradeMap.values())
            .filter(gr => validSubjectNames.has(gr.subject)) // Chỉ giữ môn đã đăng ký
            .map(gr => {
            let componentAvg = null;
            if (gr.componentScores?.length) {
              const sum = gr.componentScores.reduce((a,c)=>a+Number(c.score||0),0);
              componentAvg = sum / gr.componentScores.length;
            }
            let finalExam = null;
            if (gr.finalExamScore !== undefined && gr.finalExamScore !== null) {
              // Normalize/cap stored final exam to 0-10
              finalExam = Math.min(10, Math.max(0, Number(gr.finalExamScore)));
            } else if (componentAvg !== null) {
              // Back-calculate from score and component average, then clamp to [0,10]
              finalExam = (gr.score - componentAvg * 0.3) / 0.7;
              finalExam = Math.min(10, Math.max(0, finalExam));
            }
            return { ...gr, componentAvg, finalExam };
          });
          map[s.studentId] = merged;
        } catch (_e) {}
      }
      setMergedBlockchainGrades(map);
    };
    preload();
  }, [useBlockchain, statistics.byStudent]);

  return (
    <div className="grade-statistics">
      <h2>📈 Thống Kê Điểm Số</h2>

      {loading && <div className="loading">⏳ Đang tải...</div>}

      {!loading && (
        <div>
          <div className="filter-section" style={{ marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", justifyContent: "space-between", flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>Nguồn dữ liệu</h3>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <label className="toggle-label">Database</label>
                <input
                  type="checkbox"
                  checked={useBlockchain}
                  onChange={(e) => setUseBlockchain(e.target.checked)}
                  title="Bật để dùng Blockchain"
                />
                <label className="toggle-label">Blockchain</label>
              </div>
            </div>
          </div>
          <div className="stats-tabs">
            <button
              className={`tab-btn ${activeTab === "overall" ? "active" : ""}`}
              onClick={() => setActiveTab("overall")}
            >
              Tổng Thể
            </button>
            <button
              className={`tab-btn ${activeTab === "byStudent" ? "active" : ""}`}
              onClick={() => setActiveTab("byStudent")}
            >
              Theo Sinh Viên
            </button>
            <button
              className={`tab-btn ${activeTab === "bySubject" ? "active" : ""}`}
              onClick={() => setActiveTab("bySubject")}
            >
              Theo Môn Học
            </button>
          </div>

          <div className="stats-content">
            {activeTab === "overall" && renderOverallStats()}
            {activeTab === "byStudent" && !selectedStudent && renderByStudentStats()}
            {activeTab === "byStudent" && selectedStudent && renderStudentDetail()}
            {activeTab === "bySubject" && renderBySubjectStats()}
          </div>
        </div>
      )}
    </div>
  );
}

export default GradeStatistics;
