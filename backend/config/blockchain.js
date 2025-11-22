const { ethers } = require("ethers");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

if (!CONTRACT_ADDRESS) {
  console.warn("[blockchain] CONTRACT_ADDRESS is not set. Set it in backend/.env");
}

// Load ABI from artifacts
const artifactPath = path.resolve(__dirname, "..", "..", "artifacts", "contracts", "GradeContract.sol", "GradeContract.json");
let abi;
try {
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  abi = artifact.abi;
} catch (err) {
  console.error("[blockchain] Failed to load ABI:", err.message);
  abi = [];
}

let provider;
let contract;

function getProvider() {
  if (!provider) {
    provider = new ethers.JsonRpcProvider(RPC_URL);
  }
  return provider;
}

function getContract() {
  if (!contract) {
    const prov = getProvider();
    contract = new ethers.Contract(CONTRACT_ADDRESS, abi, prov);
  }
  return contract;
}

module.exports = {
  getProvider,
  getContract,
};
