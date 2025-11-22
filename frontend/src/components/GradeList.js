import React, { useState, useEffect } from "react";
import { getGradesByStudentId } from "../services/apiService";
import { getAllSubjects } from "../services/authService";

function GradeList({ studentId, externalGrades = null }) {
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [subjectsMap, setSubjectsMap] = useState(new Map());

  useEffect(() => {
    loadSubjects();
  }, []);

  useEffect(() => {
    if (externalGrades) {
      // Dùng dữ liệu truyền vào (đã merge blockchain + cache) thay vì gọi API DB
      setGrades(externalGrades);
      setLoading(false);
      return;
    }
    if (studentId) {
      loadGrades();
    }
  }, [studentId, externalGrades]);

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

  const loadGrades = async () => {
    setLoading(true);
    const result = await getGradesByStudentId(studentId);
    if (result.success) {
      // Loại bỏ trùng lặp: chỉ giữ bản ghi mới nhất cho mỗi môn học
      const uniqueGradesMap = new Map();
      result.data.forEach(grade => {
        const key = grade.subject;
        const existing = uniqueGradesMap.get(key);
        
        // Nếu chưa có hoặc bản ghi này mới hơn, thì cập nhật
        if (!existing || new Date(grade.date) > new Date(existing.date)) {
          uniqueGradesMap.set(key, grade);
        }
      });
      
      const uniqueGrades = Array.from(uniqueGradesMap.values());
      setGrades(uniqueGrades);
      setError(null);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  // Tính thống kê từ danh sách đã loại trùng (phải gọi hook trước các return sớm)
  const stats = React.useMemo(() => {
    if (grades.length === 0) {
      return { count: 0, avg: "0.00", max: "0.00", min: "0.00" };
    }
    
    const scores = grades.map(g => Number(g.score || g.finalScore || 0));
    return {
      count: grades.length,
      avg: (scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(2),
      max: Math.max(...scores).toFixed(2),
      min: Math.min(...scores).toFixed(2)
    };
  }, [grades]);

  if (!studentId) {
    return <div className="info">Vui lòng nhập mã sinh viên để xem điểm.</div>;
  }

  if (loading) return <div className="loading">Đang tải...</div>;
  if (error) return <div className="error">Lỗi: {error}</div>;

  return (
    <div className="grade-list">
      <h3 style={{ color: "#1e3c72", marginBottom: "20px" }}>
        📊 Bảng điểm chi tiết - MSSV: {studentId}
      </h3>

      {/* Thống kê tổng quan */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", 
        gap: "15px",
        marginBottom: "25px"
      }}>
        <div style={{
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          textAlign: "center",
          boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "12px", opacity: 0.9 }}>SỐ ĐIỂM</div>
          <div style={{ fontSize: "28px", fontWeight: "bold", marginTop: "8px" }}>
            {stats.count}
          </div>
        </div>
        <div style={{
          background: "linear-gradient(135deg, #48bb78 0%, #38a169 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          textAlign: "center",
          boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "12px", opacity: 0.9 }}>TRUNG BÌNH</div>
          <div style={{ fontSize: "28px", fontWeight: "bold", marginTop: "8px" }}>
            {stats.avg}
          </div>
        </div>
        <div style={{
          background: "linear-gradient(135deg, #f6ad55 0%, #ed8936 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          textAlign: "center",
          boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "12px", opacity: 0.9 }}>CAO NHẤT</div>
          <div style={{ fontSize: "28px", fontWeight: "bold", marginTop: "8px" }}>
            {stats.max}
          </div>
        </div>
        <div style={{
          background: "linear-gradient(135deg, #fc8181 0%, #f56565 100%)",
          color: "white",
          padding: "20px",
          borderRadius: "12px",
          textAlign: "center",
          boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
        }}>
          <div style={{ fontSize: "12px", opacity: 0.9 }}>THẤP NHẤT</div>
          <div style={{ fontSize: "28px", fontWeight: "bold", marginTop: "8px" }}>
            {stats.min}
          </div>
        </div>
      </div>

      {grades.length === 0 ? (
        <p style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
          Chưa có điểm nào.
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{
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
                const score = Number(grade.score || grade.finalScore || 0);
                const gradeColor = score >= 8 ? '#22c55e' : 
                                 score >= 6.5 ? '#3b82f6' :
                                 score >= 5 ? '#f59e0b' : '#ef4444';
                
                const subjectInfo = subjectsMap.get((grade.subject || "").toLowerCase()) || {};
                
                // Tính điểm thành phần trung bình và điểm cuối kỳ
                let componentAvg = null;
                let finalExam = null;
                
                if (grade.componentScores && grade.componentScores.length > 0) {
                  const sum = grade.componentScores.reduce((acc, c) => acc + Number(c.score || 0), 0);
                  componentAvg = sum / grade.componentScores.length;
                  
                  // Tính ngược điểm cuối kỳ từ công thức: score = (componentAvg * 0.3) + (finalExam * 0.7)
                  // => finalExam = (score - componentAvg * 0.3) / 0.7
                  finalExam = (score - (componentAvg * 0.3)) / 0.7;
                }
                
                return (
                  <tr key={grade._id} style={{ 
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
                      {subjectInfo.code || "N/A"}
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", fontWeight: "600" }}>
                      {subjectInfo.credits || 3}
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#6366f1" }}>
                      {componentAvg !== null ? componentAvg.toFixed(2) : "-"}
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "center", border: "1px solid #e2e8f0", color: "#f59e0b" }}>
                      {finalExam !== null ? finalExam.toFixed(2) : "-"}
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
      )}
      
      {!externalGrades && (
        <button 
        onClick={loadGrades} 
        style={{
          marginTop: "20px",
          padding: "12px 24px",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontWeight: "600",
          boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
        }}
      >
        🔄 Làm mới
      </button>
      )}
    </div>
  );
}

export default GradeList;
