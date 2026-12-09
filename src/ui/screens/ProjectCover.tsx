export function ProjectCover() {
  return (
    <section className="project-cover" id="trang-bia" aria-labelledby="project-title">
      <div className="cover-sheet">
        <div className="cover-bar">
          <span>Ngôn ngữ hình thức</span>
          <span>Đồ án cuối kỳ</span>
        </div>
        <div className="cover-text">
          <h1 id="project-title"><span>Kiểm tra</span><span>tương đương DFA</span></h1>
          <div className="cover-rule" aria-hidden="true"/>
          <dl className="cover-facts">
            <div>
              <dt>Đề tài T12</dt>
              <dd>Nhóm 4</dd>
            </div>
            <div>
              <dt>GVHD</dt>
              <dd>ThS. Hồ Thị Thanh Tuyến</dd>
            </div>
          </dl>
          <a className="cover-entry" href="#ban-lam-viec">
            Mở bàn làm việc
            <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M3 10h13m-5-5 5 5-5 5"/>
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
