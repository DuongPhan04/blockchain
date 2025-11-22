import React, { useState, useEffect } from "react";
import { createAppeal, getAllAppeals, deleteAppeal, getAllSubjects } from "../services/authService";
import { getGradesFromBlockchain } from "../services/web3Service";
import { getStudentStatisticsFromCache } from "../services/authService";

function StudentAppeal() {
  const [appeals, setAppeals] = useState([]);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [user, setUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    subject: "",
    gradeType: "total",
    componentIndex: null,
    originalScore: "",
    reason: "",
    gradeIndex: 0,
    academicYear: "",
    semester: "1",
  });

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      setUser(userData);
      if (userData.role === "student" && userData.studentId) {
        loadAppeals();
        loadGrades(userData.studentId);
      }
    }
  }, []);

  const loadAppeals = async () => {
    const result = await getAllAppeals();
    if (result.success) {
      setAppeals(result.data);
    }
  };

  const loadGrades = async (studentId) => {
    // Load từ cả blockchain, cache và danh sách môn học đã đăng ký
    const [blockchainResult, cacheResult, subjectsResult] = await Promise.all([
      getGradesFromBlockchain(studentId),
      getStudentStatisticsFromCache(studentId),
      getAllSubjects()
    ]);

    // Lấy danh sách môn học hợp lệ (đã đăng ký)
    const validSubjectNames = new Set(
      subjectsResult.success ? subjectsResult.data.filter(s => s.isActive).map(s => s.subjectName) : []
    );

    const gradeMap = new Map(); // Key: subject name (không có index để tránh trùng lặp)

    // Thêm điểm từ blockchain
    if (blockchainResult.success && blockchainResult.grades.length > 0) {
      blockchainResult.grades.forEach((g, index) => {
        // Chỉ lấy môn đã đăng ký
        if (!validSubjectNames.has(g.subject)) return;

        if (!gradeMap.has(g.subject)) {
          // Convert BigInt to Number first, then normalize
          const scoreNum = typeof g.score === 'bigint' ? Number(g.score) : Number(g.score || 0);
          const normalizedScore = scoreNum > 10 ? scoreNum / 10 : scoreNum;
          
          gradeMap.set(g.subject, {
            subject: g.subject,
            score: normalizedScore,
            componentScores: g.componentScores || [],
            finalExamScore: g.finalExamScore,
            score: normalizedScore,
            componentScores: g.componentScores || [],
            finalExamScore: g.finalExamScore,
            index: index,
            source: "blockchain"
          });
        }
      });
    }

    // Merge với cache (bổ sung thông tin thiếu)
    if (cacheResult.success && cacheResult.data?.grades?.length > 0) {
      cacheResult.data.grades.forEach((g, index) => {
        // Chỉ lấy môn đã đăng ký
        if (!validSubjectNames.has(g.subject)) return;

        if (gradeMap.has(g.subject)) {
          // Merge component data from cache if not in blockchain
          const existing = gradeMap.get(g.subject);
          gradeMap.set(g.subject, {
            ...existing,
            componentScores: g.componentScores || existing.componentScores || [],
            finalExamScore: g.finalExamScore ?? existing.finalExamScore
          });
        } else {
          // Thêm mới nếu chưa có từ blockchain
          gradeMap.set(g.subject, {
            subject: g.subject,
            score: g.score,
            componentScores: g.componentScores || [],
            finalExamScore: g.finalExamScore,
            index: index,
            source: "cache"
          });
        }
      });
    }

    setGrades(Array.from(gradeMap.values()));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Khi chọn môn học, tự động điền điểm gốc
    if (name === "subject") {
      const selectedGrade = grades.find(g => g.subject === value);
      if (selectedGrade) {
        setFormData({
          ...formData,
          subject: selectedGrade.subject,
          originalScore: selectedGrade.score,
          gradeIndex: selectedGrade.index,
          gradeType: "total",
          componentIndex: null,
        });
      }
    } else if (name === "gradeType") {
      // Reset originalScore and componentIndex when changing grade type
      setFormData({ 
        ...formData, 
        gradeType: value,
        componentIndex: null,
        originalScore: ""
      });
    } else if (name === "componentIndex") {
      // Update score when selecting a component
      const selectedGrade = grades.find(g => g.subject === formData.subject);
      if (selectedGrade && selectedGrade.componentScores && selectedGrade.componentScores[value]) {
        setFormData({
          ...formData,
          componentIndex: Number(value),
          originalScore: selectedGrade.componentScores[value].score
        });
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    const result = await createAppeal({
      subject: formData.subject,
      gradeType: formData.gradeType,
      componentIndex: formData.componentIndex,
      originalScore: Number(formData.originalScore),
      reason: formData.reason,
      gradeIndex: Number(formData.gradeIndex),
      academicYear: formData.academicYear,
      semester: Number(formData.semester),
    });

    if (result.success) {
      setMessage({ type: "success", text: "Gửi yêu cầu phúc khảo thành công!" });
      setFormData({
        subject: "",
        gradeType: "total",
        componentIndex: null,
        originalScore: "",
        reason: "",
        gradeIndex: 0,
        academicYear: "",
        semester: "1",
      });
      setShowForm(false);
      loadAppeals();
    } else {
      setMessage({ type: "error", text: result.error });
    }
    setLoading(false);
  };

  const handleDelete = async (appealId) => {
    if (!window.confirm("Bạn có chắc muốn xóa yêu cầu phúc khảo này?")) {
      return;
    }

    const result = await deleteAppeal(appealId);
    if (result.success) {
      setMessage({ type: "success", text: "Đã xóa yêu cầu phúc khảo" });
      loadAppeals();
    } else {
      setMessage({ type: "error", text: result.error });
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: { bg: "#fef3c7", color: "#92400e", text: "Chờ duyệt" },
      approved: { bg: "#d1fae5", color: "#065f46", text: "Đã duyệt" },
      rejected: { bg: "#fee2e2", color: "#991b1b", text: "Từ chối" },
    };
    const style = styles[status] || styles.pending;
    return (
      <span
        style={{
          padding: "4px 12px",
          borderRadius: "12px",
          backgroundColor: style.bg,
          color: style.color,
          fontSize: "0.85em",
          fontWeight: "600",
        }}
      >
        {style.text}
      </span>
    );
  };

  return (
    <div className="student-appeal">
      <h2>📝 Phúc khảo điểm</h2>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <div style={{ marginBottom: "20px" }}>
        <button 
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: "10px 20px",
            backgroundColor: "#2a5298",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "1em",
          }}
        >
          {showForm ? "❌ Đóng form" : "➕ Gửi yêu cầu phúc khảo"}
        </button>
      </div>

      {showForm && (
        <div className="appeal-form" style={{ 
          backgroundColor: "#f8fafc", 
          padding: "20px", 
          borderRadius: "12px",
          marginBottom: "20px" 
        }}>
          <h3>Gửi yêu cầu phúc khảo</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Chọn môn học:</label>
              <select
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
              >
                <option value="">-- Chọn môn cần phúc khảo --</option>
                {grades.map((grade, index) => (
                  <option key={index} value={grade.subject}>
                    {grade.subject} - Điểm: {grade.score}
                  </option>
                ))}
              </select>
            </div>

            {formData.subject && (
              <>
                <div className="form-group">
                  <label>Loại điểm phúc khảo:</label>
                  <select
                    name="gradeType"
                    value={formData.gradeType}
                    onChange={handleChange}
                    required
                  >
                    <option value="total">Điểm tổng kết</option>
                    <option value="component">Điểm thành phần (ĐTP)</option>
                    <option value="final">Điểm cuối kỳ (ĐCK)</option>
                  </select>
                </div>

                {formData.gradeType === "component" && (() => {
                  const selectedGrade = grades.find(g => g.subject === formData.subject);
                  const components = selectedGrade?.componentScores || [];
                  
                  return components.length > 0 ? (
                    <div className="form-group">
                      <label>Chọn điểm thành phần:</label>
                      <select
                        name="componentIndex"
                        value={formData.componentIndex ?? ""}
                        onChange={handleChange}
                        required
                      >
                        <option value="">-- Chọn điểm thành phần --</option>
                        {components.map((comp, idx) => (
                          <option key={idx} value={idx}>
                            {comp.name}: {comp.score} điểm
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <p style={{ color: "#dc2626", fontSize: "0.9em" }}>
                      Môn này chưa có điểm thành phần để phúc khảo
                    </p>
                  );
                })()}

                {formData.gradeType === "final" && (() => {
                  const selectedGrade = grades.find(g => g.subject === formData.subject);
                  const finalScore = selectedGrade?.finalExamScore;
                  
                  if (finalScore !== null && finalScore !== undefined) {
                    // Auto-set the original score for final exam
                    if (formData.originalScore === "" || formData.originalScore !== finalScore) {
                      setTimeout(() => {
                        setFormData(prev => ({ ...prev, originalScore: finalScore }));
                      }, 0);
                    }
                  } else {
                    return (
                      <p style={{ color: "#dc2626", fontSize: "0.9em" }}>
                        Môn này chưa có điểm cuối kỳ để phúc khảo
                      </p>
                    );
                  }
                })()}

                {formData.gradeType === "total" && (() => {
                  const selectedGrade = grades.find(g => g.subject === formData.subject);
                  if (selectedGrade && formData.originalScore !== selectedGrade.score) {
                    setTimeout(() => {
                      setFormData(prev => ({ ...prev, originalScore: selectedGrade.score }));
                    }, 0);
                  }
                })()}
              </>
            )}

            <div className="form-group">
              <label>Điểm gốc:</label>
              <input
                type="number"
                value={formData.originalScore}
                disabled
                style={{ backgroundColor: "#e5e7eb" }}
              />
            </div>

            <div className="form-group">
              <label>Năm học:</label>
              <input
                type="text"
                name="academicYear"
                value={formData.academicYear}
                onChange={handleChange}
                placeholder="VD: 2024-2025"
              />
            </div>

            <div className="form-group">
              <label>Học kỳ:</label>
              <select name="semester" value={formData.semester} onChange={handleChange}>
                <option value="1">HK1</option>
                <option value="2">HK2</option>
                <option value="3">HK3</option>
              </select>
            </div>

            <div className="form-group">
              <label>Lý do phúc khảo:</label>
              <textarea
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                required
                rows="4"
                placeholder="Mô tả chi tiết lý do phúc khảo..."
                style={{ resize: "vertical" }}
              />
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Đang gửi..." : "Gửi yêu cầu"}
            </button>
          </form>
        </div>
      )}

      <h3>Danh sách yêu cầu phúc khảo</h3>
      {appeals.length === 0 ? (
        <p style={{ textAlign: "center", color: "#666", padding: "20px" }}>
          Chưa có yêu cầu phúc khảo nào
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Môn học</th>
              <th>Loại điểm</th>
              <th>Điểm gốc</th>
              <th>Điểm phúc khảo</th>
              <th>Trạng thái</th>
              <th>Ngày gửi</th>
              <th>Ghi chú</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {appeals.map((appeal) => {
              const getGradeTypeLabel = (type, componentIndex) => {
                if (type === "component") {
                  return `ĐTP ${componentIndex !== null && componentIndex !== undefined ? `#${componentIndex + 1}` : ''}`;
                } else if (type === "final") {
                  return "ĐCK";
                } else {
                  return "Tổng kết";
                }
              };

              return (
                <tr key={appeal._id}>
                  <td>{appeal.subject}</td>
                  <td>
                    <span style={{
                      padding: "3px 8px",
                      borderRadius: "6px",
                      fontSize: "0.8em",
                      fontWeight: "600",
                      backgroundColor: appeal.gradeType === "total" ? "#dbeafe" : 
                                     appeal.gradeType === "final" ? "#fef3c7" : "#dcfce7",
                      color: appeal.gradeType === "total" ? "#1e40af" : 
                             appeal.gradeType === "final" ? "#92400e" : "#166534"
                    }}>
                      {getGradeTypeLabel(appeal.gradeType, appeal.componentIndex)}
                    </span>
                  </td>
                  <td>{appeal.originalScore}</td>
                  <td>
                    {appeal.appealScore !== null ? (
                      <strong style={{ color: "#059669" }}>{appeal.appealScore}</strong>
                    ) : (
                      <span style={{ color: "#9ca3af" }}>Chưa có</span>
                    )}
                  </td>
                  <td>{getStatusBadge(appeal.status)}</td>
                  <td>{new Date(appeal.createdAt).toLocaleDateString("vi-VN")}</td>
                  <td>
                    {appeal.reviewNote ? (
                      <small style={{ color: "#666" }}>{appeal.reviewNote}</small>
                    ) : (
                      <span style={{ color: "#9ca3af" }}>-</span>
                    )}
                  </td>
                  <td>
                    {appeal.status === "pending" && (
                      <button
                        onClick={() => handleDelete(appeal._id)}
                        style={{
                          padding: "6px 12px",
                          backgroundColor: "#dc2626",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "0.85em",
                        }}
                      >
                        Xóa
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default StudentAppeal;
