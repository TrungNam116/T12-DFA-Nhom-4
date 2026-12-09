# Đánh giá kỹ thuật · T12

## Mô hình và giả định

Mỗi đầu vào biểu diễn DFA \(A=(Q,Σ,δ,q_0,F)\). JSON có thể dùng bảng theo trạng thái và ký hiệu, hoặc danh sách cạnh `{from,symbol,to}`. Bộ kiểm tra bắt các lỗi thuộc tập, định danh rỗng hoặc trùng, khóa JSON trùng, cạnh thiếu thông tin, chuyển nhiều đích và chuyển ε. Đề bài sản phẩm yêu cầu Q và Σ khác rỗng. \(F\) có thể rỗng.

Khi hai bảng chữ cái khác nhau, so sánh trên \(Σ=Σ_A∪Σ_B\). Đọc một ký hiệu không có trong máy gốc, hoặc đi qua cạnh thiếu, đưa máy vào trạng thái chết mới. Trạng thái đó không thuộc F và lặp trên mọi ký hiệu. Do đó hoàn chỉnh δ bảo toàn hành vi chấp nhận ban đầu. Tên trạng thái mới được đổi hậu tố nếu `q_dead` đã thuộc Q. BFS từ q₀ đánh dấu trạng thái không đạt tới và giữ nguyên chúng để quan sát.

Chế độ nhập văn phạm nhận \(G=(V,T,P,S)\) với \(V∩T=∅\) và \(S∈V\). Với luật tuyến tính phải \(X→wY\), ứng dụng dựng đường đi từ X sang Y đọc w. Luật \(X→w\) đi tới đích chấp nhận chung. Với văn phạm tuyến tính trái, luật \(X→Yw\) tạo đường đi từ Y sang X đọc w, luật \(X→w\) xuất phát từ trạng thái đầu mới và đích chấp nhận là S. Đường đi đọc các chuỗi vế phải theo đúng thứ tự xuất hiện trong chuỗi sinh ra. Luật dây chuyền và luật sinh ε cho cạnh ε. Sau đó thuật toán xây dựng tập con chuyển ε-NFA sang DFA có bảng chữ cái T, để ba thuật toán tương đương dùng cùng một đầu vào.

## Tính đúng đắn

1. **BFS trên tích.** Với mọi từ w, quy nạp theo độ dài cho thấy trạng thái của tích sau khi đọc w là \((\hatδ_A(q_{0A},w),\hatδ_B(q_{0B},w))\). Gọi F△ là các cặp có đúng một thành phần thuộc F. Khi đó tích nhận đúng \(L(A)△L(B)\). Tìm được cặp thuộc F△ chứng minh hai ngôn ngữ khác nhau. Nếu hàng đợi cạn, mọi trạng thái đạt tới đã được xét và hiệu đối xứng rỗng. FIFO ưu tiên số ký hiệu ít hơn. Khi xét các nhánh theo thứ tự từ điển cố định của ký hiệu, tiền tố đầu tiên tới một cặp là nhỏ nhất trong các tiền tố ngắn nhất tới đó. Chuỗi thu được bằng liên kết cha, kể cả ε nếu cặp đầu đã lệch.
2. **Hopcroft–Karp.** Định danh của hai máy nằm trong hợp rời. Mỗi lần gộp lớp bằng một cặp phát sinh từ trạng thái đầu, hai thành phần phải có cùng tính chấp nhận. Mỗi cặp gộp được đưa vào hàng đợi để xét ảnh theo mọi ký hiệu. Khi hàng đợi cạn, các cạnh gộp đã sinh một quan hệ tương đương đóng qua δ. Bởi bắc cầu, hai trạng thái cùng lớp có ảnh cùng lớp và cùng tính chấp nhận. Hai trạng thái đầu thuộc cùng lớp nên nhận cùng ngôn ngữ. Nếu gặp cặp lệch, đường dẫn cha ghi lại đúng từ dẫn tới cặp đó.
3. **Table-Filling.** Mỗi ô biểu diễn một cặp không thứ tự trong hợp rời. Ở vòng 0, cặp lệch tính chấp nhận phân biệt được bằng ε. Nếu ảnh trên ký hiệu a của một cặp đã có lời chứng w, thì aw phân biệt cặp đó. Danh sách phụ thuộc ngược lan dấu đến điểm bất động theo từng vòng, mỗi ô vào hàng đợi tối đa một lần. Mọi ô còn trống đóng qua mọi phép chuyển và cùng tính chấp nhận, nên không có từ phân biệt. Chuỗi đọc lại từ ô hai trạng thái đầu bằng ký hiệu và ô kế tiếp đã ghi.

Ứng dụng đối chứng cùng kết luận và chạy lại từng lời chứng bằng δ̂. Sai khác giữa các thuật toán hoặc một lời chứng không hợp lệ chặn phán quyết. Chuỗi ngắn nhất của BFS được đo theo số ký hiệu. Với ký hiệu nhiều ký tự, mỗi phần tử trong mảng vẫn có độ dài một ký hiệu.

## Độ phức tạp và cách đếm

Đặt m=|Q_A|, n=|Q_B|, N=m+n, k=|Σ| sau chuẩn hóa. d là độ dài lời chứng. Các cận dưới đây giả sử tra cứu trạng thái và bảng chuyển có chi phí trung bình hằng số với định danh kích thước cố định.

| Phương pháp | Thời gian | Bộ nhớ thuật toán | Phép đếm trong chương trình |
|---|---|---|---|
| Product + BFS | \(O(mnk+d)\) | \(O(mn)\), thêm \(O(mnk)\) khi lưu cạnh để phát lại | Cặp được tạo, cạnh đã xét, thao tác = cặp lấy ra + cạnh đã xét |
| Hopcroft–Karp | \(O(Nk\alpha(N)+d)\) | \(O(N)\), thêm \(O(Nk)\) khi lưu lượt xét | Lượt xét cặp (có thể lặp), cạnh đã xét, thao tác = lượt xét + lời gọi find + lần gộp thành công |
| Table-Filling | \(O(N^2k+d)\) | \(O(N^2k)\) cho bảng và danh sách phụ thuộc | Ô tam giác, cạnh của ô chưa đánh dấu cơ sở, thao tác = số ô + cạnh đã xét + lần xét phụ thuộc |

Chuẩn hóa tốn \(O(Nk)\) ngoài số đo thuật toán. Số thao tác dùng để theo dõi xu hướng trong từng thuật toán. Các cột theo phương pháp có đơn vị công việc khác nhau, nên đọc cùng thời gian và cơ chế đo.

## Kiểm thử

| Nhóm | Ca chuẩn trên giao diện | Kết quả |
|---|---:|---:|
| Tương đương | 12 | 12 đạt |
| Không tương đương | 13 | 13 đạt |
| Biên | 12 | 12 đạt |
| Đầu vào lỗi | 15 | 15 đạt |
| Toàn bộ ca chuẩn | 52 | 52 đạt |

- **Vitest:** 2 tệp, 303 ca đạt. Trong đó có 200 cặp DFA ngẫu nhiên tái lập bằng seed `20261119`, kích thước 2–15, gồm DFA đủ cạnh, khuyết cạnh, khác Σ và các cặp tương đương. Cả 200 cặp có kết luận nhất quán. Mỗi lời chứng phân biệt được hai máy khi mô phỏng. Độ dài lời chứng BFS không vượt các lời chứng đối chứng.
- **Kiểm chứng vét cạn (`npm run verify`):** đối chứng độc lập, không dùng mô phỏng của chương trình. 3.000 cặp DFA ngẫu nhiên 1–4 trạng thái trên {a, b}, có khuyết cạnh, được so với việc thử mọi chuỗi dài tới 8. Sau khi thêm trạng thái chết mỗi máy có tối đa 5 trạng thái, nên nếu hai máy khác nhau thì luôn có chuỗi phân biệt dài không quá 5 + 5 − 2 = 8. Kết quả: 3.000/3.000 cặp đúng (416 tương đương, 2.584 khác nhau), phản ví dụ BFS trùng chuỗi ngắn nhất tìm bằng vét cạn ở mọi cặp.
- **So sánh phản ví dụ (`npm run verify`):** 60.000 cặp DFA đủ cạnh, 2–10 trạng thái, 1–3 ký hiệu, có 50.114 cặp khác nhau. Hopcroft–Karp trả đúng chuỗi của BFS ở cả 50.114 cặp. Table-Filling luôn cùng độ dài với BFS nhưng chỉ trùng chuỗi ở 45.496 cặp, ví dụ BFS ra `ab` còn Table-Filling ra `cc`. Vì vậy ứng dụng lấy chuỗi của BFS làm phản ví dụ chính: chỉ BFS được chứng minh là nhỏ nhất theo thứ tự từ điển.
- **Văn phạm:** kiểm tra ví dụ Chương 4, cả hai mục của Bài 5 Chương 3, ký hiệu nhiều ký tự, luật ε, lỗi khai báo và luồng nhập hai văn phạm để tìm phản ví dụ.
- **Ca xác định:** gồm đổi tên trạng thái, bản 4 trạng thái và bản tối giản 2 trạng thái, trạng thái không đạt tới, Dead State, chia hết cho 3, phản ví dụ ε, hai lời chứng dài một ký hiệu, chuỗi dài 15, cặp 20 × 20, NFA và JSON/JFLAP hỏng. Các ca có lời chứng định trước kiểm tra cả nội dung dãy ký hiệu.
- **Giao diện (tự động):** 7 ca trong `tests/workbench.test.tsx` chạy trên jsdom bằng Testing Library, gồm bấm nút, nhập chuỗi, phát băng, sinh DFA từ văn phạm và kiểm tra dòng mô tả từng bước dưới băng.
- **Chrome (thủ công, 09/12/2026):** chạy bản build (`npm run preview`) trên Chrome, Windows, cửa sổ rộng khoảng 1820 px. Đã thử và đạt: mẫu `01 / 10` cho phản ví dụ `01`; nạp phản ví dụ, phát băng bằng nút và phím Space, ← / →; phát BFS trên Đồ thị tích; Đối chứng thuật toán báo 3/3 cùng kết luận; bộ ca chuẩn 52/52; benchmark mọi quy mô cho số liệu khớp bảng bên dưới; RE `(aa)*` và `(aa+aaaa)*` tương đương; văn phạm tuyến tính phải và trái sinh cùng ngôn ngữ; nhập `suffix-01.jff` và `suffix-10.jff`; xuất A ra `.jff` rồi nhập lại, máy giữ nguyên; nhập `invalid-epsilon.jff` bị từ chối và máy cũ không đổi; so sánh hai máy khác bảng chữ cái ({0, 1} và {a, b}) gộp Σ và thêm `q_dead` đúng. Chưa thử thủ công ở các kích thước màn hình khác.
- **Đối chứng JFLAP:** trong `test-cases/`, mở `suffix-01.jff` và `suffix-10.jff`, chạy `01` để mong đợi A nhận và B từ chối. Ca lỗi `invalid-epsilon.jff` dùng để thử bộ nhập. Tệp đã được kiểm tra bằng vòng xuất/nhập của ứng dụng, chưa chạy trên phần mềm JFLAP độc lập.

## Benchmark đã chạy

`npm run bench`, Windows, Intel Core i7-14650HX, Node v24.22.1. Một lần làm nóng và bảy lần đo mỗi kịch bản, lấy trung vị. Khoảng thời gian tính từ khi từng thuật toán bắt đầu đến khi xác định kết quả và dựng lời chứng. Tắt trace cho cả ba. n là số trạng thái trước chuẩn hóa của máy lớn hơn. Cặp khác biệt muộn nhận đúng \(a^{n-1}\) ở A và ∅ ở B. Cặp nguyên tố cùng nhau gồm hai chu trình dài n và n−1, cả hai nhận ∅. Tích có \(\mathrm{lcm}(n,n-1)=n(n-1)\) cặp đạt tới.

| n | Kịch bản | Thuật toán | Kết luận | Cặp/ô | Cạnh | Thao tác | Trung vị ms |
|---:|---|---|---|---:|---:|---:|---:|
| 5 | Tương đương | Product Automaton + BFS | = | 5 | 5 | 10 | 0.009 |
| 5 | Tương đương | Hopcroft–Karp | = | 6 | 5 | 23 | 0.009 |
| 5 | Tương đương | Table-Filling | = | 45 | 29 | 98 | 0.030 |
| 5 | Khác biệt muộn | Product Automaton + BFS | ≠ | 5 | 4 | 8 | 0.006 |
| 5 | Khác biệt muộn | Hopcroft–Karp | ≠ | 5 | 4 | 17 | 0.007 |
| 5 | Khác biệt muộn | Table-Filling | ≠ | 55 | 45 | 130 | 0.029 |
| 5 | Tích nguyên tố cùng nhau | Product Automaton + BFS | = | 20 | 20 | 40 | 0.015 |
| 5 | Tích nguyên tố cùng nhau | Hopcroft–Karp | = | 9 | 8 | 35 | 0.009 |
| 5 | Tích nguyên tố cùng nhau | Table-Filling | = | 36 | 36 | 72 | 0.016 |
| 10 | Tương đương | Product Automaton + BFS | = | 10 | 10 | 20 | 0.010 |
| 10 | Tương đương | Hopcroft–Karp | = | 11 | 10 | 43 | 0.013 |
| 10 | Tương đương | Table-Filling | = | 190 | 154 | 488 | 0.107 |
| 10 | Khác biệt muộn | Product Automaton + BFS | ≠ | 10 | 9 | 18 | 0.013 |
| 10 | Khác biệt muộn | Hopcroft–Karp | ≠ | 10 | 9 | 37 | 0.015 |
| 10 | Khác biệt muộn | Table-Filling | ≠ | 210 | 190 | 535 | 0.107 |
| 10 | Tích nguyên tố cùng nhau | Product Automaton + BFS | = | 90 | 90 | 180 | 0.066 |
| 10 | Tích nguyên tố cùng nhau | Hopcroft–Karp | = | 19 | 18 | 75 | 0.017 |
| 10 | Tích nguyên tố cùng nhau | Table-Filling | = | 171 | 171 | 342 | 0.044 |
| 20 | Tương đương | Product Automaton + BFS | = | 20 | 20 | 40 | 0.013 |
| 20 | Tương đương | Hopcroft–Karp | = | 21 | 20 | 83 | 0.034 |
| 20 | Tương đương | Table-Filling | = | 780 | 704 | 2168 | 0.145 |
| 20 | Khác biệt muộn | Product Automaton + BFS | ≠ | 20 | 19 | 38 | 0.019 |
| 20 | Khác biệt muộn | Hopcroft–Karp | ≠ | 20 | 19 | 77 | 0.024 |
| 20 | Khác biệt muộn | Table-Filling | ≠ | 820 | 780 | 2170 | 0.201 |
| 20 | Tích nguyên tố cùng nhau | Product Automaton + BFS | = | 380 | 380 | 760 | 0.126 |
| 20 | Tích nguyên tố cùng nhau | Hopcroft–Karp | = | 39 | 38 | 155 | 0.019 |
| 20 | Tích nguyên tố cùng nhau | Table-Filling | = | 741 | 741 | 1482 | 0.088 |
| 40 | Tương đương | Product Automaton + BFS | = | 40 | 40 | 80 | 0.019 |
| 40 | Tương đương | Hopcroft–Karp | = | 41 | 40 | 163 | 0.018 |
| 40 | Tương đương | Table-Filling | = | 3160 | 3004 | 9128 | 0.455 |
| 40 | Khác biệt muộn | Product Automaton + BFS | ≠ | 40 | 39 | 78 | 0.019 |
| 40 | Khác biệt muộn | Hopcroft–Karp | ≠ | 40 | 39 | 157 | 0.027 |
| 40 | Khác biệt muộn | Table-Filling | ≠ | 3240 | 3160 | 8740 | 0.472 |
| 40 | Tích nguyên tố cùng nhau | Product Automaton + BFS | = | 1560 | 1560 | 3120 | 0.541 |
| 40 | Tích nguyên tố cùng nhau | Hopcroft–Karp | = | 79 | 78 | 315 | 0.025 |
| 40 | Tích nguyên tố cùng nhau | Table-Filling | = | 3081 | 3081 | 6162 | 0.321 |
| 80 | Tương đương | Product Automaton + BFS | = | 80 | 80 | 160 | 0.028 |
| 80 | Tương đương | Hopcroft–Karp | = | 81 | 80 | 323 | 0.037 |
| 80 | Tương đương | Table-Filling | = | 12720 | 12404 | 37448 | 2.358 |
| 80 | Khác biệt muộn | Product Automaton + BFS | ≠ | 80 | 79 | 158 | 0.031 |
| 80 | Khác biệt muộn | Hopcroft–Karp | ≠ | 80 | 79 | 317 | 0.037 |
| 80 | Khác biệt muộn | Table-Filling | ≠ | 12880 | 12720 | 35080 | 2.715 |
| 80 | Tích nguyên tố cùng nhau | Product Automaton + BFS | = | 6320 | 6320 | 12640 | 2.696 |
| 80 | Tích nguyên tố cùng nhau | Hopcroft–Karp | = | 159 | 158 | 635 | 0.063 |
| 80 | Tích nguyên tố cùng nhau | Table-Filling | = | 12561 | 12561 | 25122 | 1.248 |

Ca 80 × 79 buộc BFS duyệt 6.320 cặp. Hopcroft–Karp xét 159 lượt cặp và gộp thành công 158 lớp. Table-Filling xét toàn bộ 12.561 ô của 159 trạng thái hợp rời. Với cặp 80 × 80 đẳng cấu, BFS chỉ tạo 80 cặp đạt tới. Đây là ví dụ cho khác biệt giữa giới hạn lý thuyết của tích và số cặp thực sự được tạo.

## Phần do dự án triển khai và thư viện

| Phần | Cách thực hiện |
|---|---|
| Mô hình, hợp lệ hóa, chuẩn hóa, δ̂ | TypeScript trong `src/core/model/`, dùng cấu trúc dữ liệu chuẩn của JavaScript |
| BFS, Union-Find, Table-Filling | TypeScript, thuật toán và trace do mã dự án hiện thực |
| RE, văn phạm và JFLAP | Parser RE, Thompson, chuyển văn phạm chính quy thành ε-NFA, xây dựng tập con, đọc và xuất XML JFLAP do mã dự án hiện thực |
| Giao diện | React cho component và trạng thái. SVG tự tính tọa độ và cạnh, CSS để trình bày, WAAPI cho đầu đọc chuyển động trong chế độ phát |
| Phông chữ | TP Han Zi và VL Emphatic từ tệp nhóm cung cấp. IBM Plex Mono từ Fontsource dùng cho ký hiệu và dữ liệu. Các phông được đóng gói vào bản build. |
| Build và đo | TypeScript strict, Vite, tsx, bộ đo `performance.now()` |
| Kiểm thử | Vitest, Testing Library, jsdom. `scripts/verify.ts` kiểm chứng vét cạn bằng mã dự án, không dùng thư viện kiểm thử |

## Giới hạn và hướng cải tiến

- Bàn làm việc giới hạn 128 trạng thái và 32 ký hiệu mỗi máy khi chạy so sánh. SVG tích hiển thị đến 32 cặp. Ca lớn vẫn có nhật ký BFS và phân trang bảng phân biệt. Có thể chuyển việc tính sang Web Worker và dùng bố trí theo lớp BFS kết hợp zoom và bộ lọc cạnh.
- Cú pháp RE gồm phép hợp, nối, sao, ngoặc, ε và ∅. Pipeline giới hạn 500 ký tự và 128 trạng thái tập con để tránh tăng theo hàm mũ. Ca không có ký hiệu ở cả hai RE dùng Σ={a} để đáp ứng quy ước đầu vào. Có thể bổ sung khai báo Σ tường minh và xem cấu trúc trung gian.
- Văn phạm hỗ trợ tuyến tính trái hoặc tuyến tính phải, nhất quán trong từng văn phạm. Giới hạn nhập là 6.000 ký tự, 32 ký hiệu kết thúc và 128 trạng thái DFA sau chuyển đổi. T phải có ít nhất một ký hiệu theo quy ước đầu vào DFA của ứng dụng.
- Bộ JFLAP nhắm tới FA đơn định. JFLAP suy ra Σ từ nhãn cạnh. Tệp do T12 xuất ghi thêm chú thích XML để giữ ký hiệu đã khai báo nhưng không xuất hiện trên cạnh. Với tệp ngoài không có cạnh hoặc Σ, trình nhập mặc định dùng {a}. Tập ngôn ngữ khi đó là ∅ hoặc {ε} theo trạng thái đầu.
- Số đo thời gian chịu ảnh hưởng của trình duyệt, tiến trình hệ thống, JIT và độ phân giải đồng hồ. Một kết quả 0.000 ms cho ca nhỏ có thể là thấp hơn độ phân giải hiển thị. Benchmark CLI đo riêng sau chuẩn hóa và dùng trung vị để giảm ảnh hưởng của lần chạy đột biến.
- Bench trong trình duyệt đo trên luồng giao diện. Với dữ liệu lớn hơn các mốc đã chọn cần Web Worker để giữ tương tác. Vài loại đồ thị dày vẫn có cạnh giao nhau. Có thể kéo các đỉnh và dùng bảng chuyển để xem chính xác.
- Khi có trạng thái chết, đồ thị có nhiều cạnh đi vào `q_dead` chồng lên nhau, khó đọc. Dùng **Tự bố trí**, kéo đỉnh hoặc xem **Bảng chuyển** để đọc chính xác. Trục biểu đồ benchmark chia theo số lẻ, có thể làm tròn mốc chia.
- Phần chuyển động phục vụ việc tìm và đọc lời chứng. Bước bàn phím hiển thị ngay. Chế độ giảm chuyển động giữ các trạng thái được tô và bỏ đầu đọc chuyển dọc cạnh.

## Tài liệu đối chiếu

- Đề cương **Yêu cầu tiểu luận cuối kỳ** của môn Ngôn ngữ hình thức, mục T12 và các mục 4, 7–9.
- **Chap3.1**, phần DFA, bảng chuyển và tối thiểu số trạng thái. **Ôtômát hữu hạn và biểu thức chính quy**, Chương III, Hình 3.2, phần chuyển RE sang ε-NFA và Bài tập 3.9.
- **Chap4_VanPhamCQ**, tr. 2–9 về văn phạm chính quy và chuyển sang FA, Định lý 6 về tính rỗng và Định lý 7 về tương đương. **BT_Chap3**, Bài 5 về DFA của văn phạm chính quy. **Chuong4_FCG**, tr. 2–4 về các thành phần văn phạm và dẫn xuất.
- Hopcroft, Motwani và Ullman, **Introduction to Automata Theory, Languages, and Computation**, ấn bản 3. Xem §2.1.4–2.1.5 về tích, §2.2 về DFA, khung *Dead States and DFA's Missing Some Transitions* trong §2.3, §4.2.1 về phép Boolean, §4.3.2 về tính rỗng và §4.4.1–4.4.3 về phân biệt, tương đương và tối thiểu hóa.
