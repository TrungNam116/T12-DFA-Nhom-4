# Kiểm tra tương đương DFA · Đề tài T12

Đồ án môn Ngôn ngữ hình thức của **Nhóm 4**, GVHD **ThS. Hồ Thị Thanh Tuyến**. Nhập hai DFA, kiểm tra \(L(A)=L(B)\), rồi phát lại phản ví dụ trên hai máy hoặc xem các bước hình thành đồ thị tích.

## Cài đặt và chạy

Dùng Node.js 22.12+ và npm. Từ thư mục này, chạy:

```sh
npm install
npm run dev
```

Mở địa chỉ Vite in ra, mặc định là `http://localhost:5173`. Dùng **Trang bìa** và **Bàn làm việc** ở đầu khung để chuyển màn hình. Cả hai dùng chung nền hồ và giữ dữ liệu bạn đang chỉnh khi chuyển qua lại. Sau khi cài phụ thuộc, ứng dụng chạy hoàn toàn trên máy, kể cả tranh sơn thủy và phông chữ. Để trình diễn bản build:

```sh
npm run typecheck
npm test
npm run build
npm run bench
npm run preview
```

## Dùng bàn làm việc

| Góc nhìn | Thao tác |
|---|---|
| Thiết kế & so sánh | Chọn mẫu hoặc dùng đồ thị, bảng chuyển và JSON để sửa máy. Bấm **Kiểm tra tương đương**. Nếu có lời chứng, chọn **Nạp phản ví dụ lên băng** rồi **Phát** hoặc **Bước sau**. |
| Đồ thị tích | Phát lại BFS, xem hàng đợi sau mỗi lần mở rộng, xem hai trạng thái thành phần hoặc bật phần công thức. Có thể chuyển sang toàn bộ phần đạt tới hoặc tích đầy đủ cho ca nhỏ. |
| Đối chứng thuật toán | So sánh ba thuật toán, kéo thanh **Vòng** để xem Table-Filling, chọn ô để xem ký hiệu phân biệt và kéo **Lượt xét** để xem các lớp Union-Find. |
| Kiểm thử & benchmark | Chạy bộ ca chuẩn, lọc theo nhóm và nạp một ca vào màn hình chính. Chạy benchmark một hoặc mọi quy mô. |

- **Đồ thị:** Bấm một trạng thái để chọn nguồn, bấm đúp đích rồi chọn một hoặc nhiều ký hiệu. Trên bàn phím, dùng Enter chọn nguồn và Shift+Enter chọn đích. Chọn ký hiệu đã đi đến trạng thái khác sẽ đổi đích sau khi xác nhận. Mở **Sửa đồ thị** để đổi q₀, trạng thái chấp nhận và khai báo ký hiệu. Trong bảng, **Thiếu cạnh** biểu diễn chuyển khuyết.
- **Khung nhìn:** Kéo các nút để đổi vị trí, kéo vùng trống để di chuyển khung nhìn. Dùng các nút thu phóng hoặc **Vừa khung** để xem toàn bộ. **Mở rộng** dành riêng toàn bộ màn hình cho DFA A hoặc B, kể cả khi chỉnh sửa.
- **Băng:** Bạn có thể nhập chữ và dấu đã khai báo trong Σ. Chọn mẫu **Chữ và dấu** rồi thử `a@` hoặc `b#`. Muốn thêm ký hiệu, vào **Sửa đồ thị → Ký hiệu Σ**. Viết các ký hiệu nhiều ký tự cách nhau bằng dấu cách (ví dụ `ab cd`) hoặc dùng mảng JSON như `["ab","@"]`. Để đọc chuỗi rỗng, nhập `ε` hoặc để trống. Nhấn **Space** để phát hoặc dừng và **← / →** để đổi bước khi tiêu điểm ở vùng nội dung hoặc ngoài các điều khiển.
- **Tệp:** Nhập và xuất JSON hoặc JFLAP `.jff` từ thanh công cụ hoặc từ từng máy. Hai cặp tệp `suffix-01` và `suffix-10` trong `test-cases/` minh họa phản ví dụ `01`. `invalid-epsilon.jff` dùng để trình diễn thông báo từ chối ε-NFA.
- **RE:** Nhập `(aa)*` và `(aa+aaaa)*`. Kết quả được chuyển qua AST, ε-NFA Thompson và phép xây dựng tập con. Hỗ trợ phép hợp `+` / `|`, nối ẩn, sao Kleene, ngoặc, `ε` và `∅`.
- **Văn phạm chính quy.** Chọn **Sinh từ RE / văn phạm → Văn phạm chính quy**. Điền tập biến V, tập ký hiệu kết thúc T, luật sinh P và ký hiệu bắt đầu S cho cả A và B. Mẫu A trong slide Chương 4 dùng `S → aA` và `A → bA | b`. Mẫu B dùng `S → Sb | ab`. Cả hai sinh `ab`, `abb`, `abbb`, … Bấm **Sinh hai DFA** rồi **Kiểm tra tương đương** hoặc thử một chuỗi ký hiệu thuộc T ở ô **Chuỗi w**.

Mỗi văn phạm dùng luật tuyến tính trái hoặc tuyến tính phải. Tách luật bằng xuống dòng hoặc `;`. Tách các ký hiệu nhiều ký tự bằng dấu cách. Dùng `ε` cho chuỗi rỗng và ngoặc kép cho ký hiệu trùng dấu cú pháp, ví dụ `S → "|" A` với ký hiệu `"|"` trong T. Nếu ngôn ngữ quy định dấu đầu `^` hay dấu cuối `$`, khai báo chúng trong T rồi viết vào luật sinh. Mỗi T cần ít nhất một ký hiệu vì ứng dụng yêu cầu bảng chữ cái DFA khác rỗng.

## Kịch bản demo 8 phút

| Thời gian | Thao tác và điều cần giải thích |
|---|---|
| 0:00–1:00 | Mở mẫu hậu tố `01` và `10`. Dùng bảng chuyển để chỉ (Q, Σ, δ, q₀, F). |
| 1:00–2:30 | So sánh, nạp `01` lên băng. Sau hai bước, chỉ vòng kép của A và vòng đơn của B. |
| 2:30–4:20 | Qua Đồ thị tích. Mở rộng từng bước, chỉ `FIFO`, tập (F△), đường đỏ và giải thích vì sao `01` đứng đầu trong các phản ví dụ ngắn nhất. |
| 4:20–5:25 | Xem kết quả đối chứng. Giải thích dấu ε ở vòng 0, ký hiệu ở vòng sau và một lần gộp lớp Union-Find. |
| 5:25–6:40 | Nạp mẫu bảng chữ cái khác nhau hoặc chuyển thiếu. Chỉ Dead State và quy tắc dùng hợp Σ. Mở `invalid-epsilon.jff` để trình diễn lỗi. |
| 6:40–8:00 | Chạy bộ ca chuẩn và benchmark n=80. So sánh lượng công việc trên hai chu trình 80 và 79. |

## Cấu trúc

- `src/core/` chứa mô hình, kiểm tra đầu vào, chuẩn hóa, chuyển RE và văn phạm chính quy, đọc JFLAP, ba thuật toán và benchmark dùng chung.
- `src/workbench/` chứa bốn góc nhìn. `src/components/canvas/` vẽ SVG và điều khiển đồ thị.
- `tests/` chứa bộ kiểm thử của workbench. `test-cases/` chứa dữ liệu có thể nạp trực tiếp. `scripts/benchmark.ts` chạy thực nghiệm trên CLI.
- `src/main.tsx` là điểm vào ứng dụng. `public/visuals/` chứa tranh nền và các cành cây, còn `src/assets/fonts/` chứa hai phông chữ được cung cấp cho đồ án.

Đọc [đánh giá kỹ thuật](docs/TECHNICAL_EVALUATION.md) để xem lập luận đúng đắn, kết quả benchmark và giới hạn. Xem [khai báo hỗ trợ AI](AI_USAGE.md) để ghi nhận đúng phần việc thực tế khi chuẩn bị bảo vệ.
