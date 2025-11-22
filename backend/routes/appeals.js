const express = require("express");
const router = express.Router();
const Appeal = require("../models/Appeal");
const { authenticate, authorize } = require("../middleware/auth");

// @route   POST /api/appeals
// @desc    Tạo yêu cầu phúc khảo (sinh viên)
// @access  Private (Student)
router.post("/", authenticate, async (req, res) => {
  try {
    const { subject, gradeType, componentIndex, originalScore, reason, gradeIndex, academicYear, semester } = req.body;
    const user = req.user;

    // Kiểm tra sinh viên chỉ được phúc khảo điểm của chính mình
    if (user.role !== "student" || !user.studentId) {
      return res.status(403).json({ message: "Chỉ sinh viên mới có thể gửi yêu cầu phúc khảo" });
    }

    // Validate gradeType
    if (!["component", "final", "total"].includes(gradeType)) {
      return res.status(400).json({ message: "Loại điểm không hợp lệ" });
    }

    // Kiểm tra đã có yêu cầu phúc khảo pending cho môn này chưa
    const existingAppeal = await Appeal.findOne({
      studentId: user.studentId,
      subject,
      gradeType,
      componentIndex: gradeType === "component" ? componentIndex : null,
      academicYear,
      semester,
      status: "pending",
    });

    if (existingAppeal) {
      return res.status(400).json({ 
        message: "Bạn đã có yêu cầu phúc khảo đang chờ duyệt cho loại điểm này của môn này" 
      });
    }

    const appeal = new Appeal({
      studentId: user.studentId,
      subject,
      gradeType,
      componentIndex: gradeType === "component" ? componentIndex : null,
      originalScore,
      reason,
      gradeIndex,
      academicYear,
      semester,
    });

    await appeal.save();
    res.status(201).json({ 
      message: "Gửi yêu cầu phúc khảo thành công", 
      data: appeal 
    });
  } catch (error) {
    console.error("Error creating appeal:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

// @route   GET /api/appeals
// @desc    Lấy danh sách yêu cầu phúc khảo
// @access  Private
router.get("/", authenticate, async (req, res) => {
  try {
    const user = req.user;
    let query = {};

    // Sinh viên chỉ thấy phúc khảo của mình
    if (user.role === "student") {
      query.studentId = user.studentId;
    }
    // Giáo viên thấy tất cả

    const { status } = req.query;
    if (status) {
      query.status = status;
    }

    const appeals = await Appeal.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: appeals });
  } catch (error) {
    console.error("Error fetching appeals:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

// @route   GET /api/appeals/:id
// @desc    Lấy chi tiết một yêu cầu phúc khảo
// @access  Private
router.get("/:id", authenticate, async (req, res) => {
  try {
    const appeal = await Appeal.findById(req.params.id);
    
    if (!appeal) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu phúc khảo" });
    }

    // Kiểm tra quyền: sinh viên chỉ xem phúc khảo của mình
    if (req.user.role === "student" && appeal.studentId !== req.user.studentId) {
      return res.status(403).json({ message: "Bạn không có quyền xem yêu cầu này" });
    }

    res.json({ success: true, data: appeal });
  } catch (error) {
    console.error("Error fetching appeal:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

// @route   PUT /api/appeals/:id/approve
// @desc    Duyệt yêu cầu phúc khảo (giáo viên)
// @access  Private (Teacher)
router.put("/:id/approve", authenticate, authorize("teacher"), async (req, res) => {
  try {
    const { appealScore, reviewNote } = req.body;
    
    if (!appealScore || appealScore < 0 || appealScore > 100) {
      return res.status(400).json({ message: "Điểm phúc khảo không hợp lệ (0-100)" });
    }

    const appeal = await Appeal.findById(req.params.id);
    
    if (!appeal) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu phúc khảo" });
    }

    if (appeal.status !== "pending") {
      return res.status(400).json({ message: "Yêu cầu này đã được xử lý" });
    }

    appeal.status = "approved";
    appeal.appealScore = appealScore;
    appeal.reviewedBy = req.user.username;
    appeal.reviewedAt = new Date();
    appeal.reviewNote = reviewNote || "";

    await appeal.save();

    res.json({ 
      success: true, 
      message: "Đã duyệt yêu cầu phúc khảo", 
      data: appeal 
    });
  } catch (error) {
    console.error("Error approving appeal:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

// @route   PUT /api/appeals/:id/reject
// @desc    Từ chối yêu cầu phúc khảo (giáo viên)
// @access  Private (Teacher)
router.put("/:id/reject", authenticate, authorize("teacher"), async (req, res) => {
  try {
    const { reviewNote } = req.body;

    const appeal = await Appeal.findById(req.params.id);
    
    if (!appeal) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu phúc khảo" });
    }

    if (appeal.status !== "pending") {
      return res.status(400).json({ message: "Yêu cầu này đã được xử lý" });
    }

    appeal.status = "rejected";
    appeal.reviewedBy = req.user.username;
    appeal.reviewedAt = new Date();
    appeal.reviewNote = reviewNote || "";

    await appeal.save();

    res.json({ 
      success: true, 
      message: "Đã từ chối yêu cầu phúc khảo", 
      data: appeal 
    });
  } catch (error) {
    console.error("Error rejecting appeal:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

// @route   PUT /api/appeals/:id/blockchain
// @desc    Cập nhật blockchain transaction hash sau khi thêm điểm phúc khảo lên blockchain
// @access  Private (Teacher)
router.put("/:id/blockchain", authenticate, authorize("teacher"), async (req, res) => {
  try {
    const { txHash } = req.body;

    const appeal = await Appeal.findById(req.params.id);
    
    if (!appeal) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu phúc khảo" });
    }

    if (appeal.status !== "approved") {
      return res.status(400).json({ message: "Chỉ có thể cập nhật blockchain cho yêu cầu đã được duyệt" });
    }

    appeal.blockchainTxHash = txHash;
    await appeal.save();

    res.json({ 
      success: true, 
      message: "Đã cập nhật blockchain transaction hash", 
      data: appeal 
    });
  } catch (error) {
    console.error("Error updating blockchain hash:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

// @route   DELETE /api/appeals/:id
// @desc    Xóa yêu cầu phúc khảo (chỉ khi pending và của chính mình)
// @access  Private (Student)
router.delete("/:id", authenticate, async (req, res) => {
  try {
    const appeal = await Appeal.findById(req.params.id);
    
    if (!appeal) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu phúc khảo" });
    }

    // Chỉ cho phép xóa yêu cầu pending của chính mình
    if (req.user.role === "student" && appeal.studentId !== req.user.studentId) {
      return res.status(403).json({ message: "Bạn không có quyền xóa yêu cầu này" });
    }

    if (appeal.status !== "pending") {
      return res.status(400).json({ message: "Chỉ có thể xóa yêu cầu đang chờ duyệt" });
    }

    await Appeal.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Đã xóa yêu cầu phúc khảo" });
  } catch (error) {
    console.error("Error deleting appeal:", error);
    res.status(500).json({ message: "Lỗi server", error: error.message });
  }
});

module.exports = router;
