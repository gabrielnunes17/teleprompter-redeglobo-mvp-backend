# Teleprompter Rede Globo - Backend

Backend do MVP de Teleprompter com API REST em Node.js, Express e Mongoose, além de Socket.IO para sincronização em tempo real entre dispositivos.

## Requisitos

- Node.js 20 ou superior
- Uma URI do MongoDB Atlas para persistir roteiros

## Configuração

```bash
npm install
```

Copie `.env.example` para `.env` e configure `MONGODB_URI` com a URI `mongodb+srv://` fornecida pelo Atlas. Defina também `MONGODB_DB` (o padrão é `teleprompter`). O nome do banco é passado explicitamente ao Mongoose, mesmo que a URI do Atlas não tenha um banco no caminho.

No Atlas, crie um Database User e adicione o IP da máquina em **Network Access**. Se a senha tiver caracteres especiais, faça percent-encoding antes de incluí-la na URI. Não compartilhe nem versione o arquivo `.env`.

Sem `MONGODB_URI`, o servidor inicia normalmente, mas as rotas de roteiros respondem `503` até uma conexão com o banco ser estabelecida.

```bash
npm run dev
```

O servidor usa `http://localhost:3000` por padrão. Para iniciar em modo de produção, execute `npm start`.

## Endpoints

- `GET /api/health` - estado do servidor e da conexão com o MongoDB
- `GET /api/scripts` - lista roteiros
- `POST /api/scripts` - cria roteiro (`{ "title": "Abertura", "content": "..." }`)
- `GET /api/scripts/:id` - consulta um roteiro
- `PATCH /api/scripts/:id` - atualiza título e/ou conteúdo
- `DELETE /api/scripts/:id` - remove um roteiro

## Socket.IO

Clientes podem entrar na sala de um roteiro com `script:join`, enviando `{ "scriptId": "<id>" }`. Para sincronizar alterações, emitem `script:content:change` com `{ "scriptId": "<id>", "content": "..." }`. Os demais clientes da sala recebem `script:content:updated` com o conteúdo e o horário da alteração.
