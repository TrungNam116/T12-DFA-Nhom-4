# Kiểm tra tương đương DFA · Đề tài T12

Đồ án môn Ngôn ngữ hình thức, **Nhóm 4**. GVHD: **ThS. Hồ Thị Thanh Tuyến**.

Nhập hai DFA A và B, kiểm tra L(A) = L(B). Nếu hai ngôn ngữ khác nhau, chương trình đưa ra phản ví dụ ngắn nhất và cho xem hai máy đọc chuỗi đó từng bước.

## Thành viên

| Họ tên | MSSV | Phần việc |
|---|---|---|
| Phạm Tấn Trung Nam | 31241020538 | |
| Phạm Trần Minh Thư | 31241025703 | |
| Ngô Đỗ Nhật Minh | 31241025709 | |
| Nguyễn Duy Thành Vũ | 31241020208 | |
| Nguyễn Văn Tuấn Đạt | 31241020801 | |

## Chức năng chính

- **Nhập DFA:** vẽ trên đồ thị, sửa bảng chuyển, dán JSON hoặc mở file JFLAP `.jff`.
- **Sinh DFA:** từ biểu thức chính quy hoặc văn phạm chính quy.
- **Kiểm tra tương đương:** bằng 3 thuật toán Product + BFS (thuật toán chính), Hopcroft–Karp và Table-Filling. Ba kết quả phải khớp nhau mới đưa ra kết luận.
- **Xem phản ví dụ:** phát lại chuỗi trên băng của hai máy, xem BFS trên đồ thị tích từng bước.
- **Kiểm thử trên giao diện:** chạy 52 ca chuẩn và benchmark.

## Cài đặt và chạy

Cần Node.js 22.12 trở lên. Kiểm tra phiên bản:

```sh
node -v
```

Nếu báo không tìm thấy lệnh, hoặc phiên bản thấp hơn v22.12, tải bản **LTS** tại https://nodejs.org rồi cài đặt. Cài xong, mở lại terminal và chạy `node -v` lần nữa. Sau đó chạy:

```sh
npm install
npm run dev
```

Mở `http://localhost:5173` rồi bấm **Bàn làm việc**.

Khi demo, nên chạy bản build:

```sh
npm run build
npm run preview
```

Bản build mở ở `http://localhost:4173`. Sau khi cài xong, ứng dụng chạy hoàn toàn trên máy, không cần mạng.

> Trên Windows, nếu PowerShell báo `running scripts is disabled`, dùng `npm.cmd` thay cho `npm`, ví dụ `npm.cmd run dev`.

## Bốn màn hình

| Màn hình | Dùng để |
|---|---|
| Thiết kế & so sánh | Sửa hai máy, bấm **Kiểm tra tương đương**, nạp phản ví dụ lên băng |
| Đồ thị tích | Phát lại BFS, xem hàng đợi và các cặp lệch |
| Đối chứng thuật toán | So sánh 3 thuật toán, xem bảng Table-Filling và các nhóm Union-Find |
| Kiểm thử & benchmark | Chạy bộ ca chuẩn, nạp một ca lên màn hình chính, chạy benchmark |

Khi phát băng: **Space** để phát hoặc dừng, **← / →** để lùi hoặc tới một bước.

## Ví dụ nhập nhanh

- **Mẫu có sẵn:** giữ mẫu *Kết thúc bằng 01 / 10*, kết quả là khác nhau với phản ví dụ `01`.
- **Biểu thức chính quy:** `(aa)*` và `(aa+aaaa)*` là tương đương. Hỗ trợ `+` hoặc `|` cho phép hợp, `*`, ngoặc, `ε` và `∅`.
- **Văn phạm chính quy:** A gồm `S → aA`, `A → bA | b`; B gồm `S → Sb | ab`. Hai văn phạm sinh cùng ngôn ngữ `ab`, `abb`, `abbb`, … Mỗi văn phạm phải cùng là tuyến tính phải hoặc cùng là tuyến tính trái, mỗi luật một dòng.
- **File:** `examples/suffix-01.jff` và `suffix-10.jff` cho phản ví dụ `01`. `invalid-epsilon.jff` để xem thông báo từ chối ε-NFA.

## Kiểm tra

| Lệnh | Làm gì |
|---|---|
| `npm test` | Chạy 303 test cho phần lõi và giao diện |
| `npm run verify` | Thử vét cạn 3.000 cặp DFA và so sánh phản ví dụ của 3 thuật toán |
| `npm run bench` | Đo thời gian 3 thuật toán với n = 5, 10, 20, 40, 80 |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |

## Cấu trúc thư mục

```
src/
  core/
    model/        mô hình DFA, kiểm tra đầu vào, chuẩn hóa (thêm trạng thái chết), mô phỏng δ̂
    algorithms/   Product + BFS, Hopcroft–Karp, Table-Filling và phần đối chứng kết quả
    convert/      RE → ε-NFA → DFA, văn phạm chính quy → DFA, xây dựng tập con
    io/           đọc ghi JFLAP, đọc chuỗi trên băng
    samples/      52 ca chuẩn và bộ đo benchmark
  ui/
    App.tsx       khung chính: chuyển giữa trang bìa và bàn làm việc
    screens/      các màn hình: trang bìa, bàn làm việc, đồ thị tích, đối chứng, kiểm thử
    components/   khung sửa máy, băng, nút phát lại, vẽ đồ thị
    styles/       CSS
  assets/fonts/   phông chữ
tests/            test phần lõi và giao diện
examples/         file mẫu để nạp vào app hoặc JFLAP
scripts/          benchmark và kiểm chứng vét cạn
docs/             khai báo sử dụng AI
```

## Tài liệu

- [Khai báo sử dụng AI](docs/AI_USAGE.md): công cụ hỗ trợ, phạm vi sử dụng và phần kiểm chứng của nhóm.

## Kịch bản demo 8 phút

| Thời gian | Thao tác và điều cần giải thích |
|---|---|
| 0:00–1:00 | Mở mẫu hậu tố `01` và `10`. Dùng bảng chuyển để chỉ (Q, Σ, δ, q₀, F). |
| 1:00–2:30 | So sánh, nạp `01` lên băng. Sau hai bước, chỉ A ở trạng thái chấp nhận còn B thì không. |
| 2:30–4:20 | Qua Đồ thị tích. Mở rộng từng bước, chỉ hàng đợi FIFO, cặp lệch, đường đỏ, và giải thích vì sao `01` là phản ví dụ ngắn nhất. |
| 4:20–5:25 | Xem Đối chứng thuật toán. Giải thích vòng 0 của Table-Filling và một lần gộp nhóm Union-Find. |
| 5:25–6:40 | Nạp mẫu có bảng chữ cái khác nhau hoặc thiếu cạnh. Chỉ trạng thái chết và việc dùng hợp hai bảng chữ cái. Mở `invalid-epsilon.jff` để trình diễn lỗi. |
| 6:40–8:00 | Chạy bộ ca chuẩn và benchmark n = 80. So sánh lượng công việc trên hai chu trình dài 80 và 79. |
