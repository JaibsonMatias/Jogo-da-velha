# Jogo da Velha Full Stack
[![Quality](https://github.com/JaibsonMatias/Jogo-da-velha/actions/workflows/quality.yml/badge.svg)](https://github.com/JaibsonMatias/Jogo-da-velha/actions/workflows/quality.yml)

> Aplicação web com partidas locais e API autenticada para partidas online persistidas com Node.js, Express e Prisma.

[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)

O projeto possui uma interface completa para partidas locais e uma API para usuários, autenticação JWT, criação/entrada em partidas online e persistência de jogadas no MySQL.

## Funcionalidades atuais

- servidor Express na porta `8080`;
- entrega de arquivos estáticos a partir de `public/`;
- endpoint de verificação da API;
- cadastro de usuários usando Prisma e MySQL;
- modelo de usuário com nome, e-mail, senha, nome de usuário e avatar.
- jogo para dois jogadores no mesmo dispositivo;
- validação de vitória, empate, troca de turno e placar;
- endpoint de saúde em `GET /api/health`.
- testes automatizados das regras do tabuleiro;
- rate limiting para a API e para autenticação;
- partidas e jogadas persistidas com Prisma.

## Tecnologias

- **Node.js 22.12+** e npm;
- **Express** para o servidor HTTP;
- **Prisma ORM** para acesso ao banco de dados;
- **MySQL** como banco de dados;
- HTML, CSS e JavaScript para os arquivos públicos.

## Estrutura do projeto

```text
.
├── prisma/
│   ├── migrations/       # Histórico de alterações do banco
│   └── schema.prisma     # Modelo e conexão do Prisma
├── public/
│   ├── index.html        # Página principal
│   └── cadastro.html     # Página de cadastro
├── package.json          # Dependências e scripts
├── package-lock.json     # Versões instaladas
└── server.js             # Servidor Express e endpoints da API
```

## Pré-requisitos

Antes de começar, instale:

- Node.js 22.12 ou superior;
- npm;
- MySQL local ou remoto;
- Git, caso queira clonar o repositório.

## Instalação

1. Clone o projeto e entre na pasta:

```bash
git clone https://github.com/JaibsonMatias/Jogo-da-velha.git
cd Jogo-da-velha
```

2. Instale as dependências:

```bash
npm install
```

3. Crie um banco de dados MySQL, por exemplo:

```sql
CREATE DATABASE jogo_velha;
```

4. Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="mysql://USUARIO:SENHA@localhost:3306/jogo_velha"
```

Substitua `USUARIO` e `SENHA` pelas credenciais do seu ambiente. Nunca publique o arquivo `.env` nem credenciais reais. O `.env.example` contém apenas nomes e valores fictícios para referência; copie-o para `.env` e preencha localmente sem versionar o arquivo real.

5. Gere o cliente Prisma e aplique o schema no banco:

```bash
npx prisma generate
npx prisma migrate dev --name init
```

6. Inicie o servidor:

```bash
npm start
```

A aplicação ficará disponível em:

- Interface: [http://localhost:8080](http://localhost:8080)
- API: [http://localhost:8080/api](http://localhost:8080/api)

## API

### Verificar funcionamento

```http
GET /api
```

Resposta esperada:

```json
{
  "message": "API funcionando corretamente!"
}
```

Com `curl`:

```bash
curl http://localhost:8080/api
```

### Cadastrar usuário

```http
POST /api/v1/usuarios
Content-Type: application/json
```

Exemplo com `curl`:

```bash
curl -X POST http://localhost:8080/api/v1/usuarios \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Nome do usuário",
    "email": "usuario@exemplo.com",
    "senha": "senha-de-exemplo",
    "username": "usuario",
    "avatar": "https://exemplo.com/avatar.png"
  }'
```

A API retorna o usuário criado com status HTTP `201`.

### Autenticar e jogar online

As rotas de autenticação retornam um JWT, que deve ser enviado como `Authorization: Bearer <token>`:

- `POST /api/v1/auth/register` ou `POST /api/v1/usuarios` — cadastra usuário;
- `POST /api/v1/auth/login` — autentica e retorna o token;
- `POST /api/v1/partidas` — cria uma partida;
- `GET /api/v1/partidas/abertas` — lista partidas aguardando oponente;
- `POST /api/v1/partidas/:id/entrar` — entra como segundo jogador;
- `GET /api/v1/partidas/:id` — consulta estado e jogadas;
- `POST /api/v1/partidas/:id/jogadas` — aplica uma jogada com `{"posicao": 0}` até `{"posicao": 8}`.

## Segurança

A API valida os campos de cadastro, normaliza o e-mail, aplica hash `scrypt` na senha, não retorna a senha na resposta, usa JWT para autenticação, limita requisições e trata e-mails duplicados, JSON inválido e conflitos de jogadas.

## Roadmap

- [x] Implementar as regras do jogo da velha para dois jogadores locais;
- [x] criar partidas e jogadas persistidas;
- [ ] separar rotas, controladores e serviços;
- [ ] validar dados com uma biblioteca dedicada;
- [x] proteger senhas com hash;
- [x] adicionar testes automatizados;
- [ ] adicionar documentação OpenAPI/Swagger;
- [ ] publicar uma demonstração online.

## Autor

[Jaibson Bezerra Matias](https://github.com/JaibsonMatias)

- GitHub: [@JaibsonMatias](https://github.com/JaibsonMatias)
- LinkedIn: [linkedin.com/in/jaibson-matias](https://www.linkedin.com/in/jaibson-matias/)

## Outros projetos online

- [Cardigital profissional](https://cardigitaljaibson.netlify.app/)
- [Código do Cardigital](https://github.com/JaibsonMatias/cardigital)

## Contribuição

Consulte [`CONTRIBUTING.md`](CONTRIBUTING.md) para o padrão de commits e orientações de contribuição.

## Migração de banco existente

A migração adiciona uma restrição de unicidade ao campo `usuario.username`. Antes de aplicar em uma base que já contém usuários, verifique se há nomes repetidos (considerando a collation do MySQL):

```sql
SELECT username, COUNT(*) AS quantidade
FROM usuario
GROUP BY username
HAVING COUNT(*) > 1;
```

Se a consulta retornar linhas, resolva os nomes duplicados de forma revisada antes de executar `npx prisma migrate deploy`. Não apague usuários para contornar a restrição; cada conta deve manter seu e-mail e identidade próprios. A migração cria tabelas de partidas e jogadas e não remove os registros existentes.

## Configuração e segurança

Copie `.env.example` para `.env` e configure `DATABASE_URL`. Em produção, defina `JWT_SECRET` com pelo menos 32 bytes aleatórios; a aplicação recusa iniciar em produção sem esse segredo. Nunca versione o arquivo `.env`.

## Testes

A suíte inclui testes da lógica do tabuleiro, hashing de senhas, tokens JWT e testes de integração da API com MySQL. Os testes de integração são executados quando `DATABASE_URL` está definida. O workflow de qualidade inicia um MySQL efêmero, aplica o schema com Prisma e executa a suíte completa.
