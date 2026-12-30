import test from 'node:test';
import assert from 'node:assert/strict';
import { penFromHash, penSection, animalFromHash, standFromHash, officeSection,
  holdingSpeciesRoute, holdingKind, managementPage, managementRoute } from '../routes.js';

test('Detailseiten unterscheiden Gehege, Tier und Verkaufsstand', () => {
  const hash='#gehege-42/forschung';
  assert.equal(penFromHash(hash),42);
  assert.equal(penSection(hash),'forschung');
  assert.equal(penFromHash('#gehege-42/unbekannt'),null);
  assert.equal(animalFromHash('#tier-3'),3);
  assert.equal(standFromHash('#stand-3'),3);
  assert.equal(standFromHash('#tier-3'),null);
});

test('Büro erkennt direkte Links und begrenzt die Auswahl auf bekannte Ziele', () => {
  assert.equal(officeSection('#buero/tierkauf/12'),'tierkauf');
  assert.equal(officeSection('#buero/konto'),'konto');
  assert.equal(holdingKind(holdingSpeciesRoute('fox')),'fox');
  assert.equal(holdingKind(holdingSpeciesRoute('meerkat')),null);
  assert.equal(managementPage(managementRoute).view,'pens');
  assert.equal(managementPage(managementRoute+'/tiere').view,'animals');
  assert.equal(managementPage(managementRoute+'/constructor'),null);
});
