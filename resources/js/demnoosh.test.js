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
  const root = { innerHTML: '', content: 'تومان' };
  const context = vm.createContext({
    FormData,
    document: { querySelector: () => root },
    location: { hash: '#dash' },
    addEventListener() {},
    fetch: () => new Promise(() => {}),
  });
  script.runInContext(context);
  return (code) => vm.runInContext(code, context);
}
test('all eight navigation targets have a renderer', () => {
  assert.equal(
    panel()('NAV.length===8 && NAV.every(([id])=>typeof V[id]==="function")'),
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
