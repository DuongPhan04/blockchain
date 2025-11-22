const { getContract, getProvider } = require("./blockchain");
const BlockchainGrade = require("../models/BlockchainGrade");

async function backfillFromEvents() {
  try {
    const contract = getContract();
    if (!contract || !contract.getAllStudentIds) return;

    // Lấy block bắt đầu từ bản ghi cao nhất đã lưu
    const last = await BlockchainGrade.findOne({ txHash: { $exists: true } })
      .sort({ blockNumber: -1, logIndex: -1 })
      .lean();
    const fromBlock = last ? Math.max((last.blockNumber || 0) + 1, 0) : 0;

    const provider = getProvider();
    const latest = await provider.getBlockNumber();
    if (fromBlock > latest) return;

    const filter = contract.filters?.GradeAdded?.();
    const logs = await contract.queryFilter(filter, fromBlock, latest);
    if (!logs?.length) return;

    const bulk = BlockchainGrade.collection.initializeUnorderedBulkOp();
    for (const ev of logs) {
      const { args, transactionHash, blockNumber, logIndex } = ev;
      const studentId = args?.studentId ?? args?.[0];
      const subject = args?.subject ?? args?.[1];
      const score = Number(args?.score ?? args?.[2]);
      bulk.find({ txHash: transactionHash, logIndex }).upsert().replaceOne({
        studentId,
        subject,
        score,
        txHash: transactionHash,
        blockNumber,
        logIndex,
        source: "event",
      });
    }
    await bulk.execute();
    console.log(`[blockchain-listener] Backfilled ${logs.length} events from block ${fromBlock}..${latest}`);
  } catch (err) {
    console.warn("[blockchain-listener] backfill error:", err.message);
  }
}

function startLiveListener() {
  try {
    const contract = getContract();
    if (!contract || !contract.on) return;
    contract.on("GradeAdded", async (studentId, subject, score, event) => {
      try {
        const doc = {
          studentId,
          subject,
          score: Number(score),
          txHash: event?.transactionHash,
          blockNumber: event?.blockNumber,
          logIndex: event?.logIndex,
          source: "event",
        };
        await BlockchainGrade.updateOne(
          { txHash: doc.txHash, logIndex: doc.logIndex },
          { $set: doc },
          { upsert: true }
        );
        console.log("[blockchain-listener] mirrored GradeAdded:", studentId, subject, score.toString());
      } catch (e) {
        console.warn("[blockchain-listener] insert error:", e.message);
      }
    });
    console.log("[blockchain-listener] Live event listener started.");
  } catch (err) {
    console.warn("[blockchain-listener] listener init error:", err.message);
  }
}

async function startBlockchainMirror() {
  try {
    // Nếu thiếu CONTRACT_ADDRESS sẽ throw khi getContract
    const contract = getContract();
    if (!contract) return;
  } catch (e) {
    console.warn("[blockchain-listener] Contract not configured, skip mirror.");
    return;
  }

  await backfillFromEvents();
  startLiveListener();
}

module.exports = { startBlockchainMirror };
