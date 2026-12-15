# Web ôn phỏng vấn – Hành chính văn phòng

Website tĩnh (HTML, CSS, JS), không cần máy chủ, không cần cài đặt.

## Mở web

Bấm đúp vào `index.html` để mở bằng trình duyệt (Chrome, Edge, Firefox…). Web dùng được cả khi không có mạng; khi có mạng thì phông chữ sẽ đẹp hơn.

## Cấu trúc thư mục

```
web-phong-van/
├── index.html        Khung trang
├── css/style.css     Giao diện (màu sắc, bố cục, tự chuyển sáng/tối)
├── js/app.js         Xử lý: đóng/mở câu hỏi, tìm kiếm, lọc, đánh dấu đã thuộc
├── js/data.js        Nội dung câu hỏi và câu trả lời (được tạo tự động, không sửa tay)
└── build/
    ├── build.js      Script chuyển file .md thành js/data.js
    └── marked.min.js Thư viện đọc Markdown (chỉ dùng khi build)
```

## Cập nhật nội dung

1. Sửa hai file Markdown gốc nằm ở thư mục cha (`C:\Users\ThoVQ`):
   - `Bo-cau-hoi-phong-van-Hanh-chinh-van-phong.md` – tab **Chuyên môn**
   - `Bo-cau-hoi-ung-xu-tinh-huong.md` – tab **Ứng xử tình huống**
2. Giữ đúng quy ước:
   - `## PHẦN N – TÊN PHẦN` tạo một phần mới
   - `### Câu N 🟢 Nội dung câu hỏi` hoặc `### TH N 🔴 Nội dung câu hỏi` tạo một câu hỏi (🟢 Dễ, 🟡 Trung bình, 🔴 Khó)
   - Phần không có câu hỏi dạng "Câu N / TH N" sẽ tự vào tab **Cẩm nang trả lời**
3. Mở terminal trong thư mục `web-phong-van` và chạy (cần cài Node.js):
   ```
   node build/build.js
   ```
4. Tải lại trang web (F5).

## Một số tính năng

- Bấm vào câu hỏi để mở câu trả lời, bấm lần nữa để đóng.
- Tìm kiếm không phân biệt dấu ("thu viec" tìm ra "thử việc").
- Lọc theo mức độ, chỉ hiện câu chưa thuộc, mở/đóng tất cả, câu ngẫu nhiên.
- Liên kết thẳng tới một câu: `index.html#cm-12` (Câu 12 chuyên môn), `index.html#ux-5` (Tình huống 5).
- In trang (Ctrl+P): các câu đang hiển thị được in kèm câu trả lời.
- Đánh dấu "đã thuộc" lưu trong trình duyệt đang dùng.

## Đưa lên mạng (tùy chọn)

Tải các file `index.html`, thư mục `css/` và `js/` lên bất kỳ dịch vụ web tĩnh nào (GitHub Pages, Netlify, Vercel…). Không cần tải thư mục `build/`.
