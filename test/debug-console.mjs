// Debug console commands without a browser: bad numbers must not corrupt the game state.
// 執行：npm test

import assert from 'node:assert';

const el = () => ({ textContent: '', scrollTop: 0, scrollHeight: 0, value: '', classList: { toggle() {}, contains() { return false; } }, addEventListener() {}, focus() {} });
globalThis.window = { addEventListener() {} };
globalThis.document = { getElementById: () => el() };

const { DebugConsole } = await import('../src/debug/console.js');

let passed = 0;
function ok(cond, name) { assert.ok(cond, name); console.log('  ✓ ' + name); passed++; }

function makeGame() {
  return {
    player: { pos: { x: 10, y: 5, z: 20 } },
    world: { heightAt: () => 3, biomeAt: () => 'plains', seed: 's' },
    destiny: { axes: { explorer: 0, restorer: 0 }, ecoStability: 50, adjustEco(v) { this.ecoStability += v; } },
    abilities: { unlocked: new Set(), active: new Set() },
    renderer: { renderer: { info: { render: { calls: 87, triangles: 123456 }, memory: { geometries: 40, textures: 12 } }, getPixelRatio: () => 1.5 } }
  };
}

console.log('\n[debug console]');
{
  const g = makeGame(), c = new DebugConsole(g);
  const last = () => c.logEl.textContent.trim().split('\n').pop();

  c.run('tp abc 5');
  ok(g.player.pos.x === 10 && g.player.pos.z === 20, 'tp 非數字不移動玩家');
  ok(last().includes('用法'), 'tp 非數字顯示用法');
  c.run('tp 7');
  ok(g.player.pos.x === 10, 'tp 少一個座標不移動');
  c.run('tp -12.5 30');
  ok(g.player.pos.x === -12.5 && g.player.pos.z === 30 && g.player.pos.y === 5, 'tp 正常傳送並貼地');

  c.run('destiny explorer lots');
  ok(g.destiny.axes.explorer === 0, 'destiny 非數字不寫入 NaN');
  c.run('destiny explorer');
  ok(g.destiny.axes.explorer === 10, 'destiny 省略數值時 +10');
  c.run('destiny restorer -3');
  ok(g.destiny.axes.restorer === -3, 'destiny 可給負數');

  c.run('eco x');
  ok(g.destiny.ecoStability === 50, 'eco 非數字不變');
  c.run('eco');
  ok(g.destiny.ecoStability === 49, 'eco 省略數值時 -1');

  c.run('unlock');
  ok(g.abilities.unlocked.size === 0 && last().includes('用法'), 'unlock 無參數不加入 undefined');
  c.run('unlock flying');
  ok(g.abilities.unlocked.size === 0 && last().includes('未知能力'), 'unlock 未知能力被拒');
  c.run('unlock geopulse');
  ok(g.abilities.unlocked.has('geopulse') && g.abilities.active.has('geopulse'), 'unlock 單一能力');
  c.run('unlock all');
  ok(g.abilities.unlocked.size === 7, 'unlock all 解鎖 7 個能力');

  c.run('stats');
  ok(/draw calls=87/.test(last()) && /三角形=123456/.test(last()) && /pixelRatio=1.5/.test(last()), 'stats 顯示 renderer.info');
  const bare = new DebugConsole({ ...makeGame(), renderer: null });
  bare.run('stats');
  ok(bare.logEl.textContent.includes('沒有 renderer'), 'stats 沒有 renderer 時不報錯');

  c.run('help');
  ok(c.logEl.textContent.includes('stats'), 'help 列出 stats');
}

console.log('\n全部通過：' + passed + ' 項斷言 ✔');
