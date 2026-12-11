# Goaltrack — Bản Đồ Hành Trình Chinh Phục Mục Tiêu (Desktop)

**Goaltrack** là ứng dụng thiết lập mục tiêu lớn và chia nhỏ lộ trình hành động chạy trên Windows Desktop (Electron), xây dựng theo **kiến trúc Microservice cục bộ** kết hợp **Lập trình hướng đối tượng (OOP)** thuần túy, lưu trữ **JSON 1 dòng nén + RAM Cache O(1)** và giao diện **Visual Roadmap Timeline** hiện đại với phông chữ **Arial**.

---

## 1. Kiến trúc thư mục Microservice

```text
Goaltrack/
├── main.js                     # Electron Main Process & vòng đời ứng dụng (Full Screen)
├── preload.js                  # IPC Bridge an toàn cho Renderer
├── package.json                # Cấu hình dự án & scripts (start, test, build:exe)
├── Dua_Ra_Desktop.bat          # Script tạo shortcut Goaltrack.exe ra màn hình Desktop
├── README.md                   # Tài liệu hướng dẫn sử dụng & phát triển
├── shared/                     # Các lớp OOP cơ sở dùng chung
│   ├── BaseEntity.js           # Lớp thực thể gốc (id, createdAt, updatedAt)
│   ├── BaseRepository.js       # Lớp lưu trữ JSON 1 dòng nén + RAM Cache O(1)
│   ├── BaseService.js          # Lớp HTTP Microservice cơ sở
│   └── ServiceClient.js        # HTTP Client giao tiếp giữa các microservice
├── gateway/
│   └── ApiGateway.js           # API Gateway (cổng 4500) điều phối /api/*
├── services/                   # 4 Microservices độc lập
│   ├── journey-service/        # Cổng 4501 — Quản lý mục tiêu lớn (hành trình, động lực, phần thưởng)
│   ├── milestone-service/      # Cổng 4502 — Quản lý các chặng nhỏ & checklist việc nhỏ bên trong
│   ├── journal-service/        # Cổng 4503 — Nhật ký hành trình & ghi chép tiến bộ
│   └── analytics-service/      # Cổng 4504 — Tổng hợp tiến độ, đếm ngược & Focus hôm nay
├── renderer/                   # Giao diện Bản đồ Hành trình (Nền trắng, phông Arial)
│   ├── index.html
│   ├── assets/                 # icon_Goaltrack.png, icon_Goaltrack.ico
│   ├── styles/main.css
│   └── js/
│       ├── core/               # ApiClient.js
│       ├── components/         # ConfettiEffect.js, ProgressRing.js, ToastManager.js
│       ├── views/              # OverviewView, JourneyDetailView, FocusView, JournalView, JourneyModal
│       └── AppController.js    # Bộ điều khiển giao diện chính (OOP)
├── data/                       # Dữ liệu JSON cục bộ (rỗng mặc định để bạn tự nhập)
└── tests/
    └── microservices.test.js   # Kiểm thử tích hợp 4 Microservices & API Gateway
```

---

## 2. Tính năng nổi bật

- **Bản đồ hành trình tổng quan**: Theo dõi tất cả mục tiêu lớn với vòng tròn tiến độ SVG, bộ lọc trạng thái (*Tất cả / Đang thực hiện / Đã cán đích*), tìm kiếm nhanh và ghim ưu tiên (**📌**).
- **Lộ trình Timeline trực quan (Visual Roadmap)**:
  - Chia mục tiêu lớn thành các **Chặng mục tiêu nhỏ** nối tiếp nhau dẫn tới **🏆 Đích đến cuối cùng (Summit)**.
  - Nổi bật **◉ Chặng đang tập trung**; cho phép chỉnh sửa tên, hạn chót, ghi chú tài liệu hoặc đổi thứ tự chặng (`↑` / `↓`).
- **Chia việc nhỏ & Tick hoàn thành hai cấp**:
  - Có thể tick hoàn thành cả chặng, hoặc chia thêm **các bước hành động nhỏ** bên trong từng chặng và tick từng bước một (tự động hoàn thành chặng khi đạt đủ các bước nhỏ, kèm hiệu ứng pháo giấy chúc mừng).
- **Tập trung hôm nay & Nhật ký hành trình**:
  - Tự động gom các chặng hiện tại đang mở của mọi mục tiêu về một màn hình để tập trung thực hiện trong ngày, kèm sổ nhật ký ghi lại tiến bộ và bài học.
- **Toàn màn hình (`F11`) & Nút Thoát**: Mở tự động ở chế độ Full Screen, hỗ trợ `Esc` đóng hộp thoại và nút **⏻ Thoát ứng dụng**.

---

## 3. Cách cài đặt & sử dụng

### Cách 1: Dành cho người dùng cuối (Tải file `Goaltrack.zip` từ GitHub Releases)
1. Vào mục **Releases** trên GitHub của dự án và tải file **`Goaltrack.zip`**.
2. Giải nén file **`Goaltrack.zip`** vào một thư mục trên máy (ví dụ `D:\Goaltrack`).
3. Mở file **`Goaltrack.exe`** bên trong để sử dụng ngay, hoặc chạy **`Dua_Ra_Desktop.bat`** để tạo shortcut **Goaltrack** ngoài màn hình Desktop.

> **Lưu ý:** Khi chạy từ bản `.exe` đã đóng gói, dữ liệu cá nhân của bạn được lưu an toàn tại thư mục người dùng Windows (`%APPDATA%\Goaltrack\data`).

---

### Cách 2: Dành cho lập trình viên (Chạy từ mã nguồn & Phát triển tiếp)
**Yêu cầu:** Máy đã cài [Node.js](https://nodejs.org/) (v18 trở lên) và Git.

```powershell
# 1. Tải mã nguồn từ GitHub
git clone <link-repo-cua-ban>
cd Goaltrack

# 2. Cài đặt thư viện (Electron & Packager) — chỉ cần chạy lần đầu
npm install

# 3. Chạy ứng dụng Desktop ở chế độ phát triển
npm start

# 4. Chạy kiểm thử tự động 4 Microservices
npm test

# 5. Đóng gói ra file Goaltrack.exe mới sau khi chỉnh sửa code
npm run build:exe
```

#### Hướng dẫn mở rộng / phát triển thêm Microservice mới
1. **Backend (`services/<ten-service>/`)**:
   - Tạo lớp Entity kế thừa `BaseEntity` (`shared/BaseEntity.js`).
   - Tạo lớp Repository kế thừa `BaseRepository` (`shared/BaseRepository.js`).
   - Tạo lớp Service kế thừa `BaseService` (`shared/BaseService.js`) và đăng ký các route RESTful.
2. **API Gateway (`gateway/ApiGateway.js`)**:
   - Khởi tạo service mới trên cổng tiếp theo (ví dụ `4505`) và thêm prefix vào `_resolveTarget()`.
3. **Frontend (`renderer/js/`)**:
   - Thêm phương thức gọi API vào `ApiClient.js`, tạo lớp View mới trong `renderer/js/views/` và đăng ký vào `AppController.js`.
4. **Kiểm thử**:
   - Bổ sung test case vào `tests/microservices.test.js` và chạy `npm test` để xác nhận toàn bộ hệ thống hoạt động ổn định.
