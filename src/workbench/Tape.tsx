import { useLayoutEffect, useRef } from 'react';
import { formatWord } from '../core/dfa';
import { PlaybackControls } from './PlaybackControls';
import type { usePlayback } from './PlaybackControls';
import type { FormEvent } from 'react';

export function Tape({ word, text, onText, onRun, playback }: {
  word: string[] | null;
  text: string;
  onText: (text: string) => void;
  onRun: (event: FormEvent) => void;
  playback: ReturnType<typeof usePlayback>;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = scroll.current;
    const cell = current.current;
    if (!box || !cell) return;
    const distance = cell.offsetLeft + cell.offsetWidth - box.clientWidth;
    if (distance > box.scrollLeft) box.scrollLeft = distance + 8;
    if (cell.offsetLeft < box.scrollLeft) box.scrollLeft = cell.offsetLeft;
  }, [playback.at, word]);

  return <section className="tape-sheet" aria-labelledby="tape-heading">
    <div className="tape-heading"><h2 id="tape-heading">Băng kiểm chứng</h2><span className="subtle">Hai máy đọc cùng một ký hiệu</span></div>
    <div className="tape-body">
      <form onSubmit={onRun} className="tape-form">
        <label htmlFor="tape-word">Chuỗi w</label>
        <input id="tape-word" value={text} onChange={event => onText(event.target.value)} placeholder="ε" autoComplete="off" spellCheck={false}/>
        <button type="submit">Chạy chuỗi</button>
      </form>
      <div ref={scroll} className="tape-run" aria-label={'Chuỗi trên băng: ' + formatWord(word)}>
        {word === null ? <span className="tape-blank">Nhập chuỗi hoặc chọn một phản ví dụ</span> : word.length === 0 ? <span className="tape-cell tape-current">ε</span> :
          word.map((symbol,index) => <span key={index} ref={index + 1 === playback.at ? current : undefined}
            className={`tape-cell${index + 1 === playback.at ? ' tape-current' : index < playback.at ? ' tape-read' : ''}`}>{symbol}</span>)}
      </div>
      <PlaybackControls playback={playback} label="Điều khiển băng kiểm chứng"/>
    </div>
  </section>;
}
