# Hướng dẫn sửa lỗi "Failed to connect to MetaMask"

## Nguyên nhân

Lỗi này xuất hiện khi:

1. MetaMask extension chưa được cài đặt
2. MetaMask bị lỗi hoặc conflict
3. Chưa kết nối đúng network Localhost

## Giải pháp

### Bước 1: Cài đặt MetaMask (nếu chưa có)

1. Mở trình duyệt Chrome/Brave/Edge
2. Vào https://metamask.io/download/
3. Cài extension MetaMask
4. Tạo ví mới hoặc import ví

### Bước 2: Kết nối network Localhost

1. Mở MetaMask extension
2. Click vào dropdown network (góc trên bên trái)
3. Chọn "Add network" → "Add a network manually"
4. Nhập thông tin:
   - **Network name:** Localhost 8545
   - **RPC URL:** http://127.0.0.1:8545
   - **Chain ID:** 31337
   - **Currency symbol:** ETH
5. Click "Save"

### Bước 3: Import tài khoản test từ Hardhat

1. Chạy `npx hardhat node` để xem danh sách private keys
2. Trong MetaMask, click biểu tượng tròn → "Import Account"
3. Dán private key của account #0 (thường bắt đầu bằng 0xac0...)
4. Click "Import"

### Bước 4: Reload trang web

1. Nhấn `Ctrl + Shift + R` để xóa cache và reload
2. Hoặc mở DevTools (F12) → Application → Clear storage → "Clear site data"

### Bước 5: Kết nối ví trong app

1. Vào trang "Quản lý Phúc khảo" hoặc "Thêm điểm Blockchain"
2. Click nút "🦊 Kết nối MetaMask"
3. Chọn tài khoản trong popup MetaMask
4. Click "Connect"

## Nếu vẫn lỗi

### Cách 1: Reset MetaMask

1. Mở MetaMask → Settings → Advanced
2. Kéo xuống dưới → "Reset account"
3. Confirm và reload trang

### Cách 2: Disable/Enable extension

1. Vào `chrome://extensions/`
2. Tắt MetaMask
3. Bật lại MetaMask
4. Reload trang web

### Cách 3: Xóa cache browser

```powershell
# Hoặc xóa cache frontend
cd frontend
Remove-Item -Recurse -Force node_modules\.cache -ErrorAction SilentlyContinue
npm start
```

## Lưu ý quan trọng

- **KHÔNG CẦN** kết nối MetaMask để xem danh sách phúc khảo
- **CHỈ CẦN** kết nối MetaMask khi duyệt phúc khảo và thêm điểm lên blockchain
- Nếu chỉ muốn xem danh sách, bỏ qua lỗi này và dùng bình thường
