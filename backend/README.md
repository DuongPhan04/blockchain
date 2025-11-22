# Backend — Hướng dẫn kết nối MongoDB Atlas

Bước nhanh để kết nối project backend với MongoDB Atlas:

1. Tạo tài khoản MongoDB Atlas (https://www.mongodb.com/cloud/atlas) và đăng nhập.
2. Tạo một cluster (chọn free tier nếu chỉ thử nghiệm).
3. Trong phần Database Access, tạo một Database User (username + password).
4. Trong Network Access, thêm IP của bạn vào whitelist. Để thử nhanh, có thể thêm `0.0.0.0/0` (không an toàn cho production).
5. Vào phần Clusters -> Connect -> Connect your application, sao chép connection string dạng:

   mongodb+srv://<username>:<password>@<cluster-host>/<dbname>?retryWrites=true&w=majority

6. Trong thư mục `backend`, tạo file `.env` (dựa trên `.env.example`) và dán connection string vào biến MONGO_URI (thay <username>, <password>, <dbname>, <cluster-host> bằng giá trị thực):

   MONGO_URI="mongodb+srv://myUser:myPassword@cluster0.abcd.mongodb.net/myDatabase?retryWrites=true&w=majority"
   PORT=5000

7. Cài đặt dependencies và chạy server:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

8. Kiểm tra endpoint API:
   - `GET http://localhost:5000/api/students` — trả về danh sách sinh viên (rỗng nếu chưa có dữ liệu)
   - `POST http://localhost:5000/api/students` với JSON body `{ "studentId": "S001", "name": "Nguyen Van A", "className": "CNTT" }` để tạo sinh viên.

Lưu ý bảo mật:
- Không commit file `.env` vào git. Sử dụng biến môi trường của hệ thống CI (GitHub Actions, Heroku, Vercel...) cho production.
