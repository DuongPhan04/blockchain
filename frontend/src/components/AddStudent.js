import React, { useState } from "react";
import { addStudent } from "../services/apiService";

function AddStudent({ onStudentAdded }) {
  const [formData, setFormData] = useState({
    studentId: "",
    name: "",
    className: "",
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

    const result = await addStudent(formData);
    if (result.success) {
      setMessage({ type: "success", text: "Thêm sinh viên thành công!" });
      setFormData({ studentId: "", name: "", className: "" });
      if (onStudentAdded) onStudentAdded();
    } else {
      setMessage({ type: "error", text: `Lỗi: ${result.error}` });
    }
    setLoading(false);
  };

  return (
    <div className="add-student">
      <h2>Thêm sinh viên mới</h2>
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
          <label>Họ tên:</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="Ví dụ: Nguyễn Văn A"
          />
        </div>
        <div className="form-group">
          <label>Lớp:</label>
          <input
            type="text"
            name="className"
            value={formData.className}
            onChange={handleChange}
            required
            placeholder="Ví dụ: CNTT K15"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? "Đang thêm..." : "Thêm sinh viên"}
        </button>
      </form>
      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}
    </div>
  );
}

export default AddStudent;
