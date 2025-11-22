import React, { useState, useEffect } from 'react';
import { createStudent, getAllClasses } from '../services/authService';

function CreateStudent() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    studentId: '',
    className: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [classes, setClasses] = useState([]);

  React.useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    const result = await getAllClasses();
    if (result.success) {
      setClasses(result.data || []);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    // Validate
    if (formData.password !== formData.confirmPassword) {
      setMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp!' });
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setMessage({ type: 'error', text: 'Mật khẩu phải có ít nhất 6 ký tự!' });
      setLoading(false);
      return;
    }

    if (!formData.studentId) {
      setMessage({ type: 'error', text: 'Vui lòng nhập mã sinh viên!' });
      setLoading(false);
      return;
    }

    const { confirmPassword, ...createData } = formData;
    const result = await createStudent(createData);

    if (result.success) {
      setMessage({ type: 'success', text: result.message || 'Tạo tài khoản sinh viên thành công!' });
      // Reset form
      setFormData({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        fullName: '',
        studentId: '',
        className: ''
      });
      setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 3000);
    } else {
      setMessage({ type: 'error', text: result.error });
    }
    setLoading(false);
  };

  return (
    <div className="create-student-container">
      <h2>👥 Tạo tài khoản Sinh viên</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Mã sinh viên:</label>
          <input
            type="text"
            name="studentId"
            value={formData.studentId}
            onChange={handleChange}
            required
            placeholder="SV001"
          />
        </div>

        <div className="form-group">
          <label>Tên đăng nhập:</label>
          <input
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            required
            minLength="3"
            placeholder="Ít nhất 3 ký tự"
          />
        </div>

        <div className="form-group">
          <label>Email:</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            placeholder="student@example.com"
          />
        </div>

        <div className="form-group">
          <label>Họ và tên:</label>
          <input
            type="text"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            required
            placeholder="Nguyễn Văn A"
          />
        </div>

        <div className="form-group">
          <label>Lớp học *:</label>
          <select
            name="className"
            value={formData.className}
            onChange={handleChange}
            required
          >
            <option value="">-- Chọn lớp học --</option>
            {classes.map((cls) => (
              <option key={cls._id} value={cls.className}>
                {cls.className} ({cls.academicYear})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Mật khẩu (gợi ý ban đầu):</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            minLength="6"
            placeholder="Ít nhất 6 ký tự"
          />
        </div>

        <div className="form-group">
          <label>Xác nhận mật khẩu:</label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
            placeholder="Nhập lại mật khẩu"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Đang tạo...' : 'Tạo tài khoản'}
        </button>
      </form>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}
    </div>
  );
}

export default CreateStudent;
