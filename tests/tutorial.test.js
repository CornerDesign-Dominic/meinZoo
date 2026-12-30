import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, buy, buildEnclosure, assign, buildStand } from '../game.js';
import { ensureTaskBook, syncTutorialProgress, currentTutorialStep, activateTutorial,
  acknowledgeTutorialStep, skipTutorial, tutorialSteps, taskGroups } from '../tutorial.js';

test('new players progress through actual purchases and construction', () => {
  const zoo = newGame(0);
  ensureTaskBook(zoo, true);
  assert.equal(currentTutorialStep(zoo).id, 'buy');
  buy(zoo, 'ibex', 'w', 0);
  assert.equal(currentTutorialStep(zoo).id, 'build');
  const pen = buildEnclosure(zoo, zoo.animals[0].id);
  assert.equal(currentTutorialStep(zoo).id, 'settle');
  buy(zoo, 'ibex', 'm', 0);
  assert.equal(currentTutorialStep(zoo).id, 'settle');
  assert.equal(assign(zoo, zoo.animals[1].id, pen.id), true);
  assert.equal(currentTutorialStep(zoo).id, 'welfare');
  assert.equal(acknowledgeTutorialStep(zoo, 'buy'), false);
  assert.equal(acknowledgeTutorialStep(zoo, 'welfare'), true);
  assert.equal(currentTutorialStep(zoo).id, 'stand');
  buildStand(zoo, 'drinks');
  assert.equal(currentTutorialStep(zoo).id, 'breeding');
  assert.equal(acknowledgeTutorialStep(zoo, 'breeding'), true);
  assert.equal(currentTutorialStep(zoo), null);
  assert.equal(ensureTaskBook(zoo).status, 'completed');
  assert.equal(ensureTaskBook(zoo).completed.length, tutorialSteps.length);
  assert.equal(activateTutorial(zoo), null);
});

test('skip survives reload, can resume, and existing saves are not interrupted', () => {
  let zoo = newGame(0);
  ensureTaskBook(zoo, true);
  skipTutorial(zoo);
  zoo = loadGame(JSON.parse(JSON.stringify(zoo)), 0);
  assert.equal(currentTutorialStep(zoo), null);
  assert.equal(ensureTaskBook(zoo).status, 'skipped');
  assert.equal(activateTutorial(zoo).id, 'buy');
  buy(zoo, 'ibex', 'w', 0);
  syncTutorialProgress(zoo);
  zoo = loadGame(JSON.parse(JSON.stringify(zoo)), 0);
  assert.equal(currentTutorialStep(zoo).id, 'build');
  const existing = newGame(0);
  buy(existing, 'ibex', 'w', 0);
  buildEnclosure(existing, existing.animals[0].id);
  ensureTaskBook(existing);
  assert.equal(currentTutorialStep(existing), null);
  assert.equal(activateTutorial(existing).id, 'settle');
});

test('out-of-order actions persist, completion never regresses and no reward is configured', () => {
  const zoo = newGame(0);
  ensureTaskBook(zoo, true);
  assert.equal(activateTutorial(zoo, 'stand').id, 'stand');
  buildStand(zoo, 'drinks');
  assert.equal(currentTutorialStep(zoo).id, 'buy');
  zoo.stands = [];
  assert.ok(syncTutorialProgress(zoo).completed.includes('stand'));
  assert.ok(taskGroups.every(group => !group.tasks.length));
  assert.equal(zoo.tokens, 64);
});
