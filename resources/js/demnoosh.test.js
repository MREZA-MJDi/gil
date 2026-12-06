import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const blade = read('../views/demnoosh/panel.blade.php');
const scripts = Array.from(
  blade.matchAll(/resource_path\('js\/([^']+)'\)/g),
  (m) => read('./' + m[1]),
);
const script = new vm.Script(scripts.join('\n'));

function panel() {
  const root = { innerHTML: '', content: 'تومان', addEventListener() {} };
  const location = new URL('https://gil.test/sub/admin#dash');
  const updateUrl = (_state, _title, url) => { location.href = url; };
  const context = vm.createContext({
    FormData,
    URL,
    URLSearchParams,
    document: { querySelector: selector => selector.includes('admin-root') ? {content: 'https://gil.test/sub/admin'} : root },
    location,
    history: {replaceState: updateUrl, pushState: updateUrl},
    addEventListener() {},
    fetch: () => new Promise(() => {}),
  });
  script.runInContext(context);
  return (code) => vm.runInContext(code, context);
}
test('all navigation targets have a renderer', () => {
  assert.equal(
    panel()('NAV.length===11 && NAV.every(([id])=>typeof V[id]==="function")'),
    true,
  );
});
test('an inactive table never receives a QR or appears in floor layout', () => {
  const run = panel();
  assert.equal(run('tableRows([{is_active:false}]).length'), 0);
  assert.equal(
    run(
      'tableRows([{id:8,is_active:true,pos_x:0,pos_y:0,seats:2,shape:"round"}])[0][1]',
    ),
    0,
  );
});
test('empty kitchen and POS render from server state without demonstration orders', () => {
  const run = panel();
  assert.match(run('V.kds()'), /آشپزخانه/);
  assert.match(run("ptab='q';V.pos()"), /منتظر تأیید/);
  assert.doesNotMatch(run('V.pos()'), /لاته/);
});

test('legacy links and section changes preserve the installation path without a hash', () => {
  const run = panel();
  assert.equal(run('location.href'), 'https://gil.test/sub/admin');
  run("navigate('menu')");
  assert.equal(run('location.href'), 'https://gil.test/sub/admin?page=menu');
});

test('POS cart keeps product identity across catalog pages', () => {
  const run = panel();
  run("cart[42] = {id:42, name:'چای', price:800, quantity:2}; MENU.splice(0, MENU.length, ['قهوه',900,'c2','',88,true])");
  assert.equal(run('cartTotal()'), 1600);
  assert.match(run('V.pos()'), /id="line-42"/);
  assert.match(run('V.pos()'), /onclick="add\(88,1\)"/);
});

test('reservation agenda keeps minutes and the configured table name', () => {
  const run = panel();
  run("D.resDay='2026-12-06';D.rows=[[9,0,0,0,0,4,'free','r','','حیاط']];D.res=[{starts_at:'2026-12-06T18:30:00+03:30',duration_minutes:90,customer_name:'مهمان',party_size:2,table:{name:'حیاط'}}]");
  const html = run('V.res()');
  assert.match(html, /۱۸:۳۰ تا ۲۰:۰۰/);
  assert.match(html, /حیاط/);
});

test('stock alert ignores unset thresholds and inactive ingredients', () => {
  const run = panel();
  run("D.inv=[['الف','g',0,1,null,1,0,true],['ب','g',1,2,2,2,0,false],['ج','g',1,2,2,3,0,true]]");
  assert.equal((run('V.inv()').match(/کمبود موجودی/g) || []).length, 1);
});

test('order history keeps the selected status and sort when paging', () => {
  const run = panel();
  run("location.search='?page=orders&sort=priority&status=ready';D.orders={current_page:1,last_page:2,data:[{number:'A12',created_at:'2026-12-06T12:00:00Z',status:'ready',total:500}]}");
  const html = run('V.orders()');
  assert.match(html, /A12/);
  assert.match(html, /پخته‌شده و آماده تحویل/);
  assert.match(html, /status=ready&amp;sort=priority&amp;p=2/);
});
