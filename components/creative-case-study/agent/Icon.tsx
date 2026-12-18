const paths={
  art:"M3 6v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2Z M3 16l5-5 4 4 3-3 6 6 M15 8h.1",
  box:"M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M3 11v2m18-2v2M11 4h2m-2 16h2",
  object:"M4 3l5 16 3-6 6-3L4 3Zm9 11 6 6M19 2v4m-2-2h4M4 17v4m-2-2h4",
  chat:"M20 4H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3v4l5-4h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM7 9h10M7 13h6",
  wand:"M4 21l-1-1L15 8l2 2L5 22Zm7-8 2 2M7 2v6M4 5h6m9-3v4m-2-2h4m-2 10v6m-3-3h6",
  star:"M10.5 3c.7 5.9 2.5 8.1 8.5 9-6 .8-7.7 3-8.5 9-.8-6-2.5-8.2-8.5-9 6-.9 7.7-3.1 8.5-9Zm9-2v6m-3-3h6",
  globe:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-18 0h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18Z",
  copy:"M8 8h12v13H8zM4 16H3V3h12v1",
  ok:"m4 12 5 5L20 6",
  down:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  right:"M3 12h17m-7-7 7 7-7 7",
  undo:"m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-1",
  redo:"m16 4 5 5-5 5m5-5H10a6 6 0 0 0 0 12h1",
  compare:"M12 2v20M8 5H3v14h5m8 0h5V5h-5",
  safe:"M12 2 3 6v5c0 6 6 10 9 11 3-1 9-5 9-11V6ZM8 12l3 3 5-6",
  palette:"M12 3a9 9 0 1 0 0 18c2 0 3-1 2-3s0-3 2-3h2c5 0 4-12-6-12ZM7 11h.2M10 7h.2M15 8h.2M18 11h.2",
  text:"M3 5h12M9 2v3m4 0c-1 6-4 10-10 13M6 9c1 2 3 5 6 6m1 6 5-12 5 12m-8-4h6",
  crop:"M6 2v16h16M2 6h16v16M10 14 22 2",
  list:"M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1",
  code:"m6 7-5 5 5 5m12-10 5 5-5 5M15 3 9 21",
  plus:"M4 12h16M12 4v16",
  close:"m5 5 14 14M5 19 19 5",
  layers:"m12 2 10 5-10 5L2 7ZM2 12l10 5 10-5M2 17l10 5 10-5",
  eye:"M2 12c5-10 15-10 20 0-5 10-15 10-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
};
export type Glyph=keyof typeof paths;
export function Icon({name,size=17}:{name:Glyph;size?:number}) {
  return <svg width={size} height={size} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]}/></svg>;
}
