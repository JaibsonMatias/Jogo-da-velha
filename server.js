const express = require('express');
const rateLimit = require('express-rate-limit');
const { PrismaClient } = require('@prisma/client');
const { novoTabuleiro, aplicarJogada, verificarResultado } = require('./game');
const {
  createJwtSecret,
  hashPassword,
  verifyPassword,
  issueAccessToken,
  verifyAccessToken,
} = require('./auth');

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 8080);
const JWT_SECRET = createJwtSecret(process.env);
const TOKEN_TTL = process.env.JWT_TTL || '8h';

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(express.static('public'));
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erro: 'Muitas requisições. Tente novamente mais tarde.' },
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas de autenticação. Tente novamente mais tarde.' },
});

function publicUser(user) {
  return {
    id: user.id,
    nome: user.nome,
    email: user.email,
    username: user.username,
    avatar: user.avatar,
  };
}

function issueToken(user) {
  return issueAccessToken(user, JWT_SECRET, TOKEN_TTL);
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Autenticação necessária.' });
  }

  try {
    req.user = verifyAccessToken(header.slice(7), JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

function currentSymbol(game, userId) {
  if (game.jogadorXId === userId) return 'X';
  if (game.jogadorOId === userId) return 'O';
  return null;
}

function publicGame(game) {
  return {
    id: game.id,
    status: game.status,
    tabuleiro: game.tabuleiro,
    turno: game.turno,
    vencedorId: game.vencedorId,
    jogadorXId: game.jogadorXId,
    jogadorOId: game.jogadorOId,
    criadaEm: game.criadaEm,
    atualizadaEm: game.atualizadaEm,
  };
}

function parsePositiveId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function isValidEmailAddress(value) {
  if (typeof value !== 'string' || value.length > 254) return false;
  const atIndex = value.indexOf('@');
  if (atIndex < 1 || atIndex !== value.lastIndexOf('@')) return false;

  const local = value.slice(0, atIndex);
  const domain = value.slice(atIndex + 1);
  if (local.length > 64 || domain.length > 253 || !domain.includes('.')) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (!/^[a-z0-9._%+-]+$/i.test(local)) return false;

  const labels = domain.split('.');
  if (labels.length < 2) return false;
  return labels.every(label => {
    if (!label || label.length > 63) return false;
    if (!/^[a-z0-9]/i.test(label) || !/[a-z0-9]$/i.test(label)) return false;
    for (const character of label) {
      if (!/[a-z0-9-]/i.test(character)) return false;
    }
    return true;
  });
}

function isValidUsername(value) {
  if (typeof value !== 'string' || value.length < 3 || value.length > 30) return false;
  for (const character of value) {
    if (!/[a-z0-9_.-]/i.test(character)) return false;
  }
  return true;
}

function isValidLoginInput(username, password) {
  return (isValidUsername(username) || isValidEmailAddress(username))
    && typeof password === 'string'
    && password.length >= 8
    && password.length <= 128;
}

app.get('/api', (_req, res) => res.json({ message: 'API funcionando corretamente!' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'jogo-da-velha' }));

app.post(['/api/v1/auth/register', '/api/v1/usuarios'], authLimiter, async (req, res, next) => {
  try {
    const { nome, email, senha, username, avatar = '' } = req.body || {};
    const normalizedName = typeof nome === 'string' ? nome.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedUsername = typeof username === 'string' ? username.trim() : '';

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return res.status(400).json({ erro: 'O nome deve ter entre 2 e 80 caracteres.' });
    }
    if (!isValidEmailAddress(normalizedEmail)) {
      return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }
    if (typeof senha !== 'string' || senha.length < 8 || senha.length > 128) {
      return res.status(400).json({ erro: 'A senha deve ter entre 8 e 128 caracteres.' });
    }
    if (!isValidUsername(normalizedUsername)) {
      return res.status(400).json({ erro: 'O nome de usuário deve ter entre 3 e 30 caracteres.' });
    }
    if (typeof avatar !== 'string' || avatar.length > 500) {
      return res.status(400).json({ erro: 'O avatar informado é inválido.' });
    }

    const user = await prisma.usuario.create({
      data: {
        nome: normalizedName,
        email: normalizedEmail,
        senha: hashPassword(senha),
        username: normalizedUsername,
        avatar,
      },
    });

    return res.status(201).json({
      usuario: publicUser(user),
      token: issueToken(user),
      tokenType: 'Bearer',
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      return res.status(409).json({ erro: 'E-mail ou usuário já cadastrado.' });
    }
    return next(error);
  }
});

app.post('/api/v1/auth/login', authLimiter, async (req, res, next) => {
  try {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const senha = req.body?.senha;
    // lgtm [js/user-controlled-bypass] User input is validated here; successful login still requires the stored scrypt hash to match below.
    if (!isValidLoginInput(username, senha)) {
      return res.status(401).json({ erro: 'Usuário ou senha inválidos.' });
    }

    const user = await prisma.usuario.findFirst({
      where: {
        OR: [
          { username },
          { email: username.toLowerCase() },
        ],
      },
    });

    if (!user || !verifyPassword(senha, user.senha)) {
      return res.status(401).json({ erro: 'Usuário ou senha inválidos.' });
    }

    return res.json({
      usuario: publicUser(user),
      token: issueToken(user),
      tokenType: 'Bearer',
    });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/v1/partidas', authenticate, async (req, res, next) => {
  try {
    const userId = Number(req.user.sub);
    if (!Number.isSafeInteger(userId) || userId < 1) {
      return res.status(401).json({ erro: 'Token inválido.' });
    }
    const game = await prisma.partida.create({
      data: {
        jogadorXId: userId,
        tabuleiro: novoTabuleiro(),
      },
    });
    return res.status(201).json(publicGame(game));
  } catch (error) {
    return next(error);
  }
});

app.get('/api/v1/partidas/abertas', authenticate, async (_req, res, next) => {
  try {
    const games = await prisma.partida.findMany({
      where: { status: 'AGUARDANDO_OPONENTE' },
      orderBy: { criadaEm: 'asc' },
    });
    return res.json(games.map(publicGame));
  } catch (error) {
    return next(error);
  }
});

app.post('/api/v1/partidas/:id/entrar', authenticate, async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    const userId = Number(req.user.sub);
    if (!id) return res.status(400).json({ erro: 'Identificador de partida inválido.' });

    const game = await prisma.partida.findUnique({ where: { id } });
    if (!game) return res.status(404).json({ erro: 'Partida não encontrada.' });
    if (game.jogadorXId === userId) {
      return res.status(400).json({ erro: 'Você já é o criador desta partida.' });
    }
    if (game.jogadorOId || game.status !== 'AGUARDANDO_OPONENTE') {
      return res.status(409).json({ erro: 'Partida indisponível.' });
    }

    const joined = await prisma.partida.updateMany({
      where: {
        id,
        jogadorOId: null,
        status: 'AGUARDANDO_OPONENTE',
        jogadorXId: { not: userId },
      },
      data: {
        jogadorOId: userId,
        status: 'EM_ANDAMENTO',
      },
    });

    if (joined.count !== 1) {
      return res.status(409).json({ erro: 'Outro jogador entrou nesta partida.' });
    }

    const updated = await prisma.partida.findUnique({ where: { id } });
    return res.json(publicGame(updated));
  } catch (error) {
    return next(error);
  }
});

app.get('/api/v1/partidas/:id', authenticate, async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    const userId = Number(req.user.sub);
    if (!id) return res.status(400).json({ erro: 'Identificador de partida inválido.' });

    const game = await prisma.partida.findUnique({
      where: { id },
      include: { jogadas: { orderBy: { criadaEm: 'asc' } } },
    });
    if (!game) return res.status(404).json({ erro: 'Partida não encontrada.' });
    if (!currentSymbol(game, userId)) {
      return res.status(403).json({ erro: 'Você não participa desta partida.' });
    }

    return res.json({ ...publicGame(game), jogadas: game.jogadas });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/v1/partidas/:id/jogadas', authenticate, async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    const userId = Number(req.user.sub);
    const posicao = Number(req.body?.posicao);
    if (!id) return res.status(400).json({ erro: 'Identificador de partida inválido.' });

    const game = await prisma.partida.findUnique({ where: { id } });
    if (!game) return res.status(404).json({ erro: 'Partida não encontrada.' });

    const symbol = currentSymbol(game, userId);
    if (!symbol) return res.status(403).json({ erro: 'Você não participa desta partida.' });
    if (game.status !== 'EM_ANDAMENTO') {
      return res.status(409).json({ erro: 'A partida não está em andamento.' });
    }
    if (game.turno !== symbol) {
      return res.status(409).json({ erro: 'Ainda não é sua vez.' });
    }

    const board = aplicarJogada(game.tabuleiro, posicao, symbol);
    const result = verificarResultado(board);
    const nextTurn = result.status === 'EM_ANDAMENTO'
      ? (symbol === 'X' ? 'O' : 'X')
      : game.turno;

    const updated = await prisma.$transaction(async tx => {
      const changed = await tx.partida.updateMany({
        where: {
          id,
          status: 'EM_ANDAMENTO',
          turno: symbol,
          tabuleiro: game.tabuleiro,
        },
        data: {
          tabuleiro: board,
          status: result.status,
          turno: nextTurn,
          vencedorId: result.vencedor ? userId : null,
        },
      });

      if (changed.count !== 1) {
        const conflict = new Error('A partida foi atualizada por outro jogador. Atualize o tabuleiro.');
        conflict.code = 'GAME_CONFLICT';
        throw conflict;
      }

      await tx.jogada.create({
        data: {
          partidaId: id,
          jogadorId: userId,
          simbolo: symbol,
          posicao,
        },
      });

      return tx.partida.findUnique({ where: { id } });
    });

    return res.status(201).json(publicGame(updated));
  } catch (error) {
    if (error?.code === 'GAME_CONFLICT' || error?.code === 'P2002') {
      return res.status(409).json({ erro: 'A partida mudou ou a posição já foi ocupada. Atualize o tabuleiro.' });
    }
    if (error?.message?.toLowerCase().includes('posição')) {
      return res.status(400).json({ erro: error.message });
    }
    return next(error);
  }
});

app.use('/api', (_req, res) => res.status(404).json({ erro: 'Endpoint não encontrado.' }));
app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({ erro: 'JSON inválido.' });
  }
  console.error('Erro interno:', error);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
});

function startServer() {
  const server = app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));

  function shutdown(signal) {
    console.log(`Recebido ${signal}; encerrando servidor.`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  }

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  prisma,
  startServer,
  isValidEmailAddress,
  isValidUsername,
  isValidLoginInput,
};
