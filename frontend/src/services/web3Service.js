import { Web3 } from "web3";

let web3;
let contract;
let account;

// ABI của GradeContract - Updated với phúc khảo
const contractABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "string",
        "name": "studentId",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "subject",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "newScore",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "reason",
        "type": "string"
      }
    ],
    "name": "AppealSubmitted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "string",
        "name": "studentId",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "subject",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "score",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "isAppeal",
        "type": "bool"
      }
    ],
    "name": "GradeAdded",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "studentId",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "subject",
        "type": "string"
      },
      {
        "internalType": "uint8",
        "name": "newScore",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "originalIndex",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "reason",
        "type": "string"
      }
    ],
    "name": "addAppealGrade",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "studentId",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "subject",
        "type": "string"
      },
      {
        "internalType": "uint8",
        "name": "score",
        "type": "uint8"
      }
    ],
    "name": "addGrade",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getAllStudentIds",
    "outputs": [
      {
        "internalType": "string[]",
        "name": "",
        "type": "string[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "studentId",
        "type": "string"
      }
    ],
    "name": "getGrades",
    "outputs": [
      {
        "components": [
          {
            "internalType": "string",
            "name": "subject",
            "type": "string"
          },
          {
            "internalType": "uint8",
            "name": "score",
            "type": "uint8"
          },
          {
            "internalType": "uint256",
            "name": "timestamp",
            "type": "uint256"
          },
          {
            "internalType": "bool",
            "name": "isAppeal",
            "type": "bool"
          },
          {
            "internalType": "uint256",
            "name": "originalIndex",
            "type": "uint256"
          },
          {
            "internalType": "string",
            "name": "appealReason",
            "type": "string"
          }
        ],
        "internalType": "struct GradeContract.Grade[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "studentGrades",
    "outputs": [
      {
        "internalType": "string",
        "name": "subject",
        "type": "string"
      },
      {
        "internalType": "uint8",
        "name": "score",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isAppeal",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "originalIndex",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "appealReason",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

// Địa chỉ contract sau khi deploy (cần cập nhật)
const contractAddress =
  process.env.REACT_APP_CONTRACT_ADDRESS ||
  "0x0000000000000000000000000000000000000000";

export const connectWallet = async () => {
  try {
    if (!window.ethereum) {
      return { 
        success: false, 
        error: "MetaMask chưa được cài đặt! Vui lòng cài extension MetaMask." 
      };
    }

    web3 = new Web3(window.ethereum);
    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });
    
    if (!accounts || accounts.length === 0) {
      return { success: false, error: "Không tìm thấy tài khoản MetaMask!" };
    }

    account = accounts[0];

    // Khởi tạo contract
    contract = new web3.eth.Contract(contractABI, contractAddress);

    return { success: true, account };
  } catch (error) {
    console.error("Connect wallet error:", error);
    if (error.code === 4001) {
      return { success: false, error: "Bạn đã từ chối kết nối ví!" };
    }
    return { success: false, error: `Lỗi kết nối: ${error.message}` };
  }
};

export const getAccount = () => {
  return account;
};

export const addGradeToBlockchain = async (studentId, subject, score) => {
  try {
    if (!contract || !account) {
      throw new Error("Vui lòng kết nối ví trước!");
    }

    const receipt = await contract.methods
      .addGrade(studentId, subject, score)
      .send({ from: account });

    return { success: true, receipt };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getGradesFromBlockchain = async (studentId) => {
  try {
    // Tự động khởi tạo contract nếu chưa có (cho việc đọc dữ liệu)
    if (!contract) {
      // Kết nối trực tiếp tới Hardhat local network
      const localWeb3 = new Web3("http://127.0.0.1:8545");
      contract = new localWeb3.eth.Contract(contractABI, contractAddress);
    }

    const grades = await contract.methods.getGrades(studentId).call();
    return { success: true, grades };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getContractOwner = async () => {
  try {
    if (!contract) {
      throw new Error("Contract chưa được khởi tạo!");
    }

    const owner = await contract.methods.owner().call();
    return { success: true, owner };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Thêm điểm phúc khảo lên blockchain
export const addAppealGradeToBlockchain = async (
  studentId, 
  subject, 
  newScore, 
  originalIndex, 
  reason
) => {
  try {
    if (!contract || !account) {
      throw new Error("Vui lòng kết nối ví trước!");
    }

    const receipt = await contract.methods
      .addAppealGrade(studentId, subject, newScore, originalIndex, reason)
      .send({ from: account });

    return { success: true, receipt };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
