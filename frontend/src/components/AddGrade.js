import React, { useState } from "react";
import { addGrade } from "../services/apiService";

function AddGrade({ onGradeAdded }) {
  const [formData, setFormData] = useState({
    studentId: "",
    subject: "",
    score: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    // Validate score
    const score = parseFloat(formData.score);
    if (score < 0 || score > 10) {
      setMessage({ type: "error", text: "Điểm phải từ 0 đến 10!" });
      setLoading(false);
      return;
    }

    const result = await addGrade({
      studentId: formData.studentId,
      subject: formData.subject,
      score: score,
    });

    if (result.success) {
      setMessage({ type: "success", text: "Thêm điểm thành công!" });
      setFormData({ studentId: "", subject: "", score: "" });
      if (onGradeAdded) onGradeAdded();
    } else {
      setMessage({ type: "error", text: `Lỗi: ${result.error}` });
    }
    setLoading(false);
  };

  return (
    <div className="add-grade">
      <h2>Thêm điểm (Database)</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Mã sinh viên:</label>
          <input
            type="text"
            name="studentId"
            value={formData.studentId}
            onChange={handleChange}
            required
            placeholder="Ví dụ: SV001"
          />
        </div>
        <div className="form-group">
          <label>Môn học:</label>
          <input
            type="text"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            required
            placeholder="Ví dụ: Toán cao cấp"
          />
        </div>
        <div className="form-group">
          <label>Điểm (0-10):</label>
          <input
            type="number"
            name="score"
            value={formData.score}
            onChange={handleChange}
            required
            min="0"
            max="10"
            step="0.1"
            placeholder="Ví dụ: 8.5"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? "Đang thêm..." : "Thêm điểm"}
        </button>
      </form>
      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}
    </div>
  );
}

export default AddGrade;
