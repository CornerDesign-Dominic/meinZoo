import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, buy, buildEnclosure, advance, cashBalance, loadGame, MONTH, stats } from '../game.js';

test('sub-unit income survives uneven ticks and save/load', () => {
  const z = newGame(0);
  buy(z,'fox','m',0);
  buildEnclosure(z,1);
  const initial = z.cash;
  const copy = structuredClone(z);
  advance(z,MONTH);
  advance(copy,7777);
  const restored = loadGame(JSON.parse(JSON.stringify(copy)));
  advance(restored,MONTH-7777);
  assert.equal(cashBalance(restored),cashBalance(z));
  assert.equal(cashBalance(z),initial+stats(z).net);
});
