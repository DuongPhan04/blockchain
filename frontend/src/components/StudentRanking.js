import React, { useState, useEffect } from "react";
import { getBlockchainCacheRanking } from "../services/authService";

function StudentRanking() {
  const [user, setUser] = useState(null);
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });
  
  // Filters
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  
  // User's rank
  const [myRank, setMyRank] = useState(null);
  
  // Available classes
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      setUser(userData);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadRankings();
    }
  }, [user, selectedYear, selectedSemester, selectedClass]);

  const loadRankings = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const filters = {};
      if (selectedYear) filters.academicYear = selectedYear;
      if (selectedSemester) filters.semester = selectedSemester;
      if (selectedClass) filters.className = selectedClass;

      const result = await getBlockchainCacheRanking(filters);
      
      if (result.success && result.data) {
        const rankingData = result.data;
        setRankings(rankingData);
        
        // Extract unique classes for filter
        const uniqueClasses = [...new Set(rankingData.map(r => r.className).filter(Boolean))].sort();
        setClasses(uniqueClasses);
        
        // Tìm vị trí của sinh viên hiện tại
        const myPosition = rankingData.findIndex(r => r.studentId === user.studentId);
        if (myPosition !== -1) {
          setMyRank(rankingData[myPosition]);
        } else {
          setMyRank(null);
        }
        
        setMessage({
          type: "success",
          text: `Tải xếp hạng thành công! Có ${rankingData.length} sinh viên.`
        });
      } else {
        setMessage({
          type: "info",
          text: "Chưa có dữ liệu xếp hạng."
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

  const getRankIcon = (rank) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return rank;
  };

  const getRankClass = (rank) => {
    if (rank === 1) return "gold";
    if (rank === 2) return "silver";
    if (rank === 3) return "bronze";
    return "";
  };

  if (loading) {
    return <div className="loading">Đang tải xếp hạng...</div>;
  }

  return (
    <div className="student-ranking">
      <h2>🏆 Bảng xếp hạng lớp</h2>

      {user && (
        <div className="student-info">
          <p><strong>Sinh viên:</strong> {user.fullName} ({user.studentId})</p>
        </div>
      )}

      {/* Vị trí của sinh viên */}
      {myRank && (
        <div className="my-rank-card">
          <h3>🎯 Vị trí của bạn</h3>
          <div className="rank-info">
            <div className="rank-position">
              <span className="position-label">Hạng</span>
              <span className={`position-value ${getRankClass(myRank.rank)}`}>
                {getRankIcon(myRank.rank)}
              </span>
            </div>
            <div className="rank-stats">
              <div className="rank-stat">
                <span className="stat-label">Điểm TB</span>
                <span className="stat-value">{myRank.averageScore?.toFixed(2)}</span>
              </div>
              <div className="rank-stat">
                <span className="stat-label">Số môn</span>
                <span className="stat-value">{myRank.gradeCount}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {/* Bộ lọc */}
      <div className="filters-section">
        <h3>🔍 Lọc theo</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label>Lớp:</label>
            <select 
              value={selectedClass} 
              onChange={(e) => setSelectedClass(e.target.value)}
            >
              <option value="">-- Tất cả lớp --</option>
              {classes.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Năm học:</label>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="">-- Tất cả --</option>
              <option value="2024-2025">2024-2025</option>
              <option value="2023-2024">2023-2024</option>
              <option value="2022-2023">2022-2023</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Học kỳ:</label>
            <select 
              value={selectedSemester} 
              onChange={(e) => setSelectedSemester(e.target.value)}
            >
              <option value="">-- Tất cả --</option>
              <option value="1">Học kỳ 1</option>
              <option value="2">Học kỳ 2</option>
              <option value="3">Học kỳ hè</option>
            </select>
          </div>

          <div className="filter-group">
            <button 
              onClick={() => {
                setSelectedClass("");
                setSelectedYear("");
                setSelectedSemester("");
              }} 
              className="btn-clear"
            >
              🔄 Xóa bộ lọc
            </button>
          </div>
        </div>
      </div>

      {/* Bảng xếp hạng */}
      {rankings.length > 0 ? (
        <div className="ranking-table-section">
          <h3>📊 Bảng xếp hạng ({rankings.length} sinh viên)</h3>
          <div className="table-responsive">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Hạng</th>
                  <th>MSSV</th>
                  <th>Họ tên</th>
                  <th>Lớp</th>
                  <th>Điểm TB</th>
                  <th>Số môn</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((student, index) => (
                  <tr 
                    key={student.studentId}
                    className={`${student.studentId === user?.studentId ? 'my-row' : ''} ${getRankClass(student.rank)}`}
                  >
                    <td>
                      <span className={`rank-badge ${getRankClass(student.rank)}`}>
                        {getRankIcon(student.rank)}
                      </span>
                    </td>
                    <td>{student.studentId}</td>
                    <td>
                      <strong>{student.studentName || student.studentId}</strong>
                      {student.studentId === user?.studentId && (
                        <span className="you-badge">👤 Bạn</span>
                      )}
                    </td>
                    <td>{student.className || "N/A"}</td>
                    <td>
                      <strong className="score-highlight">
                        {student.averageScore?.toFixed(2)}
                      </strong>
                    </td>
                    <td>{student.gradeCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="no-data">
          <p>Chưa có dữ liệu xếp hạng.</p>
          <p className="hint">Dữ liệu xếp hạng được tính từ điểm trong cache.</p>
        </div>
      )}

      <style jsx="true">{`
        .student-ranking {
          padding: 20px;
        }

        .student-info {
          background: #f5f5f5;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
        }

        .my-rank-card {
          background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
          color: white;
          padding: 25px;
          border-radius: 15px;
          box-shadow: 0 8px 20px rgba(30, 58, 138, 0.3);
          margin-bottom: 30px;
          border: 2px solid rgba(255, 255, 255, 0.2);
        }

        .my-rank-card h3 {
          margin-top: 0;
          margin-bottom: 20px;
          font-size: 1.4em;
          font-weight: 700;
          color: #ffffff;
          text-shadow: 0 2px 8px rgba(0,0,0,0.3);
          letter-spacing: 0.5px;
        }

        .rank-info {
          display: flex;
          gap: 30px;
          align-items: center;
        }

        .rank-position {
          text-align: center;
          background: rgba(255,255,255,0.95);
          padding: 20px;
          border-radius: 10px;
          min-width: 120px;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }

        .position-label {
          display: block;
          font-size: 0.9em;
          margin-bottom: 10px;
          color: #1e3a8a;
          font-weight: 600;
        }

        .position-value {
          display: block;
          font-size: 3em;
          font-weight: bold;
        }

        .rank-stats {
          display: flex;
          gap: 20px;
          flex: 1;
        }

        .rank-stat {
          background: rgba(255,255,255,0.95);
          padding: 15px 20px;
          border-radius: 10px;
          flex: 1;
          text-align: center;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }

        .stat-label {
          display: block;
          font-size: 0.85em;
          margin-bottom: 8px;
          color: #1e3a8a;
          font-weight: 600;
        }

        .stat-value {
          display: block;
          font-size: 2em;
          font-weight: bold;
          color: #3b82f6;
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

        .filter-group select {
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

        .ranking-table-section {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .table-responsive {
          overflow-x: auto;
        }

        .ranking-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }

        .ranking-table th,
        .ranking-table td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #ddd;
        }

        .ranking-table th {
          background: #f5f5f5;
          font-weight: bold;
          position: sticky;
          top: 0;
        }

        .ranking-table tbody tr:hover {
          background: #f9f9f9;
        }

        .ranking-table tr.my-row {
          background: #e3f2fd !important;
          font-weight: bold;
        }

        .ranking-table tr.gold {
          background: #fff9c4;
        }

        .ranking-table tr.silver {
          background: #eceff1;
        }

        .ranking-table tr.bronze {
          background: #ffe0b2;
        }

        .rank-badge {
          display: inline-block;
          padding: 5px 10px;
          border-radius: 20px;
          font-weight: bold;
          min-width: 40px;
          text-align: center;
        }

        .rank-badge.gold {
          background: #ffd700;
          color: #000;
        }

        .rank-badge.silver {
          background: #c0c0c0;
          color: #000;
        }

        .rank-badge.bronze {
          background: #cd7f32;
          color: #fff;
        }

        .you-badge {
          display: inline-block;
          background: #2196f3;
          color: white;
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 0.8em;
          margin-left: 8px;
        }

        .score-highlight {
          color: #667eea;
          font-size: 1.1em;
        }

        .no-data {
          text-align: center;
          padding: 60px 20px;
          background: white;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .no-data p {
          color: #999;
          font-size: 1.1em;
        }

        .hint {
          font-size: 0.9em !important;
          font-style: italic;
          margin-top: 10px;
        }

        @media (max-width: 768px) {
          .rank-info {
            flex-direction: column;
          }

          .rank-stats {
            flex-direction: column;
            width: 100%;
          }

          .filters-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default StudentRanking;
