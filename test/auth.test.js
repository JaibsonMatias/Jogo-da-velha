const assert = require('node:assert/strict');
const test = require('node:test');
const {
  createJwtSecret,
  hashPassword,
  verifyPassword,
  issueAccessToken,
  verifyAccessToken,
} = require('../auth');

test('password hash verifies only the original password', () => {
  const stored = hashPassword('Senha-forte-123');
  assert.match(stored, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  assert.equal(verifyPassword('Senha-forte-123', stored), true);
  assert.equal(verifyPassword('senha-incorreta', stored), false);
  assert.equal(verifyPassword('Senha-forte-123', 'invalid'), false);
});

test('production requires a configured JWT secret of at least 32 bytes', () => {
  assert.throws(() => createJwtSecret({ NODE_ENV: 'production' }), /required in production/);
  assert.throws(() => createJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'short' }), /at least 32 bytes/);
  assert.equal(createJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'a'.repeat(32) }), 'a'.repeat(32));
});

test('development generates an unpredictable secret when none is configured', () => {
  const first = createJwtSecret({ NODE_ENV: 'test' });
  const second = createJwtSecret({ NODE_ENV: 'test' });
  assert.equal(first.length, 64);
  assert.notEqual(first, second);
});

test('access tokens are signed and verified with HS256', () => {
  const secret = 'a'.repeat(32);
  const token = issueAccessToken({ id: 42, username: 'jogador' }, secret, '8h');
  const payload = verifyAccessToken(token, secret);
  assert.equal(payload.sub, '42');
  assert.equal(payload.username, 'jogador');
  assert.throws(() => verifyAccessToken(token, 'b'.repeat(32)));
});
