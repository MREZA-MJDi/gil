const V = {};
const spark = (a, c = 'var(--ac)') => {
  const m = Math.max(1, ...a),
    w = 100 / (a.length - 1);
  const p = a.map((v, i) => `${i * w},${40 - (v / m) * 34}`).join(' ');
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points="${p}" fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke"/><polygon points="0,40 ${p} 100,40" fill="${c}" opacity=".15"/></svg>`;
};
const area = (a, b) => {
  const W = 600,
    H = 200,
    m = Math.max(1, ...a, ...b) * 1.1,
    x = (i) => (i * W) / (a.length - 1),
    y = (v) => H - (v / m) * H,
    P = (s) => s.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
  let g = '';
  for (let i = 0; i < 5; i++)
    g += `<line x1="0" x2="${W}" y1="${(i * H) / 4}" y2="${(i * H) / 4}" stroke="var(--ln)"/>`;
  return `<svg viewBox="0 0 ${W} ${H + 4}" style="width:100%;height:220px">${g}<path d="${P(b)}" fill="none" stroke="var(--mut)" stroke-dasharray="5 5" stroke-width="2"/><path d="${P(a)}L${W},${H}L0,${H}Z" fill="var(--ac)" opacity=".18"/><path d="${P(a)}" fill="none" stroke="var(--ac)" stroke-width="3.5" stroke-linecap="round"/></svg>`;
};
const donut = (d, cols) => {
  let o = 0,
    t = d.reduce((s, x) => s + x[1], 0) || 1;
  return `<svg viewBox="0 0 42 42" style="width:150px;transform:rotate(-90deg)">${d
    .map((x, i) => {
      const v = (x[1] / t) * 100,
        e = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${cols[i]}" stroke-width="6" stroke-dasharray="${v - 1} ${101 - v}" stroke-dashoffset="${-o}"/>`;
      o += v;
      return e;
    })
    .join('')}</svg>`;
};
