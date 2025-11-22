import React, { useState, useEffect } from "react";
import { getAllStudents, getAllSubjects, createGrade } from "../services/authService";

function AddGradeComponent() {
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [formData, setFormData] = useState({
    studentId: "",
    subjectCode: "",
    componentScores: []
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [studentsResult, subjectsResult] = await Promise.all([
      getAllStudents(),
      getAllSubjects()
    ]);

    if (studentsResult.success) {
      setStudents(studentsResult.data);
    }
    if (subjectsResult.success) {
      setSubjects(subjectsResult.data.filter(s => s.isActive));
    }
  };

  const handleSubjectChange = (e) => {
    const subjectCode = e.target.value;
    const subject = subjects.find(s => s.subjectCode === subjectCode);
    
    if (subject) {
      setSelectedSubject(subject);
      
      // Tạo số lượng điểm thành phần = số tín chỉ
      const componentScores = [];
      const credits = subject.credits;
      const defaultWeight = Math.floor(100 / credits);
      let remainingWeight = 100;

      for (let i = 0; i < credits; i++) {
        const isLast = i === credits - 1;
        const weight = isLast ? remainingWeight : defaultWeight;
        remainingWeight -= weight;

        componentScores.push({
          name: `Điểm ${i + 1}`,
          score: "",
          weight: weight
        });
      }

      setFormData({
        ...formData,
        subjectCode: subjectCode,
        componentScores: componentScores
      });
    }
  };

  const handleComponentScoreChange = (index, value) => {
    const newScores = [...formData.componentScores];
    newScores[index].score = value;
    setFormData({ ...formData, componentScores: newScores });
  };

  const handleComponentWeightChange = (index, value) => {
    const newScores = [...formData.componentScores];
    newScores[index].weight = Number(value);
    setFormData({ ...formData, componentScores: newScores });
  };

  const calculateFinalScore = () => {
    const totalWeight = formData.componentScores.reduce((sum, comp) => sum + (comp.weight || 0), 0);
    if (totalWeight === 0) return 0;

    const weightedSum = formData.componentScores.reduce((sum, comp) => {
      const score = Number(comp.score) || 0;
      const weight = Number(comp.weight) || 0;
      return sum + (score * weight / 100);
    }, 0);

    return Math.round(weightedSum * 100) / 100;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    // Validate
    const totalWeight = formData.componentScores.reduce((sum, c) => sum + (c.weight || 0), 0);
    if (totalWeight !== 100) {
      setMessage({ type: "error", text: `Tổng trọng số phải = 100% (hiện tại: ${totalWeight}%)` });
      setLoading(false);
      return;
    }

    // Kiểm tra tất cả điểm đã nhập
    const hasEmptyScore = formData.componentScores.some(c => c.score === "" || c.score === null);
    if (hasEmptyScore) {
      setMessage({ type: "error", text: "Vui lòng nhập đầy đủ tất cả điểm thành phần" });
      setLoading(false);
      return;
    }

    const finalScore = calculateFinalScore();

    const gradeData = {
      studentId: formData.studentId,
      subject: selectedSubject.subjectName,
      subjectCode: selectedSubject.subjectCode,
      credits: selectedSubject.credits,
      componentScores: formData.componentScores.map(c => ({
        name: c.name,
        score: Number(c.score),
        weight: Number(c.weight)
      })),
      finalScore: finalScore,
      score: finalScore // Để tương thích
    };

    const result = await createGrade(gradeData);

    if (result.success) {
      setMessage({ 
        type: "success", 
        text: `Đã thêm điểm thành công! Điểm tổng kết: ${finalScore}` 
      });
      // Reset form
      setFormData({
        studentId: "",
        subjectCode: "",
        componentScores: []
      });
      setSelectedSubject(null);
    } else {
      setMessage({ type: "error", text: result.error });
    }

    setLoading(false);
  };

  return (
    <div className="add-grade-component">
      <h2>📝 Nhập điểm thành phần</h2>
      <p style={{ color: "#666", marginBottom: "20px" }}>
        Số lượng điểm thành phần = Số tín chỉ của môn học
      </p>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Chọn sinh viên:</label>
          <select
            value={formData.studentId}
            onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
            required
          >
            <option value="">-- Chọn sinh viên --</option>
            {students.map((student) => (
              <option key={student._id} value={student.studentId}>
                {student.studentId} - {student.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Chọn môn học:</label>
          <select
            value={formData.subjectCode}
            onChange={handleSubjectChange}
            required
          >
            <option value="">-- Chọn môn học --</option>
            {subjects.map((subject) => (
              <option key={subject._id} value={subject.subjectCode}>
                {subject.subjectCode} - {subject.subjectName} ({subject.credits} TC)
              </option>
            ))}
          </select>
        </div>

        {selectedSubject && (
          <>
            <div style={{
              background: "#f8f9fa",
              padding: "15px",
              borderRadius: "10px",
              marginBottom: "20px",
              border: "1px solid #dee2e6"
            }}>
              <h4 style={{ color: "#1e3c72", marginBottom: "10px" }}>
                Thông tin môn học
              </h4>
              <p><strong>Tên môn:</strong> {selectedSubject.subjectName}</p>
              <p><strong>Mã môn:</strong> {selectedSubject.subjectCode}</p>
              <p><strong>Số tín chỉ:</strong> {selectedSubject.credits}</p>
              <p><strong>Hệ số:</strong> ×{selectedSubject.coefficient}</p>
            </div>

            <h3 style={{ color: "#1e3c72", marginBottom: "15px" }}>
              Điểm thành phần ({selectedSubject.credits} điểm)
            </h3>

            {formData.componentScores.map((comp, index) => (
              <div 
                key={index}
                style={{
                  background: "white",
                  padding: "15px",
                  borderRadius: "10px",
                  marginBottom: "15px",
                  border: "2px solid #e9ecef",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
                }}
              >
                <h4 style={{ color: "#495057", marginBottom: "10px" }}>
                  {comp.name}
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "15px" }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Điểm số (0-10):</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      value={comp.score}
                      onChange={(e) => handleComponentScoreChange(index, e.target.value)}
                      placeholder="Nhập điểm"
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Trọng số (%):</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={comp.weight}
                      onChange={(e) => handleComponentWeightChange(index, e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            ))}

            {formData.componentScores.length > 0 && (
              <div style={{
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                padding: "20px",
                borderRadius: "12px",
                marginTop: "20px",
                textAlign: "center"
              }}>
                <p style={{ fontSize: "0.9em", marginBottom: "5px" }}>Điểm tổng kết</p>
                <h2 style={{ fontSize: "2.5em", margin: "10px 0" }}>
                  {calculateFinalScore().toFixed(2)}
                </h2>
                <p style={{ fontSize: "0.85em", opacity: 0.9 }}>
                  Tổng trọng số: {formData.componentScores.reduce((sum, c) => sum + (c.weight || 0), 0)}%
                </p>
              </div>
            )}
          </>
        )}

        <button 
          type="submit" 
          disabled={loading || !selectedSubject}
          style={{ marginTop: "20px", width: "100%" }}
        >
          {loading ? "Đang lưu..." : "💾 Lưu điểm"}
        </button>
      </form>
    </div>
  );
}

export default AddGradeComponent;
