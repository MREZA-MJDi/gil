V.qr = function () {
  const selected = TABLES.find((t) => t[0] === tbl) || TABLES[0];
  return `<h1>تجربه مشتری با QR</h1><div class="sub">منوی واقعی میز را باز کنید یا کد را چاپ کنید.</div><div class="ph"><div class="hd"><h2>منوی میز</h2></div><div style="padding:14px">${selected ? `<select class="chip" onchange="tbl=+this.value;R()">${TABLES.map((t) => `<option value="${t[0]}" ${t === selected ? 'selected' : ''}>${esc(t[9])}</option>`).join('')}</select>${qrCard(selected)}` : 'میز فعالی ثبت نشده است.'}</div></div>`;
};
