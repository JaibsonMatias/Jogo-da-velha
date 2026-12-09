const assert = require('node:assert/strict');
const test = require('node:test');
const { novoTabuleiro, aplicarJogada, verificarResultado } = require('../game');

test('inicia com tabuleiro vazio e partida em andamento', () => {
  assert.equal(novoTabuleiro(), '.........');
  assert.deepEqual(verificarResultado('.........'), { status: 'EM_ANDAMENTO', vencedor: null });
});

test('detecta vitória horizontal', () => {
  assert.deepEqual(verificarResultado('XXXOO....'), { status: 'FINALIZADA', vencedor: 'X' });
});

test('detecta vitória diagonal', () => {
  assert.deepEqual(verificarResultado('X...X...X'), { status: 'FINALIZADA', vencedor: 'X' });
});

test('detecta empate', () => {
  assert.deepEqual(verificarResultado('XXOOOXXOX'), { status: 'EMPATE', vencedor: null });
});

test('aplica jogada e recusa posição ocupada', () => {
  assert.equal(aplicarJogada('.........', 4, 'X'), '....X....');
  assert.throws(() => aplicarJogada('....X....', 4, 'O'), /ocupada/);
});

test('recusa posição e símbolo inválidos', () => {
  assert.throws(() => aplicarJogada('.........', 9, 'X'), /Posição/);
  assert.throws(() => aplicarJogada('.........', 0, 'Z'), /Símbolo/);
});
