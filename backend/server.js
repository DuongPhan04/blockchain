const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
const connectDB = require("./config/db");
connectDB();

// Routes
app.use("/api", require("./routes/api"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/classes", require("./routes/classes"));
app.use("/api/subjects", require("./routes/subjects"));
app.use("/api/appeals", require("./routes/appeals"));
app.use("/api/statistics", require("./routes/statistics"));
app.use("/api/blockchain-cache", require("./routes/blockchainCache"));

const PORT = process.env.PORT || 5002;

app.listen(PORT, () => {
	console.log(`Server started on port ${PORT}`);
	// Khởi động bộ mirror blockchain -> cache nếu cấu hình đầy đủ
	try {
		const { startBlockchainMirror } = require("./config/blockchainListener");
		startBlockchainMirror();
	} catch (e) {
		console.warn("[server] Skip blockchain mirror:", e.message);
	}
});
