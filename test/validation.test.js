const assert = require('node:assert/strict');
const test = require('node:test');
const {
  isValidEmailAddress,
  isValidUsername,
} = require('../server');

test('email validation accepts normal addresses and rejects malformed input', () => {
  assert.equal(isValidEmailAddress('alice@example.com'), true);
  assert.equal(isValidEmailAddress('first.last+tag@example.co.uk'), true);
  assert.equal(isValidEmailAddress('alice@@example.com'), false);
  assert.equal(isValidEmailAddress('.alice@example.com'), false);
  assert.equal(isValidEmailAddress('alice@example'), false);
  assert.equal(isValidEmailAddress('x'.repeat(255) + '@example.com'), false);
});

test('email validation handles adversarial input with bounded work', () => {
  const adversarial = '!@!.'.repeat(20000);
  assert.equal(isValidEmailAddress(adversarial), false);
});

test('username validation accepts only bounded safe identifiers', () => {
  assert.equal(isValidUsername('player_01'), true);
  assert.equal(isValidUsername('player.name-1'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('name with spaces'), false);
  assert.equal(isValidUsername('x'.repeat(31)), false);
});

