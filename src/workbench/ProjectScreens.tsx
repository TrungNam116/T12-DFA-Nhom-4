import { useEffect, useRef, useState } from 'react';
import { ProjectCover } from './ProjectCover';
import Workbench from './Workbench';

const isWorkbench = () => ['#ban-lam-viec', '#workspace'].includes(window.location.hash);

export function ProjectScreens() {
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
