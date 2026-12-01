'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pub = path.join(__dirname, '..', 'public');
const read = file => fs.readFileSync(path.join(pub, file), 'utf8');

test('hand-painted sprite sheet defines every player race and enemy', () => {
  const svg = read('assets/handpainted-sprites.svg');
  for (const id of ['human','elf','dwarf','orc','demon','dragon','scarecrow','scarecrow-elite','boss']) {
    assert.match(svg, new RegExp('<symbol id="' + id + '"\\b'));
  }
});

test('PvP character renderer and practice dummy use the hand-painted sprite sheet', () => {
  const app = read('app.js');
  for (const id of ['human','elf','dwarf','orc','demon','dragon']) {
    assert.ok(app.includes('#' + id), 'missing race sprite: ' + id);
  }
  assert.ok(app.includes('handpainted-sprites.svg?v=handpainted-01#scarecrow'));
  assert.doesNotMatch(app, /pixel-art\\.svg[^'"]*#(?:human|elf|dwarf|orc|demon|dragon)/);
});

test('PvE party, normal and elite scarecrows, and three-headed boss use the new art', () => {
  const pve = read('pve.js');
  assert.ok(pve.includes('handpainted-sprites.svg?v=handpainted-01#'));
  assert.ok(pve.includes('/assets/scarecrow.svg?v=handpainted-01'));
  assert.ok(pve.includes('/assets/scarecrow-elite.svg?v=handpainted-01'));
  assert.ok(pve.includes('/assets/fire-dragon-three-heads.svg?v=handpainted-01'));
});

test('enemy SVG wrappers point to the correct sprite symbols', () => {
  assert.match(read('assets/scarecrow.svg'), /handpainted-sprites\\.svg[^"]*#scarecrow/);
  assert.match(read('assets/scarecrow-elite.svg'), /handpainted-sprites\\.svg[^"]*#scarecrow-elite/);
  assert.match(read('assets/fire-dragon-three-heads.svg'), /handpainted-sprites\\.svg[^"]*#boss/);
});
