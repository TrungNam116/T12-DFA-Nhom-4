import { useEffect, useId, useState } from 'react';

export function usePlayback(last: number, enabled = true, resetSignal = 0) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [animated, setAnimated] = useState(false);
  const at = Math.min(index, last);
  useEffect(() => {
    setIndex(0); setPlaying(false); setAnimated(false);
  }, [resetSignal]);
  function seek(next: number) {
    setPlaying(false); setAnimated(false); setIndex(Math.max(0, Math.min(next,last)));
  }
  function toggle() {
    if (last === 0) return;
    if (at >= last) setIndex(0);
    setAnimated(false);
    setPlaying(value => !value);
  }
  useEffect(() => {
    if (!enabled || !playing || at >= last) return;
    const timer = window.setTimeout(() => {
      setIndex(at + 1);
      setAnimated(true);
      if (at + 1 === last) setPlaying(false);
    }, 680 / speed);
    return () => window.clearTimeout(timer);
  }, [enabled, playing, at, last, speed]);
  useEffect(() => {
    if (!enabled) return;
    function keys(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
      if (event.target instanceof Element && event.target.closest('input, select, textarea, button, a, summary, [contenteditable], [role="button"]')) return;
      if (!last || ![' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === ' ') {
        if (at >= last) setIndex(0);
        setAnimated(false); setPlaying(value => !value);
      } else {
        setPlaying(false); setAnimated(false);
        setIndex(Math.max(0, Math.min(at + (event.key === 'ArrowLeft' ? -1 : 1),last)));
      }
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [at,last,enabled]);
  return { at, last, playing, speed, animated, seek, toggle, setSpeed };
}

export function PlaybackControls({ playback, label }: { playback: ReturnType<typeof usePlayback>; label: string }) {
  const { at, last, playing, speed, seek, toggle, setSpeed } = playback;
  const speedId = useId();
  return <div className="playback" aria-label={label}>
    <button type="button" onClick={() => seek(0)} disabled={!at && !playing} aria-label="Đặt lại" title="Đặt lại"><Icon kind="reset"/></button>
    <button type="button" onClick={() => seek(at-1)} disabled={!at} aria-label="Bước trước" title="Bước trước"><Icon kind="left"/></button>
    <button type="button" className="play-button" onClick={toggle} disabled={!last}><Icon kind={playing ? 'pause' : 'play'}/>{playing ? 'Tạm dừng' : 'Phát'}</button>
    <button type="button" onClick={() => seek(at+1)} disabled={at >= last} aria-label="Bước sau" title="Bước sau"><Icon kind="right"/></button>
    <label className="speed-label" htmlFor={speedId}>Tốc độ</label>
    <select id={speedId} value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option></select>
    <output className="step-display">{at} / {last}</output>
  </div>;
}

export function Icon({ kind }: { kind: 'reset' | 'left' | 'right' | 'play' | 'pause' | 'import' | 'plus' | 'check' | 'code' | 'graph' | 'table' | 'close' }) {
  const d = { reset: 'M4 7a5.5 5.5 0 1 1 0 5M4 3v4h4', left: 'm10 4-4 4 4 4', right: 'm6 4 4 4-4 4', play: 'm6 3 7 5-7 5Z', pause: 'M6 4v8m4-8v8', import: 'M8 2v8m-3-3 3 3 3-3M3 10v3h10v-3', plus: 'M8 3v10M3 8h10', check: 'm3 8 3 3 7-7', code: 'm5 4-4 4 4 4m6-8 4 4-4 4M9 3 7 13', graph: 'M5 8h5m0 0 2-3m-2 3 2 3M5 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm9-4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm0 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z', table: 'M2.5 3h11v10h-11zM2.5 7h11M7 3v10', close: 'm4 4 8 8m0-8-8 8' }[kind];
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
}
