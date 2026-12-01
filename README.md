# Jogo da velha

Aplicação web em desenvolvimento para praticar criação de APIs, servidor Node.js e persistência de dados com Prisma.

## Tecnologias

- Node.js;
- Express;
- Prisma ORM;
- MySQL;
- HTML, CSS e JavaScript no diretório `public`.

## Funcionalidades atuais

- Servir arquivos estáticos do diretório `public`;
- verificar o funcionamento da API em `GET /api`;
- cadastrar usuários em `POST /api/v1/usuarios`.

> Apesar do nome do projeto, a versão atual ainda está estruturada principalmente como base de uma aplicação web. A implementação completa das regras do jogo pode ser adicionada nas próximas versões.

## Como executar

Pré-requisitos: Node.js 18 ou superior, npm e um banco MySQL.

1. Instale as dependências:

```bash
npm install
```

2. Crie um arquivo `.env` na raiz com a conexão do banco:

```env
DATABASE_URL="mysql://USUARIO:SENHA@localhost:3306/jogo_velha"
```

3. Gere o cliente Prisma e aplique as migrações:

```bash
npx prisma generate
npx prisma migrate dev --name init
```

4. Inicie o servidor:

```bash
npm start
```

A aplicação ficará disponível em `http://localhost:8080`.

## Endpoints

### Verificar API

```http
GET /api
```

### Cadastrar usuário

```http
POST /api/v1/usuarios
Content-Type: application/json
```

Exemplo de corpo:

```json
{
  "nome": "Nome do usuário",
  "email": "usuario@exemplo.com",
  "senha": "senha-de-exemplo",
  "username": "usuario",
  "avatar": "https://exemplo.com/avatar.png"
}
```

> Em um ambiente real, senhas nunca devem ser armazenadas em texto puro. O próximo passo recomendado é aplicar hash, validação de entrada e tratamento centralizado de erros.

## Próximos passos

- implementar as regras do jogo;
- separar rotas, controladores e serviços;
- validar dados recebidos pela API;
- proteger senhas com hash;
- adicionar testes e documentação da API;
- incluir um `.env.example` sem credenciais.
