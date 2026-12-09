const assert = require('node:assert/strict');
const test = require('node:test');
const { app, prisma } = require('../server');

test('API online autentica usuários e protege partidas contra concorrência', {
  skip: !process.env.DATABASE_URL,
}, async () => {
  await prisma.$connect();
  await prisma.jogada.deleteMany();
  await prisma.partida.deleteMany();
  await prisma.usuario.deleteMany();

  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, { method = 'GET', body, token } = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token) headers.authorization = `Bearer ${token}`;
    return fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function register(username) {
    const response = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        nome: username,
        email: `${username}@example.test`,
        username,
        senha: 'Senha-forte-123',
      },
    });
    assert.equal(response.status, 201);
    return response.json();
  }

  try {
    const invalidRegistration = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        nome: 'Invalid',
        email: '.invalid..address@example.test',
        username: 'invalid-user',
        senha: 'Senha-forte-123',
      },
    });
    assert.equal(invalidRegistration.status, 400);

    const alice = await register('alice');
    const bob = await register('bob');
    const outsider = await register('outsider');

    const login = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { username: 'alice', senha: 'Senha-forte-123' },
    });
    assert.equal(login.status, 200);
    assert.ok((await login.json()).token);

    const invalidLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { username: 'alice', senha: 'senha-errada' },
    });
    assert.equal(invalidLogin.status, 401);

    const created = await request('/api/v1/partidas', {
      method: 'POST',
      token: alice.token,
    });
    assert.equal(created.status, 201);
    const game = await created.json();

    const joined = await request(`/api/v1/partidas/${game.id}/entrar`, {
      method: 'POST',
      token: bob.token,
    });
    assert.equal(joined.status, 200);

    const forbidden = await request(`/api/v1/partidas/${game.id}`, {
      token: outsider.token,
    });
    assert.equal(forbidden.status, 403);

    const wrongTurn = await request(`/api/v1/partidas/${game.id}/jogadas`, {
      method: 'POST',
      token: bob.token,
      body: { posicao: 1 },
    });
    assert.equal(wrongTurn.status, 409);

    const firstMove = await request(`/api/v1/partidas/${game.id}/jogadas`, {
      method: 'POST',
      token: alice.token,
      body: { posicao: 0 },
    });
    assert.equal(firstMove.status, 201);

    const concurrentMoves = await Promise.all([
      request(`/api/v1/partidas/${game.id}/jogadas`, {
        method: 'POST',
        token: bob.token,
        body: { posicao: 1 },
      }),
      request(`/api/v1/partidas/${game.id}/jogadas`, {
        method: 'POST',
        token: bob.token,
        body: { posicao: 2 },
      }),
    ]);
    assert.deepEqual(concurrentMoves.map(response => response.status).sort(), [201, 409]);

    const storedGame = await prisma.partida.findUnique({ where: { id: game.id } });
    const storedMoves = await prisma.jogada.findMany({ where: { partidaId: game.id } });
    assert.equal(storedMoves.length, 2);
    assert.equal(storedGame.turno, 'X');
    assert.equal([...storedGame.tabuleiro].filter(cell => cell === 'O').length, 1);

    const invalidId = await request('/api/v1/partidas/not-an-id', { token: alice.token });
    assert.equal(invalidId.status, 400);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
    await prisma.jogada.deleteMany();
    await prisma.partida.deleteMany();
    await prisma.usuario.deleteMany();
    await prisma.$disconnect();
  }
});
