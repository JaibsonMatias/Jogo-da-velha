const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function novoTabuleiro() { return '.........'; }
function validarTabuleiro(tabuleiro) { return typeof tabuleiro === 'string' && /^[XO.]{9}$/.test(tabuleiro); }
function verificarResultado(tabuleiro) {
  if (!validarTabuleiro(tabuleiro)) throw new Error('Tabuleiro inválido.');
  for (const [a, b, c] of WINNING_LINES) {
    if (tabuleiro[a] !== '.' && tabuleiro[a] === tabuleiro[b] && tabuleiro[a] === tabuleiro[c]) {
      return { status: 'FINALIZADA', vencedor: tabuleiro[a] };
    }
  }
  return tabuleiro.includes('.') ? { status: 'EM_ANDAMENTO', vencedor: null } : { status: 'EMPATE', vencedor: null };
}
function aplicarJogada(tabuleiro, posicao, simbolo) {
  if (!validarTabuleiro(tabuleiro)) throw new Error('Tabuleiro inválido.');
  if (!['X', 'O'].includes(simbolo)) throw new Error('Símbolo inválido.');
  if (!Number.isInteger(posicao) || posicao < 0 || posicao > 8) throw new Error('Posição inválida.');
  if (tabuleiro[posicao] !== '.') throw new Error('A posição já está ocupada.');
  return tabuleiro.slice(0, posicao) + simbolo + tabuleiro.slice(posicao + 1);
}
module.exports = { novoTabuleiro, validarTabuleiro, verificarResultado, aplicarJogada };
