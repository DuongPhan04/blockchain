# Hệ thống Quản lý Điểm - Blockchain

## 1. Yêu cầu hệ thống

- Node.js >= 16.x
- npm >= 8.x
- MongoDB (local hoặc cloud)
- Trình duyệt Chrome (khuyến nghị) + Extension MetaMask

## 2. Cấu trúc thư mục

```
qly_diem/
├── backend/         # API Node.js/Express, kết nối MongoDB
├── frontend/        # React UI
├── contracts/       # Smart contract Solidity
├── scripts/         # Script deploy, sync, cleanup
├── artifacts/       # Build output của Hardhat (có thể xóa khi cần)
├── cache/           # Cache Hardhat (có thể xóa khi cần)
```

## 3. Cài đặt & khởi động

### Bước 1: Clone project

```bash
git clone <link-repo>
cd qly_diem
```

### Bước 2: Cài đặt backend

```bash
cd backend
npm install
```

### Bước 3: Cài đặt frontend

```bash
cd ../frontend
npm install
```

### Bước 4: Cài đặt Hardhat & compile contract

```bash
npm install --save-dev hardhat
npx hardhat compile
```

### Bước 5: Khởi động Hardhat node (blockchain local)

```bash
npx hardhat node
```

### Bước 6: Deploy smart contract

```bash
npx hardhat run scripts/deploy.js --network localhost
```

- Copy địa chỉ contract in ra terminal vào file `.env` của frontend:
  - Tạo file `frontend/.env.local` (nếu chưa có)
  - Thêm dòng: `REACT_APP_CONTRACT_ADDRESS=<địa_chỉ_contract>`

### Bước 7: Khởi động backend

```bash
cd ../backend
npm start
```

- Mặc định chạy ở port 5002
- Đảm bảo MongoDB đã chạy (mặc định: mongodb://localhost:27017/blockchain)

### Bước 8: Khởi động frontend

```bash
cd ../frontend
npm start
```

- Mặc định chạy ở port 3000

### Bước 9: Cài đặt MetaMask & kết nối network

- Cài extension MetaMask: https://metamask.io/download/
- Thêm network Localhost 8545:
  - RPC URL: `http://127.0.0.1:8545`
  - Chain ID: `31337`
- Import tài khoản test từ Hardhat (private key in ra khi chạy `npx hardhat node`)

## 4. Sử dụng hệ thống

- Truy cập: http://localhost:3000
- Đăng nhập bằng tài khoản đã tạo (admin/sinh viên)
- Thêm điểm, phúc khảo, xem bảng xếp hạng, thống kê, xuất báo cáo
- Khi cần ghi điểm/phúc khảo lên blockchain, nhấn "Kết nối MetaMask" và xác nhận giao dịch

## 5. Dọn dẹp project (giải phóng bộ nhớ)

```powershell
powershell -ExecutionPolicy Bypass -File .\cleanup-dev.ps1
```

## 6. Lưu ý

- Nếu gặp lỗi MetaMask, xem file `HUONG_DAN_SUA_LOI_METAMASK.md`
- Nếu RAM cao, xóa thư mục `artifacts`, `cache`, `node_modules` rồi cài lại bằng `npm install`
- Đảm bảo backend, frontend, hardhat node đều đang chạy

## 7. Liên hệ hỗ trợ

- Gửi issue lên repo hoặc liên hệ admin nhóm
- ✅ Bcrypt password hashing
- ✅ Phân quyền theo vai trò (Teacher/Student)
- ✅ Protected routes

#### 💾 Data Persistence (Data Lite)

- ✅ Cache MongoDB cho blockchain data
- ✅ Auto-save khi thêm điểm
- ✅ Fallback tự động (Blockchain → Cache → DB)
- ✅ Snapshot blockchain data

### 🛠️ Công nghệ sử dụng

#### Backend

- **Node.js** + **Express** - REST API server
- **MongoDB** + **Mongoose** - NoSQL database
- **JWT** - Authentication & authorization
- **Bcrypt** - Password hashing
- **Ethers.js** - Blockchain interaction

#### Frontend

- **React** - UI library
- **Web3.js** - Blockchain wallet integration
- **Axios** - HTTP client
- **CSS3** - Modern styling với gradients

#### Blockchain

- **Solidity** - Smart contract language
- **Hardhat** - Development environment
- **MetaMask** - Wallet provider

## 🚀 Cài đặt & Triển khai

### Yêu cầu hệ thống

```
Node.js      >= 14.0.0
MongoDB      Atlas hoặc Local
MetaMask     Browser extension
Git          Latest version
```

### 1. Clone project

```powershell
cd C:\Users\WIN10\hoc_ki_7\lap_trinh_blockchain\qly_diem
```

### 2. Cài đặt Backend

```powershell
cd backend
npm install
```

Tạo file `.env`:

```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority
PORT=5002
JWT_SECRET=your_super_secret_key_change_this
```

⚠️ **Lưu ý:** Port mặc định là **5002**, không phải 5000!

Chạy backend:

```powershell
npm run dev
```

### 3. Cài đặt Frontend

```powershell
cd ..\frontend
npm install
```

Tạo file `.env`:

```
REACT_APP_API_URL=http://localhost:5002/api
REACT_APP_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

⚠️ **Lưu ý:** Backend chạy ở port **5002**!

Chạy frontend:

```powershell
npm start
```

### 4. Deploy Smart Contract

Cài đặt Hardhat:

```powershell
cd ..
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
```

Compile contract:

```powershell
npx hardhat compile
```

Tạo file `scripts/deploy.js`:

```javascript
async function main() {
  const GradeContract = await ethers.getContractFactory("GradeContract");
  const contract = await GradeContract.deploy();
  await contract.deployed();
  console.log("Contract deployed to:", contract.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

Chạy local blockchain:

```powershell
npx hardhat node
```

Terminal mới, deploy contract:

```powershell
npx hardhat run scripts/deploy.js --network localhost
```

Lưu địa chỉ contract vào `frontend/.env`:

```
REACT_APP_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

## 📁 Cấu trúc dự án

```
qly_diem/
├── backend/
│   ├── config/
│   │   └── db.js              # Kết nối MongoDB
│   ├── models/
│   │   ├── Student.js         # Schema sinh viên
│   │   └── Grade.js           # Schema điểm
│   ├── routes/
│   │   └── api.js             # API endpoints
│   ├── server.js              # Main server
│   ├── package.json
│   ├── .env
│   └── README.md
│
├── contracts/
│   └── GradeContract.sol      # Smart contract
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AddStudent.js
│   │   │   ├── StudentList.js
│   │   │   ├── AddGrade.js
│   │   │   ├── GradeList.js
│   │   │   ├── AddGradeBlockchain.js
│   │   │   └── BlockchainGradeViewer.js
│   │   ├── services/
│   │   │   ├── apiService.js   # Backend API calls
│   │   │   └── web3Service.js  # Blockchain interaction
│   │   ├── App.js
│   │   └── App.css
│   ├── package.json
│   ├── .env
│   └── README.md
│
├── scripts/
│   └── deploy.js              # Deploy script
├── hardhat.config.js
└── README.md
```

## 🔧 API Endpoints

### Authentication (Public)

- `POST /api/auth/register` - Đăng ký tài khoản mới
  ```json
  {
    "username": "teacher1",
    "email": "teacher@example.com",
    "password": "123456",
    "fullName": "Nguyễn Văn Giáo",
    "role": "teacher"
  }
  ```
- `POST /api/auth/login` - Đăng nhập
  ```json
  {
    "username": "teacher1",
    "password": "123456"
  }
  ```
- `GET /api/auth/me` - Lấy thông tin user hiện tại (cần token)

### Students (Cần đăng nhập)

- `GET /api/students` - Lấy tất cả sinh viên (cần token)
- `POST /api/students` - Thêm sinh viên mới (**chỉ teacher**)
  ```json
  {
    "studentId": "SV001",
    "name": "Nguyễn Văn A",
    "className": "CNTT K15"
  }
  ```

### Grades (Cần đăng nhập)

- `GET /api/grades/:studentId` - Lấy điểm (**student chỉ xem của mình**)
- `POST /api/grades` - Thêm điểm mới (**chỉ teacher**)
  ```json
  {
    "studentId": "SV001",
    "subject": "Blockchain",
    "score": 8.5
  }
  ```

**Header yêu cầu:**

```
Authorization: Bearer <JWT_TOKEN>
```

## 🔐 Smart Contract Methods

```solidity
// Thêm điểm (chỉ owner)
addGrade(string studentId, string subject, uint8 score)

// Xem điểm
getGrades(string studentId) returns (Grade[])

// Lấy owner
owner() returns (address)
```

## 📱 Sử dụng

### 1. Khởi động hệ thống

Terminal 1 - Backend:

```powershell
cd backend
npm run dev
```

Terminal 2 - Hardhat Node:

```powershell
npx hardhat node
```

Terminal 3 - Frontend:

```powershell
cd frontend
npm start
```

### 2. Cấu hình MetaMask

- Thêm mạng Hardhat Local:

  - RPC URL: http://127.0.0.1:8545
  - Chain ID: 31337
  - Currency: ETH

- Import account từ Hardhat (private key từ terminal Hardhat node)

### 3. Sử dụng ứng dụng

#### Bước 1: Đăng ký tài khoản

1. Mở http://localhost:3000
2. Click "Đăng ký ngay"
3. **Đăng ký Giáo viên** (để thêm sinh viên/điểm):
   - Chọn vai trò: **Giáo viên**
   - Điền thông tin (không cần mã SV)
4. **Đăng ký Sinh viên** (để xem điểm):
   - Chọn vai trò: **Sinh viên**
   - Điền mã sinh viên (ví dụ: SV001)

#### Bước 2: Đăng nhập

1. Nhập tên đăng nhập và mật khẩu
2. Hệ thống tự động phân quyền theo vai trò

#### Bước 3: Sử dụng theo vai trò

**Giáo viên:**

- Tab "Quản lý Sinh viên": Thêm sinh viên
- Tab "Quản lý Điểm (DB)": Thêm điểm vào MongoDB
- Tab "Blockchain": Thêm điểm lên blockchain, xem điểm

**Sinh viên:**

- Tự động hiển thị điểm của mình
- Không thể thêm/sửa dữ liệu
- Có thể xem điểm từ blockchain

📖 **Chi tiết:** Xem file [AUTH_GUIDE.md](./AUTH_GUIDE.md)

## ⚠️ Lưu ý

### Blockchain

- Dữ liệu trên blockchain **KHÔNG THỂ XÓA/SỬA**
- Mỗi giao dịch tốn **phí gas**
- Chỉ **owner** mới thêm điểm được
- Điểm blockchain: **0-100**

### Database

- Dữ liệu có thể chỉnh sửa
- Không tốn phí
- Điểm database: **0-10**

### Bảo mật

- **KHÔNG** commit file `.env`
- **KHÔNG** share private key
- Dùng mạng test trước khi lên mainnet

## 🐛 Troubleshooting

### Backend không kết nối MongoDB

- Kiểm tra MONGO_URI trong `.env`
- Kiểm tra Network Access trong Atlas
- Kiểm tra Database User credentials

### Frontend không gọi được API

- Đảm bảo backend đang chạy port 5000
- Kiểm tra CORS trong `backend/server.js`
- Kiểm tra REACT_APP_API_URL trong `frontend/.env`

### MetaMask không kết nối

- Cài đặt MetaMask extension
- Thêm mạng Hardhat Local
- Import account test

### Contract lỗi

- Đảm bảo đã compile: `npx hardhat compile`
- Đảm bảo đã deploy và lấy địa chỉ đúng
- Cập nhật REACT_APP_CONTRACT_ADDRESS
- Restart frontend

## 🎓 Học tập

### Tài liệu tham khảo

- [Solidity Docs](https://docs.soliditylang.org/)
- [Hardhat Docs](https://hardhat.org/docs)
- [Web3.js Docs](https://web3js.readthedocs.io/)
- [React Docs](https://react.dev/)
- [MongoDB Atlas](https://www.mongodb.com/docs/atlas/)

## 📝 License

MIT

---

**Tác giả:** Sinh viên CNTT  
**Năm:** 2025  
**Môn học:** Lập trình Blockchain
