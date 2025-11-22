# Hệ thống Quản lý Điểm - Frontend

Ứng dụng React để quản lý điểm số học tập sử dụng công nghệ Blockchain.

## Tính năng

### 1. Quản lý Sinh viên

- ✅ Thêm sinh viên mới
- ✅ Xem danh sách sinh viên
- ✅ Lưu thông tin vào MongoDB

### 2. Quản lý Điểm (Database)

- ✅ Thêm điểm cho sinh viên
- ✅ Xem điểm theo mã sinh viên
- ✅ Lưu trữ trong MongoDB

### 3. Blockchain

- ✅ Kết nối ví MetaMask
- ✅ Thêm điểm lên blockchain (bất biến)
- ✅ Xem điểm từ blockchain
- ✅ Tương tác với Smart Contract

## Cài đặt

### Yêu cầu

- Node.js (v14 trở lên)
- MetaMask extension trong trình duyệt
- Backend đang chạy (http://localhost:5000)

### Các bước

1. **Cài đặt dependencies:**

```powershell
npm install
```

2. **Cấu hình môi trường:**
   - Sao chép file `.env.example` thành `.env`
   - Cập nhật các biến:
     - `REACT_APP_API_URL`: URL của backend API
     - `REACT_APP_CONTRACT_ADDRESS`: Địa chỉ contract sau khi deploy

```powershell
copy .env.example .env
```

3. **Chạy ứng dụng:**

```powershell
npm start
```

Ứng dụng sẽ chạy tại http://localhost:3000

## Cấu trúc thư mục

```
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── AddGrade.js              # Thêm điểm vào DB
│   │   ├── AddGradeBlockchain.js    # Thêm điểm lên blockchain
│   │   ├── AddStudent.js            # Thêm sinh viên
│   │   ├── BlockchainGradeViewer.js # Xem điểm từ blockchain
│   │   ├── GradeList.js             # Danh sách điểm từ DB
│   │   └── StudentList.js           # Danh sách sinh viên
│   ├── services/
│   │   ├── apiService.js            # Gọi backend API
│   │   └── web3Service.js           # Tương tác blockchain
│   ├── App.js
│   ├── App.css
│   └── index.js
├── .env.example
├── package.json
└── README.md
```

## Hướng dẫn sử dụng

### 1. Quản lý Sinh viên

- Click tab "Quản lý Sinh viên"
- Điền thông tin: Mã SV, Họ tên, Lớp
- Click "Thêm sinh viên"
- Danh sách sinh viên sẽ hiển thị bên phải

### 2. Quản lý Điểm (Database)

- Click tab "Quản lý Điểm (DB)"
- Điền: Mã SV, Môn học, Điểm (0-10)
- Click "Thêm điểm"
- Nhập mã SV để xem điểm

### 3. Blockchain

**Chuẩn bị:**

- Cài đặt MetaMask
- Kết nối với mạng test (Sepolia, Goerli) hoặc Hardhat local
- Có đủ ETH test để trả phí gas

**Sử dụng:**

- Click tab "Blockchain"
- Click "Kết nối MetaMask"
- Chọn tài khoản và cho phép kết nối
- Điền thông tin điểm (0-100)
- Click "Thêm điểm lên Blockchain"
- Xác nhận giao dịch trong MetaMask
- Chờ giao dịch được xác nhận

**Xem điểm từ Blockchain:**

- Nhập mã sinh viên
- Click "Tìm kiếm"
- Điểm sẽ hiển thị nếu có

## Kết nối với Backend

Đảm bảo backend đang chạy trước khi sử dụng frontend:

```powershell
cd ..\backend
npm run dev
```

Backend sẽ chạy tại http://localhost:5000

## Kết nối với Blockchain

### Deploy Smart Contract

1. **Compile contract:**

```powershell
cd ..
npx hardhat compile
```

2. **Deploy lên mạng local:**

```powershell
npx hardhat node
# Terminal mới:
npx hardhat run scripts/deploy.js --network localhost
```

3. **Lấy địa chỉ contract** và cập nhật vào `.env`:

```
REACT_APP_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### Cấu hình MetaMask

1. Thêm mạng Hardhat Local:

   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 31337
   - Currency: ETH

2. Import tài khoản test từ Hardhat (dùng private key)

## Lưu ý quan trọng

### Blockchain

- Mỗi giao dịch blockchain tốn phí gas
- Dữ liệu trên blockchain không thể xóa/sửa
- Chỉ owner của contract mới thêm điểm được
- Điểm trên blockchain: 0-100 (khác với DB: 0-10)

### Database

- Dữ liệu có thể chỉnh sửa
- Không tốn phí
- Phù hợp cho dữ liệu thường xuyên thay đổi

### Bảo mật

- Không commit file `.env` vào git
- Không chia sẻ private key
- Sử dụng mạng test trước khi lên mainnet

## Troubleshooting

### Lỗi kết nối Backend

```
Error: Network Error
```

**Giải pháp:** Kiểm tra backend đang chạy tại http://localhost:5000

### Lỗi MetaMask

```
MetaMask chưa được cài đặt!
```

**Giải pháp:** Cài đặt MetaMask extension

### Lỗi Contract

```
Contract chưa được khởi tạo!
```

**Giải pháp:**

1. Deploy contract
2. Cập nhật `REACT_APP_CONTRACT_ADDRESS` trong `.env`
3. Restart ứng dụng

### Lỗi CORS

```
Access-Control-Allow-Origin
```

**Giải pháp:** Backend đã cấu hình CORS, kiểm tra `backend/server.js`

## Scripts

```powershell
npm start       # Chạy development server
npm run build   # Build production
npm test        # Chạy tests
```

## Công nghệ sử dụng

- **React** 19.2.0 - UI framework
- **Web3.js** 4.16.0 - Tương tác blockchain
- **Axios** 1.12.2 - HTTP client
- **CSS3** - Styling

## Phát triển thêm

Các tính năng có thể mở rộng:

- [ ] Xác thực người dùng (Login/Register)
- [ ] Phân quyền (Admin/Teacher/Student)
- [ ] Export điểm ra PDF/Excel
- [ ] Thống kê và biểu đồ
- [ ] Tìm kiếm và lọc nâng cao
- [ ] Responsive mobile
- [ ] Dark mode
- [ ] Đa ngôn ngữ (i18n)

## License

MIT

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
