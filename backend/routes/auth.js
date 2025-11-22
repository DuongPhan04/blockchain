const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Secret key cho JWT (nên lưu trong .env)
const JWT_SECRET =
  process.env.JWT_SECRET || "your_jwt_secret_key_change_this_in_production";

// @route   POST /api/auth/register
// @desc    Đăng ký user mới (chỉ teacher được đăng ký)
router.post("/register", async (req, res) => {
  try {
    const { username, email, password, role, fullName, studentId } = req.body;

    // Chỉ cho phép đăng ký tài khoản TEACHER
    // Sinh viên sẽ được tạo bởi giáo viên qua API /create-student
    if (role === "student") {
      return res.status(403).json({
        success: false,
        message:
          "Sinh viên không thể tự đăng ký. Vui lòng liên hệ giáo viên để cấp tài khoản.",
      });
    }

    if (role !== "teacher") {
      return res.status(400).json({
        success: false,
        message: 'Vai trò không hợp lệ. Chỉ có "teacher" được phép đăng ký.',
      });
    }

    // Kiểm tra user đã tồn tại
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Username hoặc email đã tồn tại",
      });
    }

    // Tạo user mới (chỉ teacher)
    const user = new User({
      username,
      email,
      password,
      role: "teacher",
      fullName,
    });

    await user.save();

    // Tạo JWT token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        username: user.username,
        studentId: user.studentId,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        studentId: user.studentId,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng ký",
    });
  }
});

// @route   POST /api/auth/login
// @desc    Đăng nhập
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    // Tìm user
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Tên đăng nhập hoặc mật khẩu không đúng",
      });
    }

    // Kiểm tra password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Tên đăng nhập hoặc mật khẩu không đúng",
      });
    }

    // Tạo JWT token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        username: user.username,
        studentId: user.studentId,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        studentId: user.studentId,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập",
    });
  }
});

// @route   GET /api/auth/me
// @desc    Lấy thông tin user hiện tại
router.get("/me", async (req, res) => {
  try {
    // Lấy token từ header
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Không có token",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User không tồn tại",
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        studentId: user.studentId,
      },
    });
  } catch (error) {
    console.error("Auth me error:", error);
    res.status(401).json({
      success: false,
      message: "Token không hợp lệ",
    });
  }
});

// @route   POST /api/auth/create-student
// @desc    Giáo viên tạo tài khoản cho sinh viên
// @access  Private (chỉ teacher)
const auth = require("../middleware/auth");
const Student = require("../models/Student");

router.post(
  "/create-student",
  auth.auth,
  auth.authorize("teacher"),
  async (req, res) => {
    try {
      const { username, email, password, fullName, studentId, className } =
        req.body;

      // Validate input
      if (!username || !email || !password || !fullName || !studentId) {
        return res.status(400).json({
          success: false,
          message:
            "Thiếu thông tin cần thiết (username, email, password, fullName, studentId)",
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: "Mật khẩu phải có ít nhất 6 ký tự",
        });
      }

      // Kiểm tra user đã tồn tại
      const existingUser = await User.findOne({
        $or: [{ email }, { username }, { studentId }],
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Username, email hoặc mã sinh viên đã tồn tại",
        });
      }

      // Kiểm tra Student đã tồn tại
      const existingStudent = await Student.findOne({ studentId });
      if (existingStudent) {
        return res.status(400).json({
          success: false,
          message: "Mã sinh viên đã tồn tại trong hệ thống",
        });
      }

      // Tạo user mới (role = student)
      const user = new User({
        username,
        email,
        password,
        role: "student",
        fullName,
        studentId,
      });

      await user.save();

      // Tự động tạo document Student để đồng bộ dữ liệu
      const student = new Student({
        studentId,
        name: fullName,
        className: className || "N/A",
      });

      await student.save();
      // Nếu className hợp lệ (không phải N/A), tăng studentCount của lớp tương ứng
      try {
        if (className && className !== "N/A") {
          const Class = require("../models/Class");
          await Class.findOneAndUpdate(
            { className },
            { $inc: { studentCount: 1 } },
            { new: true }
          );
        }
      } catch (e) {
        console.error("Failed to increment class studentCount:", e.message);
      }

      // Tạo JWT token
      const token = jwt.sign(
        {
          id: user._id,
          role: user.role,
          username: user.username,
          studentId: user.studentId,
        },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      res.status(201).json({
        success: true,
        message: `Tài khoản sinh viên ${username} (${studentId}) đã được tạo thành công!`,
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          studentId: user.studentId,
        },
      });
    } catch (error) {
      console.error("Create student error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi server khi tạo tài khoản sinh viên",
      });
    }
  }
);

module.exports = router;
