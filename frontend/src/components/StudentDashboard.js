import React, { useState, useEffect } from "react";
import { getStudentStatisticsFromCache, getAllSubjects } from "../services/authService";
import { getGradesFromBlockchain } from "../services/web3Service";

function StudentDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      setUser(userData);
      if (userData.studentId) {
        loadDashboard(userData.studentId);
      }
    }
  }, []);

  const loadDashboard = async (studentId) => {
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      // Load từ cả blockchain, cache và danh sách môn học
      const [blockchainResult, cacheResult, subjectsResult] = await Promise.all([
        getGradesFromBlockchain(studentId),
        getStudentStatisticsFromCache(studentId),
        getAllSubjects()
      ]);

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

          // Convert BigInt to Number first, then normalize
          const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
          const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
          
          gradeMap.set(g.subject, {
            subject: g.subject,
            score: normalizedScore
          });
        });
      }

      // Thêm điểm từ cache (nếu chưa có trong blockchain)
      if (cacheResult.success && cacheResult.data?.grades?.length > 0) {
        cacheResult.data.grades.forEach(g => {
          // Chỉ lấy môn đã đăng ký
          if (!validSubjectNames.has(g.subject)) return;

          if (!gradeMap.has(g.subject)) {
            // Convert BigInt to Number first, then normalize
            const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
            const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
            
            gradeMap.set(g.subject, {
              subject: g.subject,
              score: normalizedScore
            });
          }
        });
      }

      const mergedGrades = Array.from(gradeMap.values());

      if (mergedGrades.length > 0) {
        // Tính toán thống kê từ merged grades
        const totalScore = mergedGrades.reduce((sum, g) => sum + g.score, 0);
        const average = totalScore / mergedGrades.length;
        const highest = Math.max(...mergedGrades.map(g => g.score));
        const lowest = Math.min(...mergedGrades.map(g => g.score));

        setStats({
          totalSubjects: mergedGrades.length,
          average: average,
          highest,
          lowest,
          grades: mergedGrades,
          source: "merged"
        });
      } else {
        setMessage({
          type: "info",
          text: "Chưa có dữ liệu điểm. Vui lòng liên hệ giáo viên."
        });
        // Set stats về 0 để hiển thị
        setStats({
          totalSubjects: 0,
          average: 0,
          highest: 0,
          lowest: 0,
          grades: [],
          source: "empty"
        });
      }
    } catch (error) {
      console.error("Error loading dashboard:", error);
      setMessage({
        type: "error",
        text: `Lỗi khi tải dữ liệu: ${error.message}`
      });
      // Set stats về 0 khi có lỗi
      setStats({
        totalSubjects: 0,
        average: 0,
        highest: 0,
        lowest: 0,
        grades: [],
        source: "error"
      });
    }

    setLoading(false);
  };

  const getGradeColor = (score) => {
    if (score >= 8) return "#4caf50"; // Xanh lá
    if (score >= 6.5) return "#2196f3"; // Xanh dương
    if (score >= 5) return "#ff9800"; // Cam
    return "#f44336"; // Đỏ
  };

  const getGradeLabel = (score) => {
    if (score >= 8.5) return "Giỏi";
    if (score >= 7) return "Khá";
    if (score >= 5.5) return "Trung Bình";
    if (score >= 4) return "Yếu";
    return "Kém";
  };

  if (loading) {
    return <div className="loading">Đang tải dữ liệu...</div>;
  }

  return (
    <div className="student-dashboard">
      <div className="dashboard-header">
        <h2>📊 Dashboard - Tổng quan điểm</h2>
        {user && (
          <div className="student-info-card">
            <p><strong>Họ tên:</strong> {user.fullName}</p>
            <p><strong>MSSV:</strong> {user.studentId}</p>
          </div>
        )}
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {stats && (
        <>
          {/* Thẻ thống kê tổng quan */}
          <div className="stats-cards">
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-content">
                <h3>{stats.totalSubjects || stats.grades?.length || 0}</h3>
                <p>Môn học</p>
              </div>
            </div>

            <div className="stat-card highlight">
              <div className="stat-icon">🎯</div>
              <div className="stat-content">
                <h3>{stats.average?.toFixed(2) || "0.00"}</h3>
                <p>Điểm trung bình</p>
                <span className="grade-label" style={{ 
                  backgroundColor: getGradeColor(stats.average || 0),
                  color: 'white',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '0.85em'
                }}>
                  {getGradeLabel(stats.average || 0)}
                </span>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">⬆️</div>
              <div className="stat-content">
                <h3>{stats.highest || 0}</h3>
                <p>Điểm cao nhất</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">⬇️</div>
              <div className="stat-content">
                <h3>{stats.lowest || 0}</h3>
                <p>Điểm thấp nhất</p>
              </div>
            </div>
          </div>

          {/* Nguồn dữ liệu */}
          <p className="data-source-info" style={{ 
            fontSize: '0.9em', 
            color: '#666', 
            fontStyle: 'italic',
            marginTop: '10px' 
          }}>
            📊 Nguồn: {stats.source === "blockchain" ? "Blockchain" : "Cache (Blockchain đã reset)"}
          </p>

          {/* Biểu đồ điểm theo môn */}
          {stats.grades && stats.grades.length > 0 && (
            <div className="grades-chart">
              <h3>📈 Biểu đồ điểm theo môn học</h3>
              <div className="chart-container">
                {stats.grades.map((grade, index) => (
                  <div key={index} className="chart-bar">
                    <div 
                      className="bar" 
                      style={{ 
                        height: `${(grade.score / 10) * 100}%`,
                        backgroundColor: getGradeColor(grade.score)
                      }}
                    >
                      <span className="bar-value">{grade.score}</span>
                    </div>
                    <div className="bar-label">{grade.subject}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bảng điểm chi tiết */}
          {stats.grades && stats.grades.length > 0 && (
            <div className="detailed-grades">
              <h3>📋 Bảng điểm chi tiết</h3>
              <table>
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Môn học</th>
                    <th>Điểm số</th>
                    <th>Xếp loại</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.grades.map((grade, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{grade.subject}</td>
                      <td>
                        <strong style={{ color: getGradeColor(grade.score) }}>
                          {grade.score}
                        </strong>
                      </td>
                      <td>
                        <span className="grade-badge" style={{ 
                          backgroundColor: getGradeColor(grade.score),
                          color: 'white',
                          padding: '4px 12px',
                          borderRadius: '12px',
                          fontSize: '0.9em'
                        }}>
                          {getGradeLabel(grade.score)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <style jsx="true">{`
        .student-dashboard {
          padding: 20px;
        }

        .dashboard-header {
          margin-bottom: 30px;
        }

        .student-info-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 15px 20px;
          border-radius: 10px;
          margin-top: 10px;
        }

        .student-info-card p {
          margin: 5px 0;
        }

        .stats-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 30px;
        }

        .stat-card {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          display: flex;
          align-items: center;
          gap: 15px;
          transition: transform 0.2s;
        }

        .stat-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }

        .stat-card.highlight {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .stat-card.success {
          background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
          color: white;
        }

        .stat-card.warning {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          color: white;
        }

        .stat-icon {
          font-size: 2.5em;
        }

        .stat-content h3 {
          margin: 0 0 5px 0;
          font-size: 2em;
        }

        .stat-content p {
          margin: 0;
          opacity: 0.9;
        }

        .grades-chart {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          margin-bottom: 30px;
        }

        .chart-container {
          display: flex;
          justify-content: space-around;
          align-items: flex-end;
          height: 300px;
          padding: 20px 0;
          border-bottom: 2px solid #ddd;
        }

        .chart-bar {
          display: flex;
          flex-direction: column;
          align-items: center;
          flex: 1;
          max-width: 100px;
        }

        .bar {
          width: 60px;
          min-height: 20px;
          border-radius: 5px 5px 0 0;
          position: relative;
          transition: all 0.3s ease;
        }

        .bar:hover {
          opacity: 0.8;
          transform: scaleY(1.05);
        }

        .bar-value {
          position: absolute;
          top: -25px;
          left: 50%;
          transform: translateX(-50%);
          font-weight: bold;
          color: #333;
        }

        .bar-label {
          margin-top: 10px;
          font-size: 0.85em;
          text-align: center;
          word-wrap: break-word;
        }

        .detailed-grades {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .detailed-grades table {
          width: 100%;
          border-collapse: collapse;
        }

        .detailed-grades th,
        .detailed-grades td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #ddd;
        }

        .detailed-grades th {
          background: #f5f5f5;
          font-weight: bold;
        }

        .detailed-grades tbody tr:hover {
          background: #f9f9f9;
        }

        @media (max-width: 768px) {
          .stats-cards {
            grid-template-columns: 1fr;
          }

          .chart-container {
            overflow-x: auto;
          }

          .bar {
            width: 40px;
          }
        }
      `}</style>
    </div>
  );
}

export default StudentDashboard;
