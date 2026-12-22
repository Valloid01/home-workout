// Flat travel-poster landscapes. The scene changes as full weeks add up.
export const SCENES = [
  { name: 'Coast', sky: '#f6d98f', text: '#14263d' }, { name: 'Pine hills', sky: '#a9cfd6', text: '#14263d' },
  { name: 'Mountain lake', sky: '#e8a99a', text: '#14263d' }, { name: 'Evening dunes', sky: '#9fc6b4', text: '#14263d' },
];
const pine = (x: number, y: number, s: number, c: string) => <path key={`${x}`} fill={c} d={`M${x} ${y - 92 * s}l${17 * s} ${34 * s}h${-8 * s}l${16 * s} ${30 * s}h${-9 * s}l${17 * s} ${28 * s}h${-66 * s}l${17 * s} ${-28 * s}h${-9 * s}l${16 * s} ${-30 * s}h${-8 * s}z`} />;
const art = [
  <><circle cx="292" cy="236" r="104" fill="#f4b83a" /><path fill="#e8a99a" d="M0 330q66-44 128-18t120-30 182 32v80H0z" /><path fill="#2c6f9c" d="M0 344h430v70H0z" /><path fill="#7fb4c9" d="M0 344h430v8H0zM250 366h92v4h-92zM214 382h150v4H214z" /><path fill="#8fae4e" d="M0 396q118-30 234-6t196-10v140H0z" /><path fill="#4d8648" d="M0 436q200-34 430 0v84H0z" /></>,
  <><circle cx="290" cy="238" r="126" fill="#f4b83a" /><path fill="#2c6f9c" d="M0 336q90-52 190-22t240-22v80H0z" /><path fill="#1d5c3f" d="M0 372q80-44 176-20t254-20v90H0z" />{[24, 58, 88, 372, 404].map((x, i) => pine(x, 392 + (i % 2) * 8, .8 + (i % 3) * .14, '#123f2b'))}<path fill="#8fae4e" d="M0 404q120-30 230-8t200-10v134H0z" /><path fill="#4d8648" d="M0 436q200-34 430 0v84H0z" /></>,
  <><circle cx="318" cy="150" r="56" fill="#fbf3dc" /><path fill="#2c6f9c" d="M0 352L92 214l54 74 92-150 96 146 40-52 56 84v64H0z" /><path fill="#fbf3dc" d="M238 138l34 52-20-7-16 14-13-15-15 5zM92 214l22 30-14-4-10 9-16-8z" /><path fill="#7fb4c9" d="M0 348h430v62H0z" /><path fill="#fbf3dc" d="M44 366h110v4H44zM232 378h140v4H232z" /><path fill="#8fae4e" d="M0 402q120-26 230-6t200-10v134H0z" /><path fill="#4d8648" d="M0 436q200-34 430 0v84H0z" /></>,
  <><circle cx="286" cy="262" r="118" fill="#e8a99a" /><circle cx="286" cy="262" r="84" fill="#f4b83a" /><path fill="#14263d" d="M0 338h430v60H0z" /><path fill="#f4b83a" d="M246 350h80v4h-80zM222 364h128v4H222z" /><path fill="#a9643f" d="M0 392q92-56 190-22t240-26v96H0z" /><path fill="#d9964f" d="M0 418q130-40 246-12t184-14v128H0z" /><path fill="#f0c27a" d="M0 442q200-34 430 0v78H0z" /></>,
];
export const Scene = ({ n }: { n: number }) => <svg className="scene" viewBox="0 0 430 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill={SCENES[n].sky} d="M0 0h430v520H0z" />{art[n]}</svg>;
