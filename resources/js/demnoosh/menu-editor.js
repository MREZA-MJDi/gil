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
      const file = input.files[0];
      if (file) body.set('image', file);
      if (m) body.set('_method', 'PATCH');
      await API.post('/products' + (m ? '/' + m[4] : ''), body);
      await R(true);
    },
    m ? `<button class="btn dg" onclick="mdel(${i})">حذف</button>` : '',
  );
  const label = document.createElement('label');
  label.textContent = 'تصویر غذا را اینجا رها کن یا فایل را انتخاب کن';
  label.className = 'food-image-drop';
  const input = document.createElement('input');
  input.id = 'menu-image';
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/webp';
  label.append(input);
  label.addEventListener('dragover', event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  label.addEventListener('drop', event => {
    event.preventDefault();
    const files = event.dataTransfer.files;
    if (files.length !== 1 || !['image/png', 'image/jpeg', 'image/webp'].includes(files[0].type)) {
      toast('یک تصویر JPG، PNG یا WebP انتخاب کن');
      return;
    }
    input.files = files;
  });
  $('#mb .fa').before(label);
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
