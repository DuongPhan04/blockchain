import React, { useState, useEffect } from "react";
import { getGradesFromBlockchain } from "../services/web3Service";
import { getStudentStatisticsFromCache, getAllSubjects } from "../services/authService";

function BlockchainGradeViewer() {
  const [studentId, setStudentId] = useState("");
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [user, setUser] = useState(null);
  const [subjectsMap, setSubjectsMap] = useState(new Map());

  // Lấy thông tin user từ localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      const userData = JSON.parse(savedUser);
      loadSubjects();
      // Nếu là sinh viên, tự động set studentId và load điểm
      if (userData.role === "student" && userData.studentId) {
        setStudentId(userData.studentId);
        loadBlockchainGrades(userData.studentId);
      }
    }
  }, []);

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

  const loadBlockchainGrades = async (id) => {
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      // Load từ cả blockchain, cache và danh sách môn học hợp lệ
      const [blockchainResult, cacheResult, subjectsResult] = await Promise.all([
        getGradesFromBlockchain(id),
        getStudentStatisticsFromCache(id),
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

      // Lấy danh sách môn học đã đăng ký
      const validSubjectNames = new Set(
        subjectsResult.success ? subjectsResult.data.filter(s => s.isActive).map(s => s.subjectName) : []
      );

      const gradeMap = new Map(); // Dùng Map để loại bỏ trùng lặp (key: subject)

      // 1. Thêm điểm từ blockchain
      if (blockchainResult.success && blockchainResult.grades.length > 0) {
        blockchainResult.grades.forEach(g => {
          // Chỉ lấy môn đã đăng ký
          if (!validSubjectNames.has(g.subject)) return;

          const subjectInfo = subjectsMapLocal.get(g.subject.toLowerCase()) || {};
          
          // Convert BigInt to number first
          const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
          
          // Tính điểm thành phần trung bình
          let componentAvg = null;
          if (g.componentScores && g.componentScores.length > 0) {
            const sum = g.componentScores.reduce((acc, c) => {
              const cScore = typeof c.score === 'bigint' ? Number(c.score) : Number(c.score || 0);
              return acc + cScore;
            }, 0);
            componentAvg = sum / g.componentScores.length;
          }
          
          // Normalize score from blockchain (0-100) to 0-10 scale
          const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
          
          gradeMap.set(g.subject, {
            subject: g.subject,
            subjectCode: subjectInfo.code || "N/A",
            credits: subjectInfo.credits || 0,
            score: normalizedScore,
            componentScores: g.componentScores || [],
            finalExamScore: g.finalExamScore,
            componentAvg: componentAvg,
            finalExam: g.finalExamScore != null ? Math.min(Number(g.finalExamScore), 10) : null
          });
        });
      }

      // 2. Trộn thêm dữ liệu từ cache (bổ sung ĐTP/ĐCK nếu blockchain thiếu)
      if (cacheResult.success && cacheResult.data?.grades?.length > 0) {
        cacheResult.data.grades.forEach(g => {
          // Chỉ lấy môn đã đăng ký
          if (!validSubjectNames.has(g.subject)) return;

          const subjectKey = g.subject;
          const subjectInfo = subjectsMapLocal.get(g.subject.toLowerCase()) || {};

          // Tính điểm thành phần trung bình từ cache
          let componentAvg = null;
          if (g.componentScores && g.componentScores.length > 0) {
            const sum = g.componentScores.reduce((acc, c) => acc + Number(c.score || 0), 0);
            componentAvg = sum / g.componentScores.length;
          }

          if (gradeMap.has(subjectKey)) {
            // Đã có từ blockchain -> bổ sung thông tin chi tiết từ cache
            const existing = gradeMap.get(subjectKey);
            gradeMap.set(subjectKey, {
              ...existing,
              componentScores: g.componentScores || existing.componentScores || [],
              finalExamScore: g.finalExamScore ?? existing.finalExamScore,
              componentAvg: componentAvg ?? existing.componentAvg,
              // Cache có thể lưu thang 10, cap ở 10
              finalExam: g.finalExamScore != null ? Math.min(Number(g.finalExamScore), 10) : existing.finalExam
            });
          } else {
            // Chưa có -> thêm mới từ cache
            // Convert BigInt if needed
            const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
            const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
            
            gradeMap.set(subjectKey, {
              subject: g.subject,
              subjectCode: subjectInfo.code || "N/A",
              credits: subjectInfo.credits || 0,
              score: normalizedScore,
              componentScores: g.componentScores || [],
              finalExamScore: g.finalExamScore,
              componentAvg: componentAvg,
              // Cap ở 10 để tránh lỗi hiển thị
              finalExam: g.finalExamScore != null ? Math.min(Number(g.finalExamScore), 10) : null
            });
          }
        });
      }

      // Convert Map về Array
      const mergedGrades = Array.from(gradeMap.values());

      if (mergedGrades.length > 0) {
        setGrades(mergedGrades);
      } else {
        setGrades([]);
        setMessage({
          type: "info",
          text: "Không tìm thấy điểm. Vui lòng liên hệ giáo viên để thêm điểm.",
        });
      }
    } catch (error) {
      console.error("Error loading grades:", error);
      console.error("Error details:", error.message, error.stack);
      setGrades([]);
      setMessage({
        type: "error",
        text: `Có lỗi xảy ra khi tải điểm: ${error.message}. Vui lòng thử lại.`,
      });
    }
    setLoading(false);
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!studentId.trim()) {
      setMessage({ type: "error", text: "Vui lòng nhập mã sinh viên!" });
      return;
    }

    loadBlockchainGrades(studentId);
  };

  return (
    <div className="blockchain-grade-viewer">
      <h2>Xem điểm từ Blockchain</h2>

      {user && user.role === "student" ? (
        // Sinh viên xem điểm của chính mình
        <div>
          <p className="info">Điểm của bạn (Mã SV: {studentId})</p>
          <button onClick={() => loadBlockchainGrades(studentId)} disabled={loading} className="refresh-btn">
            🔄 Làm mới
          </button>
        </div>
      ) : (
        // Giáo viên nhập mã sinh viên để tìm kiếm
        <form onSubmit={handleSearch}>
          <div className="form-group">
            <label>Mã sinh viên:</label>
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Nhập mã sinh viên"
              required
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Đang tìm..." : "Tìm kiếm"}
          </button>
        </form>
      )}

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {grades.length > 0 && (
        <div className="grades-result">
          <h3 style={{ color: "#1e3c72", marginBottom: "20px" }}>
            📋 Bảng điểm blockchain ({grades.length} môn)
          </h3>

          {/* Bảng điểm chi tiết */}
          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              background: "white",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              fontSize: "14px",
              borderRadius: "8px",
              overflow: "hidden"
            }}>
              <thead>
                <tr style={{ background: "#1e3c72", color: "white" }}>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "50px" }}>STT</th>
                  <th style={{ padding: "12px 8px", textAlign: "left", border: "1px solid #ddd", minWidth: "150px" }}>Môn học</th>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px" }}>Mã môn</th>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "70px" }}>Tín chỉ</th>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "90px" }}>ĐTP</th>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "90px" }}>ĐCK</th>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px", background: "#2a5298" }}>Điểm TK</th>
                  <th style={{ padding: "12px 8px", textAlign: "center", border: "1px solid #ddd", minWidth: "100px" }}>Xếp loại</th>
                </tr>
              </thead>
              <tbody>
                {grades.map((grade, index) => {
                  const isEven = index % 2 === 0;
                  const score = Number(grade.score);
                  const gradeColor = score >= 8 ? '#22c55e' : 
                                   score >= 6.5 ? '#3b82f6' :
                                   score >= 5 ? '#f59e0b' : '#ef4444';
                  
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
                        {grade.subjectCode}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", fontWeight: "600" }}>
                        {grade.credits}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#6366f1" }}>
                        {grade.componentAvg !== null && grade.componentAvg !== undefined ? grade.componentAvg.toFixed(2) : "-"}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#f59e0b" }}>
                        {grade.finalExam !== null && grade.finalExam !== undefined ? grade.finalExam.toFixed(2) : "-"}
                      </td>
                      <td style={{ 
                        padding: "10px 8px", 
                        textAlign: "center", 
                        border: "1px solid #e2e8f0",
                        background: isEven ? "#f0f9ff" : "#fafafa",
                        fontWeight: "bold",
                        fontSize: "16px",
                        color: gradeColor
                      }}>
                        {score.toFixed(2)}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0" }}>
                        <span style={{
                          padding: "4px 12px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: "600",
                          background: score >= 8.5 ? '#dcfce7' :
                                    score >= 7 ? '#dbeafe' :
                                    score >= 5.5 ? '#fef3c7' : '#fee2e2',
                          color: score >= 8.5 ? '#166534' :
                                score >= 7 ? '#1e40af' :
                                score >= 5.5 ? '#92400e' : '#991b1b'
                        }}>
                          {score >= 8.5 ? 'Giỏi' :
                           score >= 7 ? 'Khá' :
                           score >= 5.5 ? 'TB' :
                           score >= 4 ? 'Yếu' : 'Kém'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default BlockchainGradeViewer;
