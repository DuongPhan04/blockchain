import React, { useState, useEffect } from "react";
import { 
  getAllSubjects, 
  createSubject, 
  updateSubject, 
  deleteSubject 
} from "../services/authService";

function ManageSubject() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    subjectCode: "",
    subjectName: "",
    credits: 3,
    coefficient: 1,
    description: ""
  });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadSubjects();
  }, []);

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const result = await getAllSubjects();
      if (result.success) {
        setSubjects(result.data || []);
      } else {
        setMessage({ type: "error", text: result.error || "Lỗi tải dữ liệu" });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Lỗi kết nối server" });
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      let result;
      if (editingId) {
        result = await updateSubject(formData.subjectCode, formData);
      } else {
        result = await createSubject(formData);
      }

      if (result.success) {
        setMessage({ 
          type: "success", 
          text: editingId ? "Cập nhật môn học thành công!" : "Thêm môn học thành công!" 
        });
        resetForm();
        loadSubjects();
      } else {
        setMessage({ type: "error", text: result.error || "Có lỗi xảy ra" });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Lỗi kết nối server" });
    }
    setLoading(false);
  };

  const handleEdit = (subject) => {
    setFormData({
      subjectCode: subject.subjectCode,
      subjectName: subject.subjectName,
      credits: subject.credits,
      coefficient: subject.coefficient,
      description: subject.description || ""
    });
    setEditingId(subject.subjectCode);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (subjectCode) => {
    if (!window.confirm(`Bạn có chắc muốn xóa môn học ${subjectCode}?`)) {
      return;
    }

    setLoading(true);
    const result = await deleteSubject(subjectCode);
    
    if (result.success) {
      setMessage({ type: "success", text: "Xóa môn học thành công!" });
      loadSubjects();
    } else {
      setMessage({ type: "error", text: result.error || "Lỗi khi xóa" });
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      subjectCode: "",
      subjectName: "",
      credits: 3,
      coefficient: 1,
      description: ""
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'credits' || name === 'coefficient' ? parseFloat(value) : value
    }));
  };

  if (loading && subjects.length === 0) {
    return <div className="loading">Đang tải dữ liệu...</div>;
  }

  return (
    <div className="manage-subject">
      <div className="header-section">
        <h2>📚 Quản lý Môn học</h2>
        <button 
          className="btn-add-new"
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
        >
          {showForm ? "❌ Đóng" : "➕ Thêm môn học mới"}
        </button>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
          <button className="close-msg" onClick={() => setMessage({ type: "", text: "" })}>
            ✕
          </button>
        </div>
      )}

      {showForm && (
        <div className="form-section">
          <h3>{editingId ? "✏️ Chỉnh sửa môn học" : "➕ Thêm môn học mới"}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Mã môn học <span className="required">*</span></label>
                <input
                  type="text"
                  name="subjectCode"
                  value={formData.subjectCode}
                  onChange={handleChange}
                  placeholder="VD: CS101"
                  required
                  disabled={editingId !== null}
                  style={{ textTransform: 'uppercase' }}
                />
              </div>

              <div className="form-group">
                <label>Tên môn học <span className="required">*</span></label>
                <input
                  type="text"
                  name="subjectName"
                  value={formData.subjectName}
                  onChange={handleChange}
                  placeholder="VD: Lập trình C++"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Số tín chỉ <span className="required">*</span></label>
                <input
                  type="number"
                  name="credits"
                  value={formData.credits}
                  onChange={handleChange}
                  min="1"
                  max="10"
                  required
                />
              </div>

              <div className="form-group">
                <label>Hệ số môn học <span className="required">*</span></label>
                <input
                  type="number"
                  name="coefficient"
                  value={formData.coefficient}
                  onChange={handleChange}
                  min="0.5"
                  max="3"
                  step="0.5"
                  required
                />
                <small>Hệ số 1-3 (VD: 2 = môn quan trọng gấp đôi)</small>
              </div>
            </div>

            <div className="form-group">
              <label>Mô tả</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Mô tả ngắn về môn học..."
                rows="3"
              />
            </div>

            <div className="form-actions">
              <button type="submit" disabled={loading}>
                {loading ? "⏳ Đang xử lý..." : (editingId ? "💾 Cập nhật" : "➕ Thêm mới")}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn-cancel">
                  ❌ Hủy
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="table-section">
        <h3>📋 Danh sách môn học ({subjects.length})</h3>
        {subjects.length === 0 ? (
          <p className="no-data">Chưa có môn học nào. Hãy thêm môn học mới!</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã môn</th>
                  <th>Tên môn học</th>
                  <th>Tín chỉ</th>
                  <th>Hệ số</th>
                  <th>Mô tả</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subject, index) => (
                  <tr key={subject._id}>
                    <td>{index + 1}</td>
                    <td><strong>{subject.subjectCode}</strong></td>
                    <td>{subject.subjectName}</td>
                    <td>{subject.credits}</td>
                    <td>
                      <span className="coefficient-badge">
                        ×{subject.coefficient}
                      </span>
                    </td>
                    <td className="description-cell">
                      {subject.description || <em>Không có</em>}
                    </td>
                    <td>
                      <span className={`status-badge ${subject.isActive ? 'active' : 'inactive'}`}>
                        {subject.isActive ? "✓ Hoạt động" : "✗ Ngừng"}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn-edit" 
                          onClick={() => handleEdit(subject)}
                          title="Sửa"
                        >
                          ✏️
                        </button>
                        <button 
                          className="btn-delete" 
                          onClick={() => handleDelete(subject.subjectCode)}
                          title="Xóa"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style jsx="true">{`
        .manage-subject {
          padding: 2rem;
        }

        .header-section {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
        }

        .header-section h2 {
          margin: 0;
          color: #1e3c72;
          font-size: 2rem;
        }

        .btn-add-new {
          padding: 0.8rem 1.5rem;
          background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
          color: white;
          border: none;
          border-radius: 25px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
        }

        .btn-add-new:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(40, 167, 69, 0.4);
        }

        .form-section {
          background: white;
          padding: 2rem;
          border-radius: 16px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
          margin-bottom: 2rem;
          border: 2px solid #28a745;
        }

        .form-section h3 {
          margin-top: 0;
          color: #28a745;
        }

        .form-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
        }

        .form-group {
          margin-bottom: 1.5rem;
        }

        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          color: #495057;
          font-weight: 600;
        }

        .required {
          color: #dc3545;
        }

        .form-group input,
        .form-group textarea {
          width: 100%;
          padding: 0.8rem;
          border: 2px solid #e9ecef;
          border-radius: 10px;
          font-size: 1rem;
          transition: all 0.3s;
          background: #f8f9fa;
        }

        .form-group input:focus,
        .form-group textarea:focus {
          outline: none;
          border-color: #28a745;
          background: white;
          box-shadow: 0 0 0 3px rgba(40, 167, 69, 0.1);
        }

        .form-group small {
          display: block;
          margin-top: 0.3rem;
          color: #6c757d;
          font-size: 0.85rem;
        }

        .form-actions {
          display: flex;
          gap: 1rem;
          margin-top: 1.5rem;
        }

        .form-actions button {
          padding: 0.9rem 2rem;
          border: none;
          border-radius: 25px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .form-actions button[type="submit"] {
          background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
          color: white;
          box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
        }

        .form-actions button[type="submit"]:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(40, 167, 69, 0.4);
        }

        .btn-cancel {
          background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
          color: white;
          box-shadow: 0 4px 12px rgba(108, 117, 125, 0.3);
        }

        .btn-cancel:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(108, 117, 125, 0.4);
        }

        .table-section {
          background: white;
          padding: 2rem;
          border-radius: 16px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
        }

        .table-section h3 {
          margin-top: 0;
          color: #1e3c72;
        }

        .table-responsive {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          margin-top: 1rem;
        }

        table th,
        table td {
          padding: 1rem;
          text-align: left;
          border-bottom: 1px solid #e9ecef;
        }

        table th {
          background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
          color: #1e3c72;
          font-weight: 700;
          text-transform: uppercase;
          font-size: 0.85rem;
        }

        table tbody tr:hover {
          background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        }

        .coefficient-badge {
          display: inline-block;
          padding: 0.3rem 0.8rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 12px;
          font-weight: 600;
          font-size: 0.9rem;
        }

        .status-badge {
          display: inline-block;
          padding: 0.3rem 0.8rem;
          border-radius: 12px;
          font-weight: 600;
          font-size: 0.85rem;
        }

        .status-badge.active {
          background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%);
          color: #155724;
        }

        .status-badge.inactive {
          background: linear-gradient(135deg, #f8d7da 0%, #f5c6cb 100%);
          color: #721c24;
        }

        .description-cell {
          max-width: 200px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .action-buttons {
          display: flex;
          gap: 0.5rem;
        }

        .btn-edit,
        .btn-delete {
          padding: 0.5rem 0.8rem;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 1.1rem;
          transition: all 0.3s ease;
        }

        .btn-edit {
          background: linear-gradient(135deg, #ffc107 0%, #ff9800 100%);
        }

        .btn-edit:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 12px rgba(255, 193, 7, 0.4);
        }

        .btn-delete {
          background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
        }

        .btn-delete:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 12px rgba(220, 53, 69, 0.4);
        }

        .close-msg {
          float: right;
          background: none;
          border: none;
          font-size: 1.2rem;
          cursor: pointer;
          color: inherit;
          opacity: 0.7;
        }

        .close-msg:hover {
          opacity: 1;
        }

        .no-data {
          text-align: center;
          padding: 3rem;
          color: #6c757d;
          font-style: italic;
        }

        @media (max-width: 768px) {
          .header-section {
            flex-direction: column;
            gap: 1rem;
            align-items: stretch;
          }

          .form-row {
            grid-template-columns: 1fr;
          }

          table {
            font-size: 0.85rem;
          }

          table th,
          table td {
            padding: 0.6rem;
          }
        }
      `}</style>
    </div>
  );
}

export default ManageSubject;
