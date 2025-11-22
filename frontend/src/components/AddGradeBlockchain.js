import React, { useState, useEffect } from "react";
import {
  connectWallet,
  addGradeToBlockchain,
  getAccount,
  getContractOwner,
  getGradesFromBlockchain,
} from "../services/web3Service";
import { createBlockchainCacheGrade, getAllStudents, getAllSubjects, createGrade, getGradesByStudentId } from "../services/authService";
  // Helper: fetch existing grades for duplicate check
  const getGradesByStudentIdLocal = async (studentId) => {
    return await getGradesByStudentId(studentId);
  };

function AddGradeBlockchain({ onGradeAdded }) {
  const [formData, setFormData] = useState({
    studentId: "",
    subjectCode: "",
    academicYear: "",
    semester: "1",
    componentScores: [],
    finalExamScore: ""
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [account, setAccount] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [useComponentScores, setUseComponentScores] = useState(false);
  const [contractOwner, setContractOwner] = useState(null);
  const [dbDuplicate, setDbDuplicate] = useState(null);
  const [chainDuplicateCount, setChainDuplicateCount] = useState(0);
  const contractAddress = process.env.REACT_APP_CONTRACT_ADDRESS;

  useEffect(() => {
    // Kiểm tra xem đã kết nối ví chưa
    const currentAccount = getAccount();
    if (currentAccount) {
      setAccount(currentAccount);
    }
    
    // Load danh sách môn học
    loadSubjects();
  }, []);

  const loadSubjects = async () => {
    setLoadingSubjects(true);
    const result = await getAllSubjects();
    if (result.success) {
      // Chỉ lấy môn học đang active
      setSubjects(result.data.filter(s => s.isActive));
    } else {
      setMessage({ type: "error", text: "Không thể tải danh sách môn học" });
    }
    setLoadingSubjects(false);
  };

  const handleConnectWallet = async () => {
    const result = await connectWallet();
    if (result.success) {
      setAccount(result.account);
      setMessage({ type: "success", text: `Đã kết nối ví: ${result.account}` });
      // Fetch contract owner to verify permissions
      try {
        const ownerResp = await getContractOwner();
        if (ownerResp.success) {
          setContractOwner(ownerResp.owner);
          if (ownerResp.owner.toLowerCase() !== result.account.toLowerCase()) {
            setMessage({
              type: "error",
              text: "Ví hiện tại KHÔNG phải owner của smart contract. Hãy nhập ví owner để có quyền thêm điểm."
            });
          }
        }
      } catch (_) {}
    } else {
      setMessage({ type: "error", text: result.error });
    }
  };

  const handleSubjectChange = (e) => {
    const subjectCode = e.target.value;
    const subject = subjects.find(s => s.subjectCode === subjectCode);
    
    if (subject) {
      setSelectedSubject(subject);
      
      // Luôn tạo điểm thành phần = số tín chỉ
      const componentScores = [];
      const credits = subject.credits;

      for (let i = 0; i < credits; i++) {
        componentScores.push({
          name: `Điểm thành phần ${i + 1}`,
          score: "",
          weight: 30 / credits // Chia đều 30% cho các điểm thành phần
        });
      }

      setFormData({
        ...formData,
        subjectCode: subjectCode,
        componentScores: componentScores,
        finalExamScore: ""
      });
      
      // Tự động bật chế độ component scores
      setUseComponentScores(true);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleComponentScoreChange = (index, value) => {
    const newScores = [...formData.componentScores];
    newScores[index].score = value;
    setFormData({ ...formData, componentScores: newScores });
  };

  const calculateFinalScore = () => {
    // Luôn tính theo chế độ điểm thành phần + cuối kỳ
    let componentAvg = 0;
    if (formData.componentScores.length > 0) {
      const validScores = formData.componentScores.filter(c => c.score !== "");
      if (validScores.length > 0) {
        const sum = validScores.reduce((acc, c) => acc + Number(c.score), 0);
        componentAvg = sum / validScores.length;
      }
    }

    const finalExam = formData.finalExamScore ? Number(formData.finalExamScore) : 0;
    
    // Điểm thành phần 30% + Điểm cuối kỳ 70%
    return Math.round(((componentAvg * 0.3) + (finalExam * 0.7)) * 100) / 100;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!account) {
      setMessage({ type: "error", text: "Vui lòng kết nối ví trước!" });
      return;
    }
    if (contractOwner && contractOwner.toLowerCase() !== account.toLowerCase()) {
      setMessage({ type: "error", text: "Ví hiện tại không có quyền (chỉ owner mới thêm điểm)." });
      return;
    }

    setLoading(true);
    setMessage({ type: "", text: "" });

    let finalScore = 0;

    // Validate input - luôn dùng componentScores
    // Kiểm tra điểm thành phần
    const hasEmptyComponentScore = formData.componentScores.some(c => c.score === "" || c.score === null);
    if (hasEmptyComponentScore) {
      setMessage({ type: "error", text: "Vui lòng nhập đầy đủ tất cả điểm thành phần" });
      setLoading(false);
      return;
    }

    // Kiểm tra điểm cuối kỳ
    if (!formData.finalExamScore || formData.finalExamScore === "") {
      setMessage({ type: "error", text: "Vui lòng nhập điểm cuối kỳ" });
      setLoading(false);
      return;
    }

    // Validate range
    const invalidComponent = formData.componentScores.some(c => Number(c.score) < 0 || Number(c.score) > 10);
    const invalidFinal = Number(formData.finalExamScore) < 0 || Number(formData.finalExamScore) > 10;
    
    if (invalidComponent || invalidFinal) {
      setMessage({ type: "error", text: "Tất cả điểm phải từ 0 đến 10!" });
      setLoading(false);
      return;
    }

    finalScore = calculateFinalScore();

    // Chuyển điểm sang thang 100 cho blockchain
    const blockchainScore = Math.round(finalScore * 10);

    // Kiểm tra sinh viên
    const studentsResult = await getAllStudents();
    if (!studentsResult.success) {
      setMessage({ type: "error", text: "Không thể kiểm tra sinh viên. Vui lòng thử lại!" });
      setLoading(false);
      return;
    }

    const studentExists = studentsResult.data.some(
      (s) => s.studentId === formData.studentId
    );

    if (!studentExists) {
      setMessage({
        type: "error",
        text: `Sinh viên ${formData.studentId} chưa tồn tại trong hệ thống. Vui lòng tạo sinh viên trước!`,
      });
      setLoading(false);
      return;
    }

    // Reset debug duplicate state
    setDbDuplicate(null);
    setChainDuplicateCount(0);

    // Kiểm tra trùng lặp (môn đã có điểm?) qua backend DB (dùng subjectCode nếu có)
    try {
      const existingCheck = await getGradesByStudentIdLocal(formData.studentId);
      if (existingCheck.success) {
        const duplicate = existingCheck.data.find(g => {
          // Ưu tiên so sánh subjectCode nếu cả hai đều có
            if (g.subjectCode && selectedSubject.subjectCode) {
              return g.subjectCode === selectedSubject.subjectCode;
            }
            return g.subject === selectedSubject.subjectName;
        });
        if (duplicate) {
          setDbDuplicate({ subject: duplicate.subject, subjectCode: duplicate.subjectCode });
          setMessage({ type: "error", text: `Môn '${selectedSubject.subjectName}' đã có điểm, không thể thêm lại.` });
          setLoading(false);
          return;
        }
      }
    } catch (_ignore) {}

    // Kiểm tra trên blockchain (nếu muốn hạn chế thêm lần 2)
    try {
      const chainGradesResp = await getGradesFromBlockchain(formData.studentId);
      if (chainGradesResp.success) {
        const existingOnChain = chainGradesResp.grades.filter(g => g.subject === selectedSubject.subjectName && !g.isAppeal);
        if (existingOnChain.length > 0) {
          setChainDuplicateCount(existingOnChain.length);
          setMessage({ type: "error", text: `Môn '${selectedSubject.subjectName}' đã tồn tại trên blockchain (${existingOnChain.length} lần). Smart contract hiện cho phép thêm trùng, nhưng hệ thống đã chặn.` });
          setLoading(false);
          return;
        }
      }
    } catch (_) {}

    // Thêm lên blockchain
    const result = await addGradeToBlockchain(
      formData.studentId,
      selectedSubject.subjectName,
      blockchainScore
    );

    if (result.success) {
      // Lưu vào database với điểm thành phần (nếu có)
      try {
        if (useComponentScores) {
          await createGrade({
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
            score: finalScore
          });
        }

        // Lưu vào cache với đầy đủ thông tin
        await createBlockchainCacheGrade({
          studentId: formData.studentId,
          subject: selectedSubject.subjectName,
          score: blockchainScore,
          academicYear: formData.academicYear || undefined,
          semester: formData.semester ? Number(formData.semester) : undefined,
          componentScores: formData.componentScores.map(c => ({
            name: c.name,
            score: Number(c.score),
            weight: Number(c.weight)
          })),
          finalExamScore: Number(formData.finalExamScore),
          finalScore: finalScore
        });
      } catch (cacheErr) {
        console.warn("Cache/DB save failed (non-critical):", cacheErr);
      }

      setMessage({
        type: "success",
        text: `Thêm điểm lên blockchain thành công! Điểm: ${finalScore.toFixed(2)}, TX: ${result.receipt.transactionHash.substring(0, 10)}...`,
      });
      
      // Reset form
      setFormData({ 
        studentId: "", 
        subjectCode: "", 
        academicYear: "", 
        semester: "1",
        componentScores: [],
        finalExamScore: ""
      });
      setSelectedSubject(null);
      
      if (onGradeAdded) onGradeAdded();
    } else {
      setMessage({ type: "error", text: `Lỗi: ${result.error}` });
    }
    setLoading(false);
  };

  return (
    <div className="add-grade-blockchain">
      <h2>⛓️ Thêm điểm lên Blockchain</h2>

      {!account ? (
        <div className="wallet-section">
          <p>Bạn cần kết nối ví MetaMask để sử dụng chức năng này.</p>
          <button onClick={handleConnectWallet} className="connect-wallet-btn">
            🦊 Kết nối MetaMask
          </button>
        </div>
      ) : (
        <div className="wallet-info">
          <p>
            ✅ Đã kết nối: <strong>{account.substring(0, 10)}...{account.substring(account.length - 4)}</strong>
          </p>
          {contractOwner && (
            contractOwner.toLowerCase() === account.toLowerCase() ? (
              <p style={{ color: "#2f855a" }}>🔐 Quyền hợp lệ: Đây là owner smart contract.</p>
            ) : (
              <p style={{ color: "#c53030" }}>⚠️ Ví này KHÔNG phải owner. Chỉ owner mới gọi addGrade.</p>
            )
          )}
          {(!contractAddress || /^0x0{40}$/i.test(contractAddress)) && (
            <p style={{ color: "#c53030", fontWeight: 600 }}>
              ⚠️ Chưa cấu hình địa chỉ smart contract hợp lệ (REACT_APP_CONTRACT_ADDRESS). Vui lòng deploy và cập nhật `.env`.
            </p>
          )}
        </div>
      )}

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Chọn sinh viên:</label>
          <input
            type="text"
            name="studentId"
            value={formData.studentId}
            onChange={handleChange}
            required
            placeholder="Nhập mã sinh viên (VD: 101)"
            disabled={!account}
          />
        </div>

        <div className="form-group">
          <label>Chọn môn học:</label>
          <select
            value={formData.subjectCode}
            onChange={handleSubjectChange}
            required
            disabled={!account || loadingSubjects}
          >
            <option value="">-- Chọn môn học --</option>
            {subjects.map((subject) => (
              <option key={subject._id} value={subject.subjectCode}>
                {subject.subjectCode} - {subject.subjectName} ({subject.credits} TC)
              </option>
            ))}
          </select>
          {loadingSubjects && <small>Đang tải môn học...</small>}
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
                📚 Thông tin môn học
              </h4>
              <p><strong>Tên:</strong> {selectedSubject.subjectName}</p>
              <p><strong>Mã:</strong> {selectedSubject.subjectCode}</p>
              <p><strong>Tín chỉ:</strong> {selectedSubject.credits}</p>
              <p><strong>Hệ số:</strong> ×{selectedSubject.coefficient}</p>
            </div>

            {formData.componentScores.length > 0 ? (
              <div style={{ overflowX: "auto", marginTop: "20px" }}>
                <table style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  background: "white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                  borderRadius: "8px",
                  overflow: "hidden"
                }}>
                  <thead>
                    <tr style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", color: "white" }}>
                      <th style={{ padding: "15px", textAlign: "left", borderBottom: "2px solid #5a67d8" }}>Loại điểm</th>
                      <th style={{ padding: "15px", textAlign: "center", borderBottom: "2px solid #5a67d8" }}>Điểm số</th>
                      <th style={{ padding: "15px", textAlign: "center", borderBottom: "2px solid #5a67d8" }}>Tỷ trọng</th>
                      <th style={{ padding: "15px", textAlign: "center", borderBottom: "2px solid #5a67d8" }}>Đóng góp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.componentScores.map((comp, index) => {
                      const contribution = comp.score ? (Number(comp.score) * 0.3 / selectedSubject.credits).toFixed(2) : "0.00";
                      return (
                        <tr key={index} style={{ 
                          borderBottom: "1px solid #e2e8f0",
                          background: index % 2 === 0 ? "#f8f9fa" : "white"
                        }}>
                          <td style={{ padding: "12px" }}>
                            <strong>{comp.name}</strong>
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="number"
                              min="0"
                              max="10"
                              step="0.1"
                              value={comp.score}
                              onChange={(e) => handleComponentScoreChange(index, e.target.value)}
                              placeholder="0.0"
                              required
                              disabled={!account}
                              style={{
                                width: "80px",
                                padding: "8px",
                                border: "2px solid #cbd5e0",
                                borderRadius: "6px",
                                textAlign: "center",
                                fontSize: "14px"
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center", color: "#4299e1", fontWeight: "600" }}>
                            {(30 / selectedSubject.credits).toFixed(1)}%
                          </td>
                          <td style={{ padding: "12px", textAlign: "center", fontWeight: "bold", color: "#48bb78" }}>
                            {contribution}
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ background: "#fff4e6", borderTop: "2px solid #ffa500" }}>
                      <td style={{ padding: "12px" }}>
                        <strong style={{ color: "#cc7a00" }}>📘 Điểm cuối kỳ</strong>
                      </td>
                      <td style={{ padding: "12px", textAlign: "center" }}>
                        <input
                          type="number"
                          min="0"
                          max="10"
                          step="0.1"
                          value={formData.finalExamScore}
                          onChange={(e) => setFormData({ ...formData, finalExamScore: e.target.value })}
                          placeholder="0.0"
                          required
                          disabled={!account}
                          style={{
                            width: "80px",
                            padding: "8px",
                            border: "2px solid #ffa500",
                            borderRadius: "6px",
                            textAlign: "center",
                            fontSize: "14px",
                            fontWeight: "bold"
                          }}
                        />
                      </td>
                      <td style={{ padding: "12px", textAlign: "center", color: "#cc7a00", fontWeight: "600" }}>
                        70%
                      </td>
                      <td style={{ padding: "12px", textAlign: "center", fontWeight: "bold", color: "#48bb78" }}>
                        {formData.finalExamScore ? (Number(formData.finalExamScore) * 0.7).toFixed(2) : "0.00"}
                      </td>
                    </tr>
                    <tr style={{ background: "linear-gradient(135deg, #48bb78 0%, #38a169 100%)", color: "white" }}>
                      <td colSpan="3" style={{ padding: "15px", textAlign: "right", fontSize: "16px", fontWeight: "bold" }}>
                        🎯 ĐIỂM TỔNG KẾT:
                      </td>
                      <td style={{ padding: "15px", textAlign: "center", fontSize: "24px", fontWeight: "bold" }}>
                        {calculateFinalScore().toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="form-group">
                <label>Điểm (0-10):</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={formData.finalExamScore}
                  onChange={(e) => setFormData({ ...formData, finalExamScore: e.target.value })}
                  placeholder="Nhập điểm"
                  required
                  disabled={!account}
                />
              </div>
            )}
          </>
        )}

        <div className="form-group">
          <label>Năm học:</label>
          <input
            type="text"
            name="academicYear"
            value={formData.academicYear}
            onChange={handleChange}
            placeholder="VD: 2024-2025"
            disabled={!account}
          />
        </div>

        <div className="form-group">
          <label>Học kỳ:</label>
          <select name="semester" value={formData.semester} onChange={handleChange} disabled={!account}>
            <option value="1">HK1</option>
            <option value="2">HK2</option>
            <option value="3">HK3</option>
          </select>
        </div>

        <button type="submit" disabled={loading || !account || !selectedSubject} style={{ marginTop: "20px", width: "100%" }}>
          {loading ? "⏳ Đang gửi lên blockchain..." : "💾 Thêm điểm lên Blockchain"}
        </button>
      </form>
    </div>
  );
}

export default AddGradeBlockchain;
