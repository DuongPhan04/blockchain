import React, { useState, useEffect } from "react";
import { getAllClasses, createClass, updateClass, deleteClass } from "../services/authService";

function ManageClass() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    className: "",
    academicYear: "",
    semester: 1,
    majorCode: "",
  });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    setLoading(true);
    const result = await getAllClasses();
    if (result.success) {
      setClasses(result.data || []);
    } else {
      setMessage({ type: "error", text: `Lỗi: ${result.error}` });
    }
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === "semester" ? parseInt(value) : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.className || !formData.academicYear) {
      setMessage({ type: "error", text: "Vui lòng điền tên lớp và năm học" });
      return;
    }

    setLoading(true);
    setMessage({ type: "", text: "" });

    let result;
    if (editingId) {
      // Cập nhật lớp
      result = await updateClass(editingId, formData);
      if (result.success) {
        setMessage({ type: "success", text: result.message || "Cập nhật lớp thành công!" });
        setEditingId(null);
        loadClasses();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    } else {
      // Tạo lớp mới
      result = await createClass(formData);
      if (result.success) {
        setMessage({ type: "success", text: result.message || "Tạo lớp thành công!" });
        loadClasses();
      } else {
        setMessage({ type: "error", text: result.error });
      }
    }

    setLoading(false);
    setFormData({ className: "", academicYear: "", semester: 1, majorCode: "", description: "" });
    setShowForm(false);
  };

  const handleEdit = (classItem) => {
    setFormData(classItem);
    setEditingId(classItem._id);
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingId(null);
    setFormData({ className: "", academicYear: "", semester: 1, majorCode: "" });
    setShowForm(false);
  };

  const handleDelete = async (classId, className) => {
    if (window.confirm(`Bạn chắc chắn muốn xóa lớp "${className}"?`)) {
      setLoading(true);
      const result = await deleteClass(classId);
      if (result.success) {
        setMessage({ type: "success", text: result.message || "Xóa lớp thành công!" });
        loadClasses();
      } else {
        setMessage({ type: "error", text: result.error });
      }
      setLoading(false);
    }
  };

  return (
    <div className="manage-class">
      <h2>Quản lý Lớp Học</h2>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="btn-add"
          disabled={loading}
        >
          ➕ Thêm Lớp Mới
        </button>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="class-form">
          <h3>{editingId ? "✏️ Sửa Lớp Học" : "➕ Thêm Lớp Học Mới"}</h3>

          <div className="form-group">
            <label>Tên Lớp *</label>
            <input
              type="text"
              name="className"
              value={formData.className}
              onChange={handleInputChange}
              placeholder="Ví dụ: CNPM4"
              required
            />
          </div>

          <div className="form-group">
            <label>Năm Học *</label>
            <input
              type="text"
              name="academicYear"
              value={formData.academicYear}
              onChange={handleInputChange}
              placeholder="Ví dụ: 2024-2025"
              required
            />
          </div>

          <div className="form-group">
            <label>Học Kỳ *</label>
            <select
              name="semester"
              value={formData.semester}
              onChange={handleInputChange}
            >
              <option value={1}>Học Kỳ 1</option>
              <option value={2}>Học Kỳ 2</option>
            </select>
          </div>

          <div className="form-group">
            <label>Mã Chuyên Ngành</label>
            <input
              type="text"
              name="majorCode"
              value={formData.majorCode}
              onChange={handleInputChange}
              placeholder="Ví dụ: CNPM"
            />
          </div>

          <div className="form-buttons">
            <button type="submit" disabled={loading}>
              {loading ? "Đang xử lý..." : editingId ? "💾 Cập nhật" : "✅ Tạo Lớp"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="btn-cancel"
            >
              ❌ Hủy
            </button>
          </div>
        </form>
      )}

      {loading && !showForm ? (
        <div className="loading">⏳ Đang tải...</div>
      ) : (
        <div className="class-list">
          <h3>📋 Danh Sách Lớp Học ({classes.length})</h3>
          {classes.length === 0 ? (
            <p>Chưa có lớp học nào.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Tên Lớp</th>
                  <th>Năm Học</th>
                  <th>Học Kỳ</th>
                  <th>Mã Chuyên Ngành</th>
                  <th>Số Lượng SV</th>
                  <th>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((classItem) => (
                  <tr key={classItem._id}>
                    <td>{classItem.className}</td>
                    <td>{classItem.academicYear}</td>
                    <td>HK{classItem.semester}</td>
                    <td>{classItem.majorCode || "N/A"}</td>
                    <td><strong>{classItem.studentCount || 0}</strong></td>
                    <td>
                      <button
                        onClick={() => handleEdit(classItem)}
                        className="btn-edit"
                        disabled={loading}
                      >
                        ✏️ Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(classItem._id, classItem.className)}
                        className="btn-delete"
                        disabled={loading}
                      >
                        🗑️ Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default ManageClass;
