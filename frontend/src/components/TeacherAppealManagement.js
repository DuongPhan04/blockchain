import React, { useState, useEffect } from "react";
import { 
  getAllAppeals, 
  approveAppeal, 
  rejectAppeal,
  updateAppealBlockchain 
} from "../services/authService";
import { 
  connectWallet, 
  addAppealGradeToBlockchain,
  getAccount 
} from "../services/web3Service";

function TeacherAppealManagement() {
  const [appeals, setAppeals] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [selectedAppeal, setSelectedAppeal] = useState(null);
  const [reviewData, setReviewData] = useState({
    appealScore: "",
    reviewNote: "",
  });
  const [account, setAccount] = useState(null);

  useEffect(() => {
    loadAppeals();
    try {
      const currentAccount = getAccount();
      if (currentAccount) {
        setAccount(currentAccount);
      }
    } catch (error) {
      console.error("Error getting account:", error);
    }
  }, [filter]);

  const loadAppeals = async () => {
    try {
      const status = filter === "all" ? null : filter;
      const result = await getAllAppeals(status);
      if (result.success) {
        setAppeals(result.data);
      } else {
        setMessage({ type: "error", text: result.error || "Không thể tải danh sách phúc khảo" });
      }
    } catch (error) {
      console.error("Load appeals error:", error);
      setMessage({ type: "error", text: "Lỗi khi tải danh sách phúc khảo" });
    }
  };

  const handleConnectWallet = async () => {
    const result = await connectWallet();
    if (result.success) {
      setAccount(result.account);
      setMessage({ type: "success", text: `Đã kết nối ví: ${result.account}` });
    } else {
      setMessage({ type: "error", text: result.error });
    }
  };

  const handleApprove = async (appeal) => {
    setSelectedAppeal(appeal);
    setReviewData({ appealScore: "", reviewNote: "" });
  };

  const handleReject = async (appeal) => {
    const reviewNote = window.prompt("Nhập lý do từ chối:");
    if (!reviewNote) return;

    setLoading(true);
    const result = await rejectAppeal(appeal._id, reviewNote);
    if (result.success) {
      setMessage({ type: "success", text: "Đã từ chối yêu cầu phúc khảo" });
      loadAppeals();
    } else {
      setMessage({ type: "error", text: result.error });
    }
    setLoading(false);
  };

  const handleSubmitApproval = async () => {
    if (!reviewData.appealScore || reviewData.appealScore < 0 || reviewData.appealScore > 100) {
      setMessage({ type: "error", text: "Điểm phúc khảo không hợp lệ (0-100)" });
      return;
    }

    setLoading(true);
    
    // Bước 1: Duyệt phúc khảo trong database
    const approveResult = await approveAppeal(
      selectedAppeal._id,
      Number(reviewData.appealScore),
      reviewData.reviewNote
    );

    if (!approveResult.success) {
      setMessage({ type: "error", text: approveResult.error });
      setLoading(false);
      return;
    }

    setMessage({ type: "success", text: "Đã duyệt yêu cầu phúc khảo. Đang thêm lên blockchain..." });

    // Bước 2: Thêm điểm phúc khảo lên blockchain (nếu đã kết nối ví)
    if (account) {
      const blockchainResult = await addAppealGradeToBlockchain(
        selectedAppeal.studentId,
        selectedAppeal.subject,
        Number(reviewData.appealScore),
        selectedAppeal.gradeIndex,
        `Phúc khảo: ${reviewData.reviewNote || selectedAppeal.reason}`
      );

      if (blockchainResult.success) {
        // Cập nhật transaction hash vào database
        await updateAppealBlockchain(
          selectedAppeal._id,
          blockchainResult.receipt.transactionHash
        );
        setMessage({ 
          type: "success", 
          text: `Đã duyệt và thêm lên blockchain! TX: ${blockchainResult.receipt.transactionHash}` 
        });
      } else {
        setMessage({ 
          type: "warning", 
          text: `Đã duyệt nhưng chưa thêm lên blockchain. Lỗi: ${blockchainResult.error}` 
        });
      }
    } else {
      setMessage({ 
        type: "warning", 
        text: "Đã duyệt phúc khảo. Vui lòng kết nối ví để thêm điểm lên blockchain." 
      });
    }

    setSelectedAppeal(null);
    setReviewData({ appealScore: "", reviewNote: "" });
    loadAppeals();
    setLoading(false);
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
    <div className="teacher-appeal-management">
      <h2>📋 Quản lý Phúc khảo</h2>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <div style={{ marginBottom: "20px", display: "flex", gap: "10px", alignItems: "center" }}>
        <div>
          <label style={{ marginRight: "10px" }}>Lọc theo trạng thái:</label>
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            style={{ padding: "8px", borderRadius: "6px", border: "1px solid #d1d5db" }}
          >
            <option value="all">Tất cả</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>

        {!account ? (
          <button 
            onClick={handleConnectWallet}
            style={{
              padding: "8px 16px",
              backgroundColor: "#f59e0b",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            🦊 Kết nối MetaMask
          </button>
        ) : (
          <span style={{ color: "#059669", fontSize: "0.9em" }}>
            ✓ Đã kết nối: {account.substring(0, 8)}...
          </span>
        )}
      </div>

      {appeals.length === 0 ? (
        <p style={{ textAlign: "center", color: "#666", padding: "40px" }}>
          Không có yêu cầu phúc khảo nào
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Mã SV</th>
              <th>Môn học</th>
              <th>Loại điểm</th>
              <th>Điểm gốc</th>
              <th>Điểm PK</th>
              <th>Lý do</th>
              <th>Trạng thái</th>
              <th>Ngày gửi</th>
              <th>Người duyệt</th>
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
                  <td><strong>{appeal.studentId}</strong></td>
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
                      <span style={{ color: "#9ca3af" }}>-</span>
                    )}
                  </td>
                  <td>
                    <small style={{ color: "#666", maxWidth: "200px", display: "block" }}>
                      {appeal.reason}
                    </small>
                  </td>
                  <td>{getStatusBadge(appeal.status)}</td>
                  <td>{new Date(appeal.createdAt).toLocaleDateString("vi-VN")}</td>
                  <td>
                    {appeal.reviewedBy ? (
                      <small>{appeal.reviewedBy}</small>
                    ) : (
                      <span style={{ color: "#9ca3af" }}>-</span>
                    )}
                  </td>
                  <td>
                    <small style={{ color: "#666" }}>{appeal.reviewNote || "-"}</small>
                  </td>
                  <td>
                    {appeal.status === "pending" && (
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button
                          onClick={() => handleApprove(appeal)}
                          style={{
                            padding: "6px 12px",
                            backgroundColor: "#059669",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.85em",
                          }}
                        >
                          Duyệt
                        </button>
                        <button
                          onClick={() => handleReject(appeal)}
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
                          Từ chối
                        </button>
                      </div>
                    )}
                    {appeal.status === "approved" && appeal.blockchainTxHash && (
                      <small style={{ color: "#059669" }}>✓ Đã lên blockchain</small>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Modal duyệt phúc khảo */}
      {selectedAppeal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: "white",
            padding: "30px",
            borderRadius: "12px",
            maxWidth: "500px",
            width: "90%",
          }}>
            <h3>Duyệt yêu cầu phúc khảo</h3>
            <div style={{ marginBottom: "15px" }}>
              <p><strong>Sinh viên:</strong> {selectedAppeal.studentId}</p>
              <p><strong>Môn học:</strong> {selectedAppeal.subject}</p>
              <p><strong>Điểm gốc:</strong> {selectedAppeal.originalScore}</p>
              <p><strong>Lý do:</strong> {selectedAppeal.reason}</p>
            </div>

            <div className="form-group">
              <label>Điểm sau phúc khảo (0-100):</label>
              <input
                type="number"
                value={reviewData.appealScore}
                onChange={(e) => setReviewData({ ...reviewData, appealScore: e.target.value })}
                min="0"
                max="100"
                required
              />
            </div>

            <div className="form-group">
              <label>Ghi chú:</label>
              <textarea
                value={reviewData.reviewNote}
                onChange={(e) => setReviewData({ ...reviewData, reviewNote: e.target.value })}
                rows="3"
                placeholder="Ghi chú về quyết định phúc khảo..."
              />
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
              <button
                onClick={handleSubmitApproval}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "10px",
                  backgroundColor: "#059669",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                {loading ? "Đang xử lý..." : "Xác nhận duyệt"}
              </button>
              <button
                onClick={() => setSelectedAppeal(null)}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "10px",
                  backgroundColor: "#6b7280",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherAppealManagement;
