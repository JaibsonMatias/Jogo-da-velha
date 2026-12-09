const assert = require('node:assert/strict');
const test = require('node:test');
const {
  isValidEmailAddress,
  isValidUsername,
  isValidLoginInput,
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

test('login input requires a valid identifier and bounded password', () => {
  assert.equal(isValidLoginInput('player_01', 'Senha-forte-123'), true);
  assert.equal(isValidLoginInput('alice@example.com', 'Senha-forte-123'), true);
  assert.equal(isValidLoginInput('bad email', 'Senha-forte-123'), false);
  assert.equal(isValidLoginInput('player_01', 'short'), false);
  assert.equal(isValidLoginInput('player_01', 'x'.repeat(129)), false);
});
