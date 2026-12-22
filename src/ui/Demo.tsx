import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { move, muscle, nameOf } from '../moves';
import { Scene } from './Scene';
type Viewer = { view(a: number): void; speed(r: number): void; highlight(v: boolean): void; dispose(): void; rate: number };
/** The turnable 3D athlete. `controls` adds angles, pause and slow motion. */
export function Demo({ id, scene = 1, cue = true, controls = false, plain = false }: { id: string; scene?: number; cue?: boolean; controls?: boolean; plain?: boolean }) {
  const box = useRef<HTMLDivElement>(null), line = useRef<HTMLParagraphElement>(null), v = useRef<Viewer>(null);
  const m = move(id), [state, set] = useState<'load' | 'ok' | 'fail'>('load'), [paused, pause] = useState(false), [slow, slowly] = useState(false);
  useEffect(() => {
    if (!m || !box.current) return; let off = false; set('load');
    const tick = (t: number) => { const c = (m.cues.find(c => t < c.until) ?? m.cues[0]).text; if (line.current && line.current.textContent !== c) line.current.textContent = c; };
    import('../viewer.js').then(x => x.mount(box.current, { base: import.meta.env.BASE_URL + 'demo/', clip: id, primary: (plain ? [] : m.primary) as never[], secondary: (plain ? [] : m.secondary) as never[], ...m.view, onTick: tick }))
      .then(w => { if (off) return w.dispose(); v.current = w as Viewer; pause(w.rate === 0); set('ok'); }).catch(e => { console.error(e); if (!off) set('fail'); });
    return () => { off = true; v.current?.dispose(); v.current = null; };
  }, [id, m]);
  useEffect(() => { if (state === 'ok') v.current?.speed(paused ? 0 : slow ? .4 : 1); }, [paused, slow, state]);
  return <div className="demo">
    <div className="stage"><Scene n={scene} /><div className="canvas" ref={box} />{(!m || state !== 'ok') && <p className="load">{!m ? 'No demo for this one yet' : state === 'fail' ? 'The demo could not load' : 'Loading demo'}</p>}</div>
    {cue && m && <p className="cue" ref={line} aria-hidden="true">{m.cues[0].text}</p>}
    {controls && m && <div className="demo-keys"><div className="seg">{([['Side', Math.sin(m.view.yaw) > 0 ? Math.PI / 2 : -Math.PI / 2], ['Front', 0], ['Back', Math.PI]] as const).map(([t, a]) => <button key={t} onClick={() => v.current?.view(a)}>{t}</button>)}</div>
      <div className="seg"><button onClick={() => pause(!paused)}>{paused ? <Play weight="fill" /> : <Pause weight="fill" />}{paused ? 'Play' : 'Pause'}</button><button aria-pressed={slow} onClick={() => slowly(!slow)}>Slow motion</button></div></div>}
  </div>;
}
export function HowTo({ id }: { id: string }) {
  const m = move(id); if (!m) return <p className="pad">Written steps for {nameOf(id).toLowerCase()} are still being made.</p>;
  return <div className="howto"><p><i className="key main" />Works: {m.primary.map(muscle).join(', ')}</p>{m.secondary.length > 0 && <p><i className="key" />Also: {m.secondary.map(muscle).join(', ')}</p>}
    <h3>Get it right</h3><ol>{m.steps.map(s => <li key={s}>{s}</li>)}</ol><h3>Watch out for</h3><ul>{m.avoid.map(s => <li key={s}>{s}</li>)}</ul></div>;
}
