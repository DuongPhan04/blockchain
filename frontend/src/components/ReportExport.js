import React, { useState } from "react";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { 
  getStatisticsByStudent,
  getStatisticsByStudentBlockchain,
  getBlockchainCacheStats
} from "../services/authService";

function ReportExport() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [data, setData] = useState([]);
  const [useBlockchain, setUseBlockchain] = useState(true);

  const loadData = async () => {
    setLoading(true);
    let result;
    
    if (useBlockchain) {
      // Try blockchain first
      result = await getStatisticsByStudentBlockchain();
      if (!result.success) {
        // Fallback to cache
        const cacheResult = await getBlockchainCacheStats();
        if (cacheResult.success && cacheResult.data && cacheResult.data.byStudent) {
          result = { success: true, data: cacheResult.data.byStudent };
        }
      }
      // Final fallback to DB
      if (!result.success) {
        result = await getStatisticsByStudent();
      }
    } else {
      result = await getStatisticsByStudent();
    }
    
    if (result.success) {
      setData(result.data || []);
      setMessage({ type: "success", text: "Tải dữ liệu thành công!" });
    } else {
      setMessage({ type: "error", text: "Lỗi tải dữ liệu: " + result.error });
    }
    setLoading(false);
  };

  const exportToPDF = () => {
    if (data.length === 0) {
      setMessage({ type: "error", text: "Chưa có dữ liệu để xuất!" });
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Title
    doc.setFontSize(18);
    doc.text("📊 BÁO CÁO THỐNG KÊ ĐIỂM SỐ", pageWidth / 2, 20, { align: "center" });
    
    // Date
    doc.setFontSize(11);
    const now = new Date();
    doc.text(`Ngày lập: ${now.toLocaleDateString('vi-VN')}`, pageWidth / 2, 28, { align: "center" });
    
    // Table
    const headers = ["MSSV", "Tên Sinh Viên", "Số Điểm", "Trung Bình", "Cao Nhất", "Thấp Nhất"];
    const rows = data.map(student => [
      student.studentId,
      student.name,
      student.totalGrades,
      student.averageScore.toFixed(2),
      student.maxScore,
      student.minScore,
    ]);

    doc.autoTable({
      head: [headers],
      body: rows,
      startY: 40,
      theme: "grid",
      headStyles: {
        fillColor: [102, 126, 234],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center",
      },
      bodyStyles: {
        textColor: [50, 50, 50],
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
      columnStyles: {
        2: { halign: "center" },
        3: { halign: "center" },
        4: { halign: "center" },
        5: { halign: "center" },
      },
      didDrawPage: function(data) {
        if (data.pageNumber > 1) {
          doc.text("Trang " + data.pageNumber, pageWidth / 2, pageHeight - 10, { align: "center" });
        }
      },
    });

    doc.save("BaoCaoThongKeDiem.pdf");
    setMessage({ type: "success", text: "✅ Xuất PDF thành công!" });
  };

  const exportToExcel = () => {
    if (data.length === 0) {
      setMessage({ type: "error", text: "Chưa có dữ liệu để xuất!" });
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(data.map(student => ({
      "MSSV": student.studentId,
      "Tên Sinh Viên": student.name,
      "Số Điểm": student.totalGrades,
      "Trung Bình": student.averageScore.toFixed(2),
      "Cao Nhất": student.maxScore,
      "Thấp Nhất": student.minScore,
    })));

    // Set column widths
    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 25 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Thống Kê Điểm");
    XLSX.writeFile(workbook, "BaoCaoThongKeDiem.xlsx");
    setMessage({ type: "success", text: "✅ Xuất Excel thành công!" });
  };

  return (
    <div className="report-export">
      <h2>📄 Xuất Báo Cáo Điểm</h2>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <div className="report-section">
        <h3>Nguồn dữ liệu</h3>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "1rem" }}>
          <label>Database</label>
          <input
            type="checkbox"
            checked={useBlockchain}
            onChange={(e) => setUseBlockchain(e.target.checked)}
          />
          <label>Blockchain</label>
        </div>
      </div>

      <div className="report-section">
        <h3>Bước 1: Tải Dữ Liệu</h3>
        <button
          onClick={loadData}
          disabled={loading}
          className="btn-load"
        >
          {loading ? "⏳ Đang tải..." : "📥 Tải Dữ Liệu"}
        </button>
        {data.length > 0 && (
          <p className="info-text">✅ Đã tải {data.length} sinh viên</p>
        )}
      </div>

      <div className="report-section">
        <h3>Bước 2: Chọn Định Dạng Xuất</h3>
        <div className="export-buttons">
          <button
            onClick={exportToPDF}
            disabled={data.length === 0 || loading}
            className="btn-export pdf"
          >
            📕 Xuất PDF
          </button>
          <button
            onClick={exportToExcel}
            disabled={data.length === 0 || loading}
            className="btn-export excel"
          >
            📗 Xuất Excel
          </button>
        </div>
      </div>

      {data.length > 0 && (
        <div className="report-section">
          <h3>Danh Sách Sinh Viên ({data.length})</h3>
          <div className="report-table-container">
            <table className="report-table">
              <thead>
                <tr>
                  <th>MSSV</th>
                  <th>Tên Sinh Viên</th>
                  <th>Số Điểm</th>
                  <th>Trung Bình</th>
                  <th>Cao Nhất</th>
                  <th>Thấp Nhất</th>
                </tr>
              </thead>
              <tbody>
                {data.map((student) => (
                  <tr key={student.studentId}>
                    <td>{student.studentId}</td>
                    <td>{student.name}</td>
                    <td>{student.totalGrades}</td>
                    <td className="avg">{student.averageScore.toFixed(2)}</td>
                    <td className="max">{student.maxScore}</td>
                    <td className="min">{student.minScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportExport;
