function categoryForm(id) {
  const row = D.categories.find(item => item.id === id);
  fm(row ? 'ویرایش دسته' : 'دسته جدید', [
    { k: 'name', l: 'نام', t: 'text', v: row?.name || '' },
    { k: 'is_active', l: 'فعال', t: 'sw', v: row?.is_active ?? true },
  ], async values => {
    await API.req(row ? 'PATCH' : 'POST', row ? '/categories/' + id : '/categories', values);
    await R(true);
  }, row ? `<button class="btn dg" onclick="removeRecord('/categories/${id}')">حذف</button>` : '');
}
function mEdit(i) {
  const m = MENU[i],
    categories = Object.entries(CATS).filter(([k]) => k !== 'all');
  if (!categories.length) return categoryForm();
  fm(
    m ? 'ویرایش آیتم' : 'آیتم جدید',
    [
      { k: 'name', l: 'نام', t: 'text', v: m?.[0] || '' },
      { k: 'price', l: 'قیمت', t: 'text', v: m?.[1] ?? '' },
      {
        k: 'cat',
        l: 'دسته',
        t: 'seg',
        v: m?.[2] || categories[0][0],
        o: categories,
      },
      { k: 'av', l: 'نمایش در منو', t: 'sw', v: m?.[5] ?? true },
    ],
    async (v) => {
      const body = new FormData();
      Object.entries({
        name: v.name.trim(),
        category_id: v.cat.slice(1),
        base_price: v.price,
        status: v.av ? 'active' : 'inactive',
      }).forEach(([k, value]) => body.set(k, value));
      const file = await cropFile();
      if (file) body.set('image', file);
      if (m) body.set('_method', 'PATCH');
      await API.post('/products' + (m ? '/' + m[4] : ''), body);
      await R(true);
    },
    m ? `<button class="btn dg" onclick="mdel(${i})">حذف</button>` : '',
  );
  const label = document.createElement('label');
  label.textContent = 'تصویر محصول';
  const input = document.createElement('input');
  input.id = 'menu-image';
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/webp';
  label.append(input);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 800;
  canvas.style.cssText = 'width:100%;max-width:320px;display:none;touch-action:none';
  const controls = document.createElement('div');
  controls.hidden = true;
  const sliders = ['زوم', 'افقی', 'عمودی'].map((name, i) => {
    const row = document.createElement('label');
    row.textContent = name;
    const range = document.createElement('input');
    range.type = 'range'; range.min = i ? '0' : '1'; range.max = i ? '1' : '4';
    range.step = '0.01'; range.value = i ? '0.5' : '1';
    row.append(range); controls.append(row);
    range.addEventListener('input', draw);
    return range;
  });
  let image = null, pending = false, generation = 0;
  function draw() {
    if (!image) return;
    const [zoom, x, y] = sliders.map(s => Number(s.value));
    const side = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
    canvas.getContext('2d').drawImage(image, (image.naturalWidth-side)*x,
      (image.naturalHeight-side)*y, side, side, 0, 0, 800, 800);
  }
  input.addEventListener('change', async () => {
    const version = ++generation;
    image = null; pending = false; canvas.style.display = 'none'; controls.hidden = true;
    const file = input.files[0];
    if (!file) return;
    pending = true;
    const url = URL.createObjectURL(file);
    try {
      const next = new Image(); next.src = url; await next.decode();
      if (version !== generation) return;
      image = next; sliders.forEach((s,i) => s.value = i ? '0.5' : '1');
      canvas.style.display = 'block'; controls.hidden = false; draw();
    } catch (e) {
      if (version === generation) { input.value = ''; toast('تصویر معتبر نیست'); }
    } finally { URL.revokeObjectURL(url); if (version === generation) pending = false; }
  });
  const reset = document.createElement('button');
  reset.type = 'button'; reset.textContent = 'لغو تصویر جدید';
  reset.onclick = () => { input.value = ''; input.dispatchEvent(new Event('change')); };
  controls.append(reset);
  async function cropFile() {
    if (pending) throw Error('لطفاً منتظر آماده شدن تصویر بمانید');
    if (!input.files.length) return null;
    if (!image) throw Error('تصویر معتبر نیست');
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!blob) throw Error('برش تصویر ناموفق بود');
    return new File([blob], 'food.jpg', {type:'image/jpeg'});
  }
  $('#mb .fa').before(label, canvas, controls);
}
async function mdel(i) {
  try {
    await API.req('DELETE', '/products/' + MENU[i][4]);
    cl();
    await R(true);
  } catch (e) {
    toast(e.message);
  }
}
async function mav(i) {
  const m = MENU[i];
  try {
    await API.req('PATCH', '/products/' + m[4] + '/status', {
      status: m[5] ? 'inactive' : 'active',
    });
    await R(true);
  } catch (e) {
    toast(e.message);
  }
}
