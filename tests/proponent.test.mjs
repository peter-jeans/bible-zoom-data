import test from 'node:test';
import assert from 'node:assert/strict';
import { verifiedProponent } from '../scripts/lib/cards.mjs';

test('registered names take priority over surname guesses', () => {
  const adams = { name: 'Marilyn McCord Adams', surname: 'Adams', given: 'Marilyn McCord' };
  const other = { name: 'Clare Adams', surname: 'Adams', given: 'Clare' };
  const lewis = { name: 'CS Lewis', surname: 'Lewis', given: 'Clive' };
  const scholars = [other, adams, lewis];
  for (const person of scholars) assert.equal(verifiedProponent(person.name, scholars), person);
  assert.equal(verifiedProponent('Peter Adams', scholars), null);
  assert.equal(verifiedProponent('Nobody Unknown', scholars), null);
  assert.equal(verifiedProponent('', scholars), null);
});
