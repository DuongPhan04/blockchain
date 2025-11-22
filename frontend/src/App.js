import React, { useState, useEffect } from "react";
import "./App.css";
import StudentList from "./components/StudentList";
import ManageStudent from "./components/ManageStudent";
import ManageClass from "./components/ManageClass";
import ManageSubject from "./components/ManageSubject";
import GradeList from "./components/GradeList";
import GradeStatistics from "./components/GradeStatistics";
import ReportExport from "./components/ReportExport";
import AddGrade from "./components/AddGrade";
import AddGradeBlockchain from "./components/AddGradeBlockchain";
import BlockchainGradeViewer from "./components/BlockchainGradeViewer";
import StudentDashboard from "./components/StudentDashboard";
import StudentStatistics from "./components/StudentStatistics";
import StudentRanking from "./components/StudentRanking";
import StudentAppeal from "./components/StudentAppeal";
import TeacherAppealManagement from "./components/TeacherAppealManagement";
import Login from "./components/Login";
import Register from "./components/Register";
import CreateStudent from "./components/CreateStudent";
import { logout } from "./services/authService";

function App() {
  const [activeTab, setActiveTab] = useState("students");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [user, setUser] = useState(null);
  const [showRegister, setShowRegister] = useState(false);

  // Kiểm tra user đã đăng nhập chưa
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Nếu là sinh viên, tự động set studentId và chuyển sang dashboard
  useEffect(() => {
    if (user && user.role === "student" && user.studentId) {
      setSelectedStudentId(user.studentId);
      setActiveTab("dashboard"); // Mặc định là dashboard cho sinh viên
    }
  }, [user]);

  const handleRefresh = () => {
    setRefreshKey((prevKey) => prevKey + 1);
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setShowRegister(false);
  };

  const handleRegisterSuccess = (userData) => {
    setUser(userData);
    setShowRegister(false);
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setActiveTab("students");
  };

  // Nếu chưa đăng nhập, hiển thị form đăng nhập
  if (!user) {
    return (
      <div className="App">
        <div className="auth-container">
          {!showRegister ? (
            <div>
              <Login onLoginSuccess={handleLoginSuccess} />
              <p className="auth-switch">
                Chưa có tài khoản?{" "}
                <button
                  onClick={() => setShowRegister(true)}
                  className="link-btn"
                >
                  Đăng ký ngay
                </button>
              </p>
            </div>
          ) : (
            <div>
              <Register onRegisterSuccess={handleRegisterSuccess} />
              <p className="auth-switch">
                Đã có tài khoản?{" "}
                <button
                  onClick={() => setShowRegister(false)}
                  className="link-btn"
                >
                  Đăng nhập
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <div>
          <h1>🎓 Hệ thống Quản lý Điểm - Blockchain</h1>
          <p>Quản lý điểm số học tập với công nghệ Blockchain</p>
        </div>
        <div className="user-info">
          <span className="user-badge">
            {user.role === "teacher" ? "👨‍🏫" : "👨‍🎓"} {user.fullName}
            {user.role === "student" && ` (${user.studentId})`}
          </span>
          <button onClick={handleLogout} className="logout-btn">
            Đăng xuất
          </button>
        </div>
      </header>

      <nav className="navigation">
        {/* Tab cho sinh viên */}
        {user.role === "student" && (
          <>
            <button
              className={activeTab === "dashboard" ? "active" : ""}
              onClick={() => setActiveTab("dashboard")}
            >
              🏠 Dashboard
            </button>
            <button
              className={activeTab === "my-statistics" ? "active" : ""}
              onClick={() => setActiveTab("my-statistics")}
            >
              📊 Thống Kê
            </button>
            <button
              className={activeTab === "ranking" ? "active" : ""}
              onClick={() => setActiveTab("ranking")}
            >
              🏆 Xếp Hạng
            </button>
            <button
              className={activeTab === "appeal" ? "active" : ""}
              onClick={() => setActiveTab("appeal")}
            >
              📝 Phúc Khảo
            </button>
            <button
              className={activeTab === "blockchain" ? "active" : ""}
              onClick={() => setActiveTab("blockchain")}
            >
              ⛓️ Blockchain
            </button>
          </>
        )}

        {/* Tab cho giáo viên */}
        {user.role === "teacher" && (
          <>
            <button
              className={activeTab === "students" ? "active" : ""}
              onClick={() => setActiveTab("students")}
            >
              Quản lý Sinh viên
            </button>
            <button
              className={activeTab === "create-student" ? "active" : ""}
              onClick={() => setActiveTab("create-student")}
            >
              Tạo tài khoản SV
            </button>
            <button
              className={activeTab === "classes" ? "active" : ""}
              onClick={() => setActiveTab("classes")}
            >
              📚 Quản lý Lớp
            </button>
            <button
              className={activeTab === "subjects" ? "active" : ""}
              onClick={() => setActiveTab("subjects")}
            >
              📖 Quản lý Môn học
            </button>
            <button
              className={activeTab === "teacher-appeal" ? "active" : ""}
              onClick={() => setActiveTab("teacher-appeal")}
            >
              📋 Quản lý Phúc Khảo
            </button>
            <button
              className={activeTab === "statistics" ? "active" : ""}
              onClick={() => setActiveTab("statistics")}
            >
              📊 Thống Kê
            </button>
            <button
              className={activeTab === "report" ? "active" : ""}
              onClick={() => setActiveTab("report")}
            >
              Báo Cáo
            </button>
            <button
              className={activeTab === "blockchain" ? "active" : ""}
              onClick={() => setActiveTab("blockchain")}
            >
              Blockchain
            </button>
          </>
        )}
      </nav>

      <main className="main-content">
        {/* Dashboard cho sinh viên */}
        {activeTab === "dashboard" && user.role === "student" && (
          <div className="tab-content">
            <div className="section">
              <StudentDashboard />
            </div>
          </div>
        )}

        {/* Thống kê chi tiết cho sinh viên */}
        {activeTab === "my-statistics" && user.role === "student" && (
          <div className="tab-content">
            <div className="section">
              <StudentStatistics />
            </div>
          </div>
        )}

        {/* Xếp hạng cho sinh viên */}
        {activeTab === "ranking" && user.role === "student" && (
          <div className="tab-content">
            <div className="section">
              <StudentRanking />
            </div>
          </div>
        )}

        {/* Phúc khảo cho sinh viên */}
        {activeTab === "appeal" && user.role === "student" && (
          <div className="tab-content">
            <div className="section">
              <StudentAppeal />
            </div>
          </div>
        )}

        {/* Tab giáo viên */}
        {activeTab === "students" && (
          <div className="tab-content">
            {user.role === "teacher" && (
              <div className="section">
                <ManageStudent
                  refreshKey={refreshKey}
                  onRefresh={handleRefresh}
                />
              </div>
            )}
            <div className="section">
              <StudentList key={refreshKey} onRefresh={handleRefresh} />
            </div>
          </div>
        )}

        {activeTab === "create-student" && user.role === "teacher" && (
          <div className="tab-content">
            <div className="section">
              <CreateStudent />
            </div>
          </div>
        )}

        {activeTab === "classes" && user.role === "teacher" && (
          <div className="tab-content">
            <div className="section">
              <ManageClass />
            </div>
          </div>
        )}

        {activeTab === "subjects" && user.role === "teacher" && (
          <div className="tab-content">
            <div className="section">
              <ManageSubject />
            </div>
          </div>
        )}

        {activeTab === "teacher-appeal" && user.role === "teacher" && (
          <div className="tab-content">
            <div className="section">
              <TeacherAppealManagement />
            </div>
          </div>
        )}

        {activeTab === "statistics" && user.role === "teacher" && (
          <div className="tab-content">
            <div className="section">
              <GradeStatistics />
            </div>
          </div>
        )}

        {activeTab === "report" && user.role === "teacher" && (
          <div className="tab-content">
            <div className="section">
              <ReportExport />
            </div>
          </div>
        )}

        {activeTab === "blockchain" && (
          <div className="tab-content">
            {user.role === "teacher" && (
              <div className="section">
                <AddGradeBlockchain onGradeAdded={handleRefresh} />
              </div>
            )}
            <div className="section">
              <BlockchainGradeViewer key={refreshKey} />
            </div>
          </div>
        )}
      </main>

      <footer className="App-footer">
        <p>© 2025 - Hệ thống Quản lý Điểm Blockchain</p>
      </footer>
    </div>
  );
}

export default App;
