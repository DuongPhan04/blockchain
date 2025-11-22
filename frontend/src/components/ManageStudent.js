import React, { useState, useEffect } from "react";
import { getAllStudents } from "../services/authService";

function ManageStudent({ refreshKey, onRefresh }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({
    name: "",
    className: ""
  });

  // Load danh sách sinh viên
  useEffect(() => {
    loadStudents();
  }, [refreshKey]);

  const loadStudents = async () => {
    setLoading(true);
    const result = await getAllStudents();
    if (result.success) {
      setStudents(result.data || []);
    } else {
      setMessage({ type: "error", text: `Lỗi: ${result.error}` });
    }
    setLoading(false);
  };

  const handleEditStart = (student) => {
    setEditingId(student._id);
    setEditData({
      name: student.name,
      className: student.className
    });
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditData({ name: "", className: "" });
  };

  const handleEditChange = (e) => {
    setEditData({
      ...editData,
      [e.target.name]: e.target.value
    });
  };

  const handleEditSave = async (student) => {
    if (!editData.name || !editData.className) {
      setMessage({ type: "error", text: "Vui lòng điền đầy đủ thông tin!" });
      return;
    }

    // Gọi API update (sẽ thêm sau)
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/students/${student._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(editData)
        }
      );

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: "Cập nhật thành công!" });
        setEditingId(null);
        loadStudents();
        // Làm mới StudentList
        if (onRefresh) onRefresh();
      } else {
        setMessage({ type: "error", text: result.message || "Cập nhật thất bại" });
      }
    } catch (error) {
      setMessage({ type: "error", text: `Lỗi: ${error.message}` });
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Bạn có chắc muốn xóa sinh viên ${student.name} (${student.studentId})?`)) return;
    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/students/${student._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "application/json",
          },
        }
      );
      const result = await response.json();
      if (result.success) {
        setMessage({ type: "success", text: result.message || "Xóa thành công" });
        loadStudents();
        if (onRefresh) onRefresh();
      } else {
        setMessage({ type: "error", text: result.message || "Xóa thất bại" });
      }
    } catch (err) {
      setMessage({ type: "error", text: `Lỗi: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="manage-student">
      <h2>👥 Quản lý Sinh viên</h2>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {loading ? (
        <p>Đang tải...</p>
      ) : students.length === 0 ? (
        <p className="no-data">
          Chưa có sinh viên nào. Hãy vào tab "Tạo tài khoản SV" để tạo.
        </p>
      ) : (
        <div className="student-table-container">
          <table className="student-table">
            <thead>
              <tr>
                <th>Mã SV</th>
                <th>Họ và tên</th>
                <th>Lớp</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student._id}>
                  <td>{student.studentId}</td>
                  <td>
                    {editingId === student._id ? (
                      <input
                        type="text"
                        name="name"
                        value={editData.name}
                        onChange={handleEditChange}
                        className="edit-input"
                      />
                    ) : (
                      student.name
                    )}
                  </td>
                  <td>
                    {editingId === student._id ? (
                      <input
                        type="text"
                        name="className"
                        value={editData.className}
                        onChange={handleEditChange}
                        className="edit-input"
                      />
                    ) : (
                      student.className
                    )}
                  </td>
                  <td>
                    {editingId === student._id ? (
                      <div className="action-buttons">
                        <button
                          onClick={() => handleEditSave(student)}
                          className="btn-save"
                        >
                          💾 Lưu
                        </button>
                        <button
                          onClick={handleEditCancel}
                          className="btn-cancel"
                        >
                          ❌ Hủy
                        </button>
                      </div>
                    ) : (
                      <div className="action-buttons">
                        <button
                          onClick={() => handleEditStart(student)}
                          className="btn-edit"
                        >
                          ✏️ Sửa
                        </button>
                          <button
                            onClick={() => handleDeleteStudent(student)}
                            className="btn-delete"
                          >
                            🗑️ Xóa
                          </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ManageStudent;
