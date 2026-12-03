const crypto = require('node:crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { PrismaClient } = require('@prisma/client');
const { novoTabuleiro, aplicarJogada, verificarResultado } = require('./game');

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 8080);
const JWT_SECRET = process.env.JWT_SECRET || 'development-only-change-me';
const TOKEN_TTL = process.env.JWT_TTL || '8h';

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(express.static('public'));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false, message: { erro: 'Muitas requisições. Tente novamente mais tarde.' } }));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { erro: 'Muitas tentativas de autenticação. Tente novamente mais tarde.' } });

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(password, stored) {
  const [, salt, expected] = String(stored).split('$');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}
function publicUser(user) { return { id: user.id, nome: user.nome, email: user.email, username: user.username, avatar: user.avatar }; }
function issueToken(user) { return jwt.sign({ sub: String(user.id), username: user.username }, JWT_SECRET, { expiresIn: TOKEN_TTL }); }
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ erro: 'Autenticação necessária.' });
  try { req.user = jwt.verify(header.slice(7), JWT_SECRET); return next(); }
  catch { return res.status(401).json({ erro: 'Token inválido ou expirado.' }); }
}
function currentSymbol(game, userId) { return game.jogadorXId === userId ? 'X' : game.jogadorOId === userId ? 'O' : null; }
function publicGame(game) {
  return { id: game.id, status: game.status, tabuleiro: game.tabuleiro, turno: game.turno, vencedorId: game.vencedorId, jogadorXId: game.jogadorXId, jogadorOId: game.jogadorOId, criadaEm: game.criadaEm, atualizadaEm: game.atualizadaEm };
}

app.get('/api', (req, res) => res.json({ message: 'API funcionando corretamente!' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'jogo-da-velha' }));

app.post(['/api/v1/auth/register', '/api/v1/usuarios'], authLimiter, async (req, res, next) => {
  try {
    const { nome, email, senha, username, avatar = '' } = req.body || {};
    const n = typeof nome === 'string' ? nome.trim() : '';
    const e = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const u = typeof username === 'string' ? username.trim() : '';
    if (n.length < 2 || n.length > 80) return res.status(400).json({ erro: 'O nome deve ter entre 2 e 80 caracteres.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    if (typeof senha !== 'string' || senha.length < 8 || senha.length > 128) return res.status(400).json({ erro: 'A senha deve ter entre 8 e 128 caracteres.' });
    if (u.length < 3 || u.length > 30) return res.status(400).json({ erro: 'O nome de usuário deve ter entre 3 e 30 caracteres.' });
    const user = await prisma.usuario.create({ data: { nome: n, email: e, senha: hashPassword(senha), username: u, avatar: typeof avatar === 'string' ? avatar.slice(0, 500) : '' } });
    return res.status(201).json({ usuario: publicUser(user), token: issueToken(user), tokenType: 'Bearer' });
  } catch (error) {
    if (error?.code === 'P2002') return res.status(409).json({ erro: 'E-mail ou usuário já cadastrado.' });
    return next(error);
  }
});
app.post('/api/v1/auth/login', authLimiter, async (req, res, next) => {
  try {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const senha = req.body?.senha;
    const user = await prisma.usuario.findFirst({ where: { OR: [{ username }, { email: username.toLowerCase() }] } });
    if (!user || typeof senha !== 'string' || !verifyPassword(senha, user.senha)) return res.status(401).json({ erro: 'Usuário ou senha inválidos.' });
    return res.json({ usuario: publicUser(user), token: issueToken(user), tokenType: 'Bearer' });
  } catch (error) { return next(error); }
});

app.post('/api/v1/partidas', auth, async (req, res, next) => {
  try {
    const game = await prisma.partida.create({ data: { jogadorXId: Number(req.user.sub), tabuleiro: novoTabuleiro() } });
    return res.status(201).json(publicGame(game));
  } catch (error) { return next(error); }
});
app.get('/api/v1/partidas/abertas', auth, async (req, res, next) => {
  try { const games = await prisma.partida.findMany({ where: { status: 'AGUARDANDO_OPONENTE' }, orderBy: { criadaEm: 'asc' } }); return res.json(games.map(publicGame)); }
  catch (error) { return next(error); }
});
app.post('/api/v1/partidas/:id/entrar', auth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const game = await prisma.partida.findUnique({ where: { id } });
    if (!game) return res.status(404).json({ erro: 'Partida não encontrada.' });
    if (game.jogadorXId === Number(req.user.sub)) return res.status(400).json({ erro: 'Você já é o criador desta partida.' });
    if (game.jogadorOId || game.status !== 'AGUARDANDO_OPONENTE') return res.status(409).json({ erro: 'Partida indisponível.' });
    const updated = await prisma.partida.update({ where: { id }, data: { jogadorOId: Number(req.user.sub), status: 'EM_ANDAMENTO' } });
    return res.json(publicGame(updated));
  } catch (error) { return next(error); }
});
app.get('/api/v1/partidas/:id', auth, async (req, res, next) => {
  try {
    const game = await prisma.partida.findUnique({ where: { id: Number(req.params.id) }, include: { jogadas: { orderBy: { criadaEm: 'asc' } } } });
    if (!game) return res.status(404).json({ erro: 'Partida não encontrada.' });
    if (!currentSymbol(game, Number(req.user.sub))) return res.status(403).json({ erro: 'Você não participa desta partida.' });
    return res.json({ ...publicGame(game), jogadas: game.jogadas });
  } catch (error) { return next(error); }
});
app.post('/api/v1/partidas/:id/jogadas', auth, async (req, res, next) => {
  try {
    const id = Number(req.params.id); const userId = Number(req.user.sub); const posicao = Number(req.body?.posicao);
    const game = await prisma.partida.findUnique({ where: { id } });
    if (!game) return res.status(404).json({ erro: 'Partida não encontrada.' });
    const symbol = currentSymbol(game, userId);
    if (!symbol) return res.status(403).json({ erro: 'Você não participa desta partida.' });
    if (game.status !== 'EM_ANDAMENTO') return res.status(409).json({ erro: 'A partida não está em andamento.' });
    if (game.turno !== symbol) return res.status(409).json({ erro: 'Ainda não é sua vez.' });
    const board = aplicarJogada(game.tabuleiro, posicao, symbol); const result = verificarResultado(board);
    const status = result.status === 'EM_ANDAMENTO' ? 'EM_ANDAMENTO' : result.status;
    const winnerId = result.vencedor ? userId : null;
    const nextTurn = result.status === 'EM_ANDAMENTO' ? (symbol === 'X' ? 'O' : 'X') : game.turno;
    const updated = await prisma.$transaction(async tx => {
      await tx.jogada.create({ data: { partidaId: id, jogadorId: userId, simbolo: symbol, posicao } });
      return tx.partida.update({ where: { id }, data: { tabuleiro: board, status, turno: nextTurn, vencedorId: winnerId } });
    });
    return res.status(201).json(publicGame(updated));
  } catch (error) {
    if (error?.message?.includes('posição')) return res.status(409).json({ erro: error.message });
    if (error?.code === 'P2002') return res.status(409).json({ erro: 'A posição já foi jogada.' });
    return next(error);
  }
});

app.use('/api', (req, res) => res.status(404).json({ erro: 'Endpoint não encontrado.' }));
app.use((error, req, res, next) => { if (error instanceof SyntaxError && error.status === 400) return res.status(400).json({ erro: 'JSON inválido.' }); console.error('Erro interno:', error); return res.status(500).json({ erro: 'Erro interno do servidor.' }); });
const server = app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
function shutdown(signal) { console.log(`Recebido ${signal}; encerrando servidor.`); server.close(async () => { await prisma.$disconnect(); process.exit(0); }); }
process.once('SIGINT', () => shutdown('SIGINT')); process.once('SIGTERM', () => shutdown('SIGTERM'));
