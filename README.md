# Jogo da Velha Full Stack
[![Quality](https://github.com/JaibsonMatias/Jogo-da-velha/actions/workflows/quality.yml/badge.svg)](https://github.com/JaibsonMatias/Jogo-da-velha/actions/workflows/quality.yml)

> Projeto em desenvolvimento para praticar construção de APIs com Node.js, Express e Prisma.

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)

Este repositório é a base de uma aplicação web. Apesar do nome, a versão atual ainda não implementa todas as regras do jogo da velha. O foco atual está no servidor, na API de usuários e na integração com banco de dados.

## Funcionalidades atuais

- servidor Express na porta `8080`;
- entrega de arquivos estáticos a partir de `public/`;
- endpoint de verificação da API;
- cadastro de usuários usando Prisma e MySQL;
- modelo de usuário com nome, e-mail, senha, nome de usuário e avatar.

## Tecnologias

- **Node.js 18+** e npm;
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

- Node.js 18 ou superior;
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

Substitua `USUARIO` e `SENHA` pelas credenciais do seu ambiente. Nunca publique o arquivo `.env` nem credenciais reais.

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

## Segurança

A implementação atual é educacional e ainda precisa de alguns cuidados antes de ser usada em produção. Entre os próximos ajustes estão:

- aplicar hash na senha antes de armazená-la;
- não retornar a senha na resposta da API;
- validar e sanitizar os dados recebidos;
- tratar erros de banco e requisições inválidas;
- configurar variáveis de ambiente por ambiente;
- adicionar autenticação e autorização.

## Roadmap

- [ ] Implementar as regras do jogo da velha;
- [ ] criar partidas e jogadas persistidas;
- [ ] separar rotas, controladores e serviços;
- [ ] validar dados com uma biblioteca dedicada;
- [ ] proteger senhas com hash;
- [ ] adicionar testes automatizados;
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
