import React, { useState, useEffect } from "react";
import { getStudentStatisticsFromCache, getAllSubjects } from "../services/authService";
import { getGradesFromBlockchain } from "../services/web3Service";

function StudentStatistics() {
  const [user, setUser] = useState(null);
  const [grades, setGrades] = useState([]);
  const [filteredGrades, setFilteredGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [subjectsMap, setSubjectsMap] = useState(new Map());
  
  // Filters
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  
  // Lists for dropdowns
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      setUser(userData);
      if (userData.studentId) {
        // Load subjects FIRST, then grades
        loadSubjects().then(() => {
          loadGrades(userData.studentId);
        });
      }
    }
  }, []);

  useEffect(() => {
    filterGrades();
  }, [selectedYear, selectedSemester, selectedSubject, grades]);

  const loadSubjects = async () => {
    const result = await getAllSubjects();
    if (result.success) {
      const map = new Map();
      result.data.forEach(subject => {
        map.set(subject.subjectName.toLowerCase(), {
          code: subject.subjectCode,
          credits: subject.credits,
          coefficient: subject.coefficient
        });
      });
      setSubjectsMap(map);
    }
  };

  const loadGrades = async (studentId) => {
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      // Load blockchain, cache và danh sách môn học
      const [blockchainResult, cacheResult, subjectsResult] = await Promise.all([
        getGradesFromBlockchain(studentId),
        getStudentStatisticsFromCache(studentId),
        getAllSubjects()
      ]);

      // Tạo subjectsMap từ kết quả mới nhất
      const subjectsMapLocal = new Map();
      if (subjectsResult.success) {
        subjectsResult.data.forEach(subject => {
          subjectsMapLocal.set(subject.subjectName.toLowerCase(), {
            code: subject.subjectCode,
            credits: subject.credits,
            coefficient: subject.coefficient
          });
        });
      }

      // Lấy danh sách môn học hợp lệ
      const validSubjectNames = new Set(
        subjectsResult.success ? subjectsResult.data.filter(s => s.isActive).map(s => s.subjectName) : []
      );

      const gradeMap = new Map();
      
      // Thêm điểm từ blockchain
      if (blockchainResult.success && blockchainResult.grades.length > 0) {
        blockchainResult.grades.forEach(g => {
          // Chỉ lấy môn đã đăng ký
          if (!validSubjectNames.has(g.subject)) return;

          const subjectInfo = subjectsMapLocal.get(g.subject.toLowerCase()) || {};
          // Convert BigInt to Number first, then normalize
          const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
          const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
          
          gradeMap.set(g.subject, {
            subject: g.subject,
            subjectCode: subjectInfo.code || "N/A",
            credits: subjectInfo.credits || 0,
            score: normalizedScore,
            academicYear: "2024-2025",
            semester: "1",
            source: "blockchain",
            componentScores: g.componentScores || [],
            finalExamScore: g.finalExamScore,
            componentAvg: g.componentScores && g.componentScores.length > 0 
              ? g.componentScores.reduce((sum, c) => {
                  const cScore = typeof c.score === 'bigint' ? Number(c.score) : Number(c.score || 0);
                  return sum + cScore;
                }, 0) / g.componentScores.length
              : null,
            finalExam: g.finalExamScore != null ? Math.min(Number(g.finalExamScore), 10) : null
          });
        });
      }

      // Merge với cache
      if (cacheResult.success && cacheResult.data?.grades) {
        cacheResult.data.grades.forEach(g => {
          // Chễ lấy môn đã đăng ký
          if (!validSubjectNames.has(g.subject)) return;

          if (!gradeMap.has(g.subject)) {
            const subjectInfo = subjectsMapLocal.get(g.subject.toLowerCase()) || {};
            // Convert BigInt to Number first, then normalize
            const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
            const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
            
            gradeMap.set(g.subject, {
              subject: g.subject,
              subjectCode: subjectInfo.code || "N/A",
              credits: subjectInfo.credits || 0,
              score: normalizedScore,
              academicYear: g.academicYear || "2024-2025",
              semester: g.semester || "1",
              source: "cache",
              componentScores: g.componentScores || [],
              finalExamScore: g.finalExamScore,
              componentAvg: g.componentScores && g.componentScores.length > 0 
                ? g.componentScores.reduce((sum, c) => sum + Number(c.score || 0), 0) / g.componentScores.length
                : null,
              finalExam: g.finalExamScore != null ? Math.min(Number(g.finalExamScore), 10) : null
            });
          } else {
            // Bổ sung thông tin chi tiết từ cache
            const existing = gradeMap.get(g.subject);
            gradeMap.set(g.subject, {
              ...existing,
              componentScores: g.componentScores || existing.componentScores || [],
              finalExamScore: g.finalExamScore ?? existing.finalExamScore,
              componentAvg: g.componentScores && g.componentScores.length > 0 
                ? g.componentScores.reduce((sum, c) => sum + Number(c.score || 0), 0) / g.componentScores.length
                : existing.componentAvg,
              finalExam: g.finalExamScore != null ? Math.min(Number(g.finalExamScore), 10) : existing.finalExam
            });
          }
        });
      }

      const uniqueGrades = Array.from(gradeMap.values());

      if (uniqueGrades.length > 0) {
        setGrades(uniqueGrades);
        setFilteredGrades(uniqueGrades);
        
        // Extract unique values for filters
        const uniqueYears = [...new Set(uniqueGrades.map(g => g.academicYear))].sort();
        const uniqueSemesters = [...new Set(uniqueGrades.map(g => g.semester))].sort();
        const uniqueSubjects = [...new Set(uniqueGrades.map(g => g.subject))].sort();
        
        setYears(uniqueYears);
        setSemesters(uniqueSemesters);
        setSubjects(uniqueSubjects);
        
        setMessage({
          type: "success",
          text: `Tìm thấy ${uniqueGrades.length} môn học!`
        });
      } else {
        setMessage({
          type: "info",
          text: "Chưa có dữ liệu điểm."
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: `Lỗi: ${error.message}`
      });
    }

    setLoading(false);
  };

  const filterGrades = () => {
    let filtered = [...grades];

    if (selectedYear) {
      filtered = filtered.filter(g => g.academicYear === selectedYear);
    }
    if (selectedSemester) {
      filtered = filtered.filter(g => g.semester === selectedSemester);
    }
    if (selectedSubject) {
      filtered = filtered.filter(g => g.subject === selectedSubject);
    }

    setFilteredGrades(filtered);
  };

  const calculateStats = (gradesList) => {
    if (gradesList.length === 0) return { avg: 0, max: 0, min: 0, count: 0 };
    
    const scores = gradesList.map(g => g.score);
    const sum = scores.reduce((a, b) => a + b, 0);
    
    return {
      avg: (sum / scores.length).toFixed(2),
      max: Math.max(...scores),
      min: Math.min(...scores),
      count: scores.length
    };
  };

  const clearFilters = () => {
    setSelectedYear("");
    setSelectedSemester("");
    setSelectedSubject("");
  };

  const stats = calculateStats(filteredGrades);

  if (loading) {
    return <div className="loading">Đang tải dữ liệu...</div>;
  }

  return (
    <div className="student-statistics">
      <h2>📊 Thống kê điểm chi tiết</h2>

      {user && (
        <div className="student-info">
          <p><strong>Sinh viên:</strong> {user.fullName} ({user.studentId})</p>
        </div>
      )}

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {grades.length > 0 && (
        <>
          {/* Bộ lọc */}
          <div className="filters-section">
            <h3>🔍 Bộ lọc</h3>
            <div className="filters-grid">
              <div className="filter-group">
                <label>Năm học:</label>
                <select 
                  value={selectedYear} 
                  onChange={(e) => setSelectedYear(e.target.value)}
                >
                  <option value="">-- Tất cả --</option>
                  {years.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label>Học kỳ:</label>
                <select 
                  value={selectedSemester} 
                  onChange={(e) => setSelectedSemester(e.target.value)}
                >
                  <option value="">-- Tất cả --</option>
                  {semesters.map(sem => (
                    <option key={sem} value={sem}>Học kỳ {sem}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label>Môn học:</label>
                <select 
                  value={selectedSubject} 
                  onChange={(e) => setSelectedSubject(e.target.value)}
                >
                  <option value="">-- Tất cả --</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <button onClick={clearFilters} className="btn-clear">
                  🔄 Xóa bộ lọc
                </button>
              </div>
            </div>

            {(selectedYear || selectedSemester || selectedSubject) && (
              <div className="active-filters">
                <strong>Đang lọc:</strong>
                {selectedYear && <span className="filter-tag">📅 {selectedYear}</span>}
                {selectedSemester && <span className="filter-tag">📚 Học kỳ {selectedSemester}</span>}
                {selectedSubject && <span className="filter-tag">📖 {selectedSubject}</span>}
              </div>
            )}
          </div>

          {/* Thống kê sau khi lọc */}
          <div className="stats-summary">
            <div className="stat-box">
              <div className="stat-value">{stats.count}</div>
              <div className="stat-label">Môn học</div>
            </div>
            <div className="stat-box highlight">
              <div className="stat-value">{stats.avg}</div>
              <div className="stat-label">Trung bình</div>
            </div>
            <div className="stat-box success">
              <div className="stat-value">{stats.max}</div>
              <div className="stat-label">Cao nhất</div>
            </div>
            <div className="stat-box warning">
              <div className="stat-value">{stats.min}</div>
              <div className="stat-label">Thấp nhất</div>
            </div>
          </div>

          {/* Bảng điểm */}
          <div className="grades-table-section">
            <h3>📋 Bảng điểm tổng hợp ({filteredGrades.length} môn)</h3>
            {filteredGrades.length > 0 ? (
              <div style={{ overflowX: "auto" }}>
                <table className="grades-table" style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  background: "white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                  fontSize: "14px"
                }}>
                  <thead>
                    <tr style={{ background: "#1e3c72", color: "white" }}>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "50px" }}>STT</th>
                      <th style={{ padding: "12px 8px", textAlign: "left", border: "1px solid #ddd", minWidth: "150px" }}>Môn học</th>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "120px" }}>Mã môn</th>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "80px" }}>Tín chỉ</th>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px" }}>ĐTP</th>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px" }}>ĐCK</th>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px", background: "#2a5298" }}>Điểm TK</th>
                      <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px" }}>Xếp loại</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGrades.map((grade, index) => {
                      const isEven = index % 2 === 0;
                      const gradeColor = grade.score >= 8 ? '#22c55e' : 
                                       grade.score >= 6.5 ? '#3b82f6' :
                                       grade.score >= 5 ? '#f59e0b' : '#ef4444';
                      
                      return (
                        <tr key={index} style={{ 
                          background: isEven ? "#f8f9fa" : "white",
                          borderBottom: "1px solid #e2e8f0"
                        }}>
                          <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0" }}>
                            {index + 1}
                          </td>
                          <td style={{ padding: "10px 8px", textAlign: "left", border: "1px solid #e2e8f0" }}>
                            <strong>{grade.subject}</strong>
                          </td>
                          <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#64748b" }}>
                            {grade.subjectCode || "N/A"}
                          </td>
                          <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", fontWeight: "600" }}>
                            {grade.credits || 3}
                          </td>
                          <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#6366f1" }}>
                            {grade.componentAvg ? grade.componentAvg.toFixed(2) : "-"}
                          </td>
                          <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#f59e0b" }}>
                            {grade.finalExam ? grade.finalExam.toFixed(2) : "-"}
                          </td>
                          <td style={{ 
                            padding: "10px 8px", 
                            textAlign: "center", 
                            border: "1px solid #e2e8f0",
                            background: isEven ? "#f0f9ff" : "#fafafa",
                            fontWeight: "bold",
                            fontSize: "15px",
                            color: gradeColor
                          }}>
                            {grade.score.toFixed(2)}
                          </td>
                          <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0" }}>
                            <span style={{
                              padding: "4px 12px",
                              borderRadius: "12px",
                              fontSize: "12px",
                              fontWeight: "600",
                              background: grade.score >= 8.5 ? '#dcfce7' :
                                        grade.score >= 7 ? '#dbeafe' :
                                        grade.score >= 5.5 ? '#fef3c7' : '#fee2e2',
                              color: grade.score >= 8.5 ? '#166534' :
                                    grade.score >= 7 ? '#1e40af' :
                                    grade.score >= 5.5 ? '#92400e' : '#991b1b'
                            }}>
                              {grade.score >= 8.5 ? 'Giỏi' :
                               grade.score >= 7 ? 'Khá' :
                               grade.score >= 5.5 ? 'TB' :
                               grade.score >= 4 ? 'Yếu' : 'Kém'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: "#f1f5f9", fontWeight: "bold" }}>
                      <td colSpan="6" style={{ padding: "12px 8px", textAlign: "right", border: "1px solid #cbd5e0" }}>
                        Điểm trung bình tích lũy:
                      </td>
                      <td style={{ 
                        padding: "12px 8px", 
                        textAlign: "center", 
                        border: "1px solid #cbd5e0",
                        fontSize: "16px",
                        color: "#1e3c72",
                        background: "#e0e7ff"
                      }}>
                        {stats.avg}
                      </td>
                      <td style={{ padding: "12px 8px", border: "1px solid #cbd5e0" }}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="no-data">Không có dữ liệu phù hợp với bộ lọc.</p>
            )}
          </div>
        </>
      )}

      <style jsx="true">{`
        .student-statistics {
          padding: 20px;
        }

        .student-info {
          background: #f5f5f5;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
        }

        .filters-section {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          margin-bottom: 20px;
        }

        .filters-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin-top: 15px;
        }

        .filter-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
          color: #555;
        }

        .filter-group select,
        .filter-group input {
          width: 100%;
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 5px;
          font-size: 1em;
        }

        .btn-clear {
          width: 100%;
          padding: 8px;
          background: #f44336;
          color: white;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          font-size: 1em;
          margin-top: 25px;
        }

        .btn-clear:hover {
          background: #d32f2f;
        }

        .active-filters {
          margin-top: 15px;
          padding: 10px;
          background: #e3f2fd;
          border-radius: 5px;
        }

        .filter-tag {
          display: inline-block;
          background: #2196f3;
          color: white;
          padding: 4px 10px;
          border-radius: 12px;
          margin-left: 5px;
          font-size: 0.9em;
        }

        .stats-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .stat-box {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          text-align: center;
        }

        .stat-box.highlight {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .stat-box.success {
          background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
          color: white;
        }

        .stat-box.warning {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          color: white;
        }

        .stat-value {
          font-size: 2em;
          font-weight: bold;
          margin-bottom: 5px;
        }

        .stat-label {
          font-size: 0.9em;
          opacity: 0.9;
        }

        .grades-table-section {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .grades-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }

        .grades-table th,
        .grades-table td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #ddd;
        }

        .grades-table th {
          background: #f5f5f5;
          font-weight: bold;
        }

        .grades-table tbody tr:hover {
          background: #f9f9f9;
        }

        .grade-label {
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 0.85em;
          font-weight: bold;
          color: white;
        }

        .grade-label.excellent {
          background: #4caf50;
        }

        .grade-label.good {
          background: #2196f3;
        }

        .grade-label.average {
          background: #ff9800;
        }

        .grade-label.poor {
          background: #f44336;
        }

        .no-data {
          text-align: center;
          padding: 40px;
          color: #999;
          font-style: italic;
        }

        @media (max-width: 768px) {
          .filters-grid {
            grid-template-columns: 1fr;
          }
          
          .stats-summary {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default StudentStatistics;
