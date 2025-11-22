// Run with: node backend/scripts/snapshotBlockchain.js
require("dotenv").config({ path: require("path").resolve(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const { getContract } = require("../config/blockchain");
const BlockchainGrade = require("../models/BlockchainGrade");

async function main() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { dbName: "blockchain" });
    console.log("✅ MongoDB connected for snapshot");

    const contract = getContract();
    if (!contract || !contract.getAllStudentIds) {
      throw new Error("Contract not configured or missing getAllStudentIds");
    }

    const studentIds = await contract.getAllStudentIds();
    const docs = [];
    for (const studentId of studentIds) {
      const grades = await contract.getGrades(studentId);
      for (const g of grades) {
        const subject = g.subject ?? g[0];
        const score = Number(g.score ?? g[1]);
        docs.push({ studentId, subject, score, source: "snapshot" });
      }
    }

    await BlockchainGrade.deleteMany({});
    if (docs.length) await BlockchainGrade.insertMany(docs, { ordered: false });
    console.log(`🗂️ Snapshot stored: ${docs.length} records.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌ Snapshot error:", err);
    process.exit(1);
  }
}

main();
