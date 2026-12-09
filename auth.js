const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

function createJwtSecret(env = process.env) {
  const configured = env.JWT_SECRET;
  if (configured && Buffer.byteLength(configured, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
  }
  if (env.NODE_ENV === 'production' && !configured) {
    throw new Error('JWT_SECRET is required in production.');
  }
  return configured || crypto.randomBytes(32).toString('hex');
}

function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new TypeError('Password length must be between 8 and 128 characters.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128 || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expected] = parts;
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expected)) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, 'hex');
  return crypto.timingSafeEqual(actual, expectedBuffer);
}

function issueAccessToken(user, secret, ttl = '8h') {
  return jwt.sign(
    { sub: String(user.id), username: user.username },
    secret,
    { algorithm: 'HS256', expiresIn: ttl },
  );
}

function verifyAccessToken(token, secret) {
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
}

module.exports = {
  createJwtSecret,
  hashPassword,
  verifyPassword,
  issueAccessToken,
  verifyAccessToken,
};
