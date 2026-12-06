const cl = () => $('#md').classList.remove('on');
function fm(title, fs, ok, extra) {
  FS = {};
  fs.forEach((x) => (FS[x.k] = x.v));
  const C = {
    text: (x) =>
      `<input class="in" value="${esc(x.v)}" oninput="FS['${x.k}']=this.value">`,
    num: (x) =>
      `<div class="st big"><button type="button" onclick="fn('${x.k}',-${x.s || 1},${x.min ?? 0},${x.max ?? 1e9})">−</button><b id="f_${x.k}">${f(x.v)}</b><button type="button" onclick="fn('${x.k}',${x.s || 1},${x.min ?? 0},${x.max ?? 1e9})">+</button></div>`,
    seg: (x) =>
      `<div class="sg">${x.o.map((o) => `<button type="button" class="${o[0] == x.v ? 'on' : ''}" onclick="fs2('${x.k}','${o[0]}',this)">${esc(o[1])}</button>`).join('')}</div>`,
    sw: (x) =>
      `<button type="button" class="sw ${x.v ? 'on' : ''}" onclick="FS['${x.k}']=!FS['${x.k}'];this.classList.toggle('on')"><i></i></button>`,
    info: (x) => `<div style="font-size:22px;font-weight:800">${x.v}</div>`,
  };
  $('#mb').innerHTML =
    `<form class="cd fm"><h3>${title}</h3>${fs.map((x) => `<label>${x.l}</label>` + C[x.t](x)).join('')}<div class="fa"><button class="btn" type="submit">ذخیره</button>${(extra || '').replaceAll('<button ', '<button type="button" ')}<button type="button" class="btn g2" onclick="cl()">بستن</button></div></form>`;
  $('#mb form').addEventListener('submit', event => {
    event.preventDefault();
    fok();
  });
  FOK = ok;
  $('#md').classList.add('on');
}
function fn(k, d, a, b) {
  FS[k] = Math.min(b, Math.max(a, FS[k] + d));
  $('#f_' + k).textContent = f(FS[k]);
}
function fs2(k, v, el) {
  FS[k] = v;
  el.parentNode
    .querySelectorAll('button')
    .forEach((b) => b.classList.toggle('on', b == el));
}
async function fok() {
  if (fok.busy) return;
  fok.busy = true;
  try {
    if ((await FOK(FS)) !== false) cl();
  } catch (e) {
    toast(e.message);
  } finally {
    fok.busy = false;
  }
}
