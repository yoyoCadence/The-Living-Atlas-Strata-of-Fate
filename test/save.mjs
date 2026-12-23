// 存檔讀取的防呆：壞掉或別版本的存檔不該讓開場卡住。執行：npm test

import assert from 'node:assert';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
const { SaveSystem } = await import('../src/save/saveSystem.js');
const KEY = 'living-atlas-save-v1';

let passed = 0;
function ok(cond, name) { assert.ok(cond, name); console.log('  ✓ ' + name); passed++; }

console.log('\n[save]');
for (const [raw, name] of [
  ['not json', '不是 JSON'],
  ['"a string"', 'JSON 字串'],
  ['[1,2]', '陣列'],
  ['{}', '空物件'],
  ['{"version":2,"seed":"abc"}', '別的版本'],
  ['{"version":1}', '缺 seed'],
  ['{"version":1,"seed":""}', '空 seed']
]) {
  store.set(KEY, raw);
  ok(SaveSystem.peek() === null, name + ' → 當作沒有存檔');
}
store.set(KEY, JSON.stringify({ version: 1, seed: 'alpha', player: { x: 1, y: 2, z: 3 } }));
ok(SaveSystem.peek()?.seed === 'alpha', '正常存檔照常讀出');
store.set(KEY, JSON.stringify({ version: 1, seed: 12345 }));
ok(SaveSystem.peek()?.seed === 12345, '數字 seed 也可以');

// apply：玩家座標不完整時留在原地
const noop = { load() {} };
function game() {
  return {
    memory: noop, destiny: noop, myth: noop, rumor: noop, contradiction: noop, scanning: noop, inference: noop, abilities: noop,
    worldResponse: { load() {}, setWorld() {} },
    world: { scannables: [], animals: [], npcs: [] },
    player: { pos: { x: 10, y: 20, z: 30 }, yaw: 0.5 }
  };
}
{
  const g = game();
  new SaveSystem(g).apply({ version: 1, seed: 's', player: { x: 1, y: 2 } });
  ok(g.player.pos.x === 10 && g.player.pos.z === 30, '缺 z 時不移動玩家');
  new SaveSystem(g).apply({ version: 1, seed: 's', player: { x: 1, y: 'up', z: 3 } });
  ok(g.player.pos.y === 20, '座標不是數字時不移動玩家');
  new SaveSystem(g).apply({ version: 1, seed: 's', player: { x: 1, y: 2, z: 3, yaw: null } });
  ok(g.player.pos.x === 1 && g.player.pos.z === 3 && g.player.yaw === 0, '完整座標照常還原，yaw 缺省為 0');
}

console.log('\n全部通過：' + passed + ' 項斷言 ✔');
