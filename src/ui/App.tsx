import { useEffect, useRef, useState } from 'react';
import { ProjectCover } from './screens/ProjectCover';
import Workbench from './screens/Workbench';

const isWorkbench = () => ['#ban-lam-viec', '#workspace'].includes(window.location.hash);

export function App() {
  const [open, setOpen] = useState(isWorkbench);
  const coverScreen = useRef<HTMLDivElement>(null);
  const deskScreen = useRef<HTMLDivElement>(null);
  const navigated = useRef(false);

  useEffect(() => {
    function onHash() {
      navigated.current = true;
      setOpen(isWorkbench());
    }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (!navigated.current) return;
    (open ? deskScreen.current : coverScreen.current)?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div className="lake-screen">
      <img className="lake-canopy" src="/visuals/canh-cay.png" alt=""/>
      <div className="lake-leaves" aria-hidden="true">
        <span/><span/><span/><span/><span/>
      </div>
      <div className="lake-stage">
        <div className="lake-frame">
          <div className="lake-switcher">
            <nav aria-label="Màn hình đồ án">
              <a href="#trang-bia" aria-current={open ? undefined : 'page'}>Trang bìa</a>
              <a href="#ban-lam-viec" aria-current={open ? 'page' : undefined}>Bàn làm việc</a>
            </nav>
            <button type="button" className="help-toggle" popoverTarget="t12-usage-guide"
              aria-label="Hướng dẫn sử dụng" title="Hướng dẫn sử dụng">
              <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4">
                <circle cx="10" cy="10" r="8"/>
                <path d="M10 5.5v5" strokeLinecap="round"/>
                <circle cx="10" cy="13.5" r=".85" fill="currentColor" stroke="none"/>
              </svg>
            </button>
            <section id="t12-usage-guide" className="usage-guide" popover="auto" aria-labelledby="t12-usage-title">
              <div className="usage-guide-heading">
                <h2 id="t12-usage-title">Hướng dẫn sử dụng</h2>
                <button type="button" popoverTarget="t12-usage-guide" popoverTargetAction="hide">Đóng</button>
              </div>
              <ol>
                <li>Vào <strong>Bàn làm việc</strong> và chọn một mẫu. Thử <strong>Chữ và dấu</strong> với chuỗi <code>a@</code>. Muốn dùng ký hiệu khác, thêm tại <strong>Sửa đồ thị → Ký hiệu Σ</strong>.</li>
                <li>Bấm <strong>Trạng thái</strong> để thêm nút. Để nối cạnh, bấm nút nguồn, bấm đúp nút đích rồi chọn ký hiệu. Dùng <strong>Mở rộng</strong> để vẽ trên khung lớn hơn.</li>
                <li>Để nhập cả danh sách trạng thái, mở <strong>Sửa đồ thị → Tập trạng thái Q</strong>, nhập tên cách nhau bằng dấu phẩy hoặc xuống dòng rồi bấm <strong>Áp dụng Q</strong>.</li>
                <li>Mở <strong>Sinh từ RE / văn phạm → Văn phạm chính quy</strong> để nhập tập biến V, ký hiệu kết thúc T, luật sinh P và ký hiệu bắt đầu S. Sau khi sinh DFA, nhập chuỗi gồm các ký hiệu của T vào ô <strong>Chuỗi w</strong>.</li>
                <li>Bấm <strong>Kiểm tra tương đương</strong>. Nếu hai DFA khác nhau, bấm <strong>Nạp phản ví dụ lên băng</strong> để xem hai máy đọc chuỗi theo từng bước.</li>
                <li>Mở <strong>Đồ thị tích</strong> để xem đường đi của BFS hoặc <strong>Đối chứng thuật toán</strong> để so sánh kết quả của cả ba thuật toán.</li>
              </ol>
            </section>
          </div>
          <div ref={coverScreen} className="lake-view screen-focus" tabIndex={-1} hidden={open}><ProjectCover/></div>
          <div ref={deskScreen} className="lake-view screen-focus" id="ban-lam-viec" tabIndex={-1} hidden={!open}>
            <Workbench visible={open}/>
          </div>
        </div>
      </div>
    </div>
  );
}
