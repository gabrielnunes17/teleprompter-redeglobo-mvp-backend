# Teleprompter Rede Globo - Backend

Backend do MVP de Teleprompter com API REST em Node.js, Express e Mongoose, além de Socket.IO para sincronização em tempo real entre dispositivos.

## Requisitos

- Node.js 20 ou superior
- Uma URI do MongoDB Atlas para persistir roteiros

## Rodar localmente

1. Instale o Node.js 20 ou superior.
2. Na raiz do projeto, instale as dependências:

```bash
npm install
```

3. Crie o arquivo `.env` a partir do exemplo. No PowerShell:

```powershell
Copy-Item .env.example .env
```

4. Edite `.env` e substitua os valores de exemplo. Configure `MONGODB_URI` com a URI `mongodb+srv://` fornecida pelo Atlas e mantenha `MONGODB_DB=teleprompter` (ou escolha outro nome). O nome do banco é passado explicitamente ao Mongoose, mesmo que a URI não tenha um banco no caminho.

No Atlas, crie um Database User e adicione o IP da máquina em **Network Access**. Se a senha tiver caracteres especiais, faça percent-encoding antes de incluí-la na URI. Não compartilhe nem versione o arquivo `.env`.

5. Inicie o servidor em modo de desenvolvimento, com reinicialização automática ao alterar arquivos:

```bash
npm run dev
```

O servidor usa `http://localhost:3000` por padrão (ou a porta definida em `PORT`). Para confirmar que iniciou e que o Atlas conectou, acesse `http://localhost:3000/api/health`; a resposta deve indicar `"status":"ok"` e `"database":"connected"`.

Para iniciar sem o modo de desenvolvimento, execute `npm start`. Sem `MONGODB_URI` ou sem conexão ao Atlas, o servidor ainda inicia, mas as rotas de roteiros respondem `503`.

## Documentação da API

Com o servidor rodando, abra `http://localhost:3000/api-docs` para explorar e testar as rotas pelo Swagger UI. Cada operação inclui exemplos de request e response. A especificação OpenAPI em JSON está disponível em `http://localhost:3000/api-docs.json`.

## Endpoints

- `GET /api/health` - estado do servidor e da conexão com o MongoDB
- `GET /api/scripts` - lista roteiros
- `POST /api/scripts` - cria roteiro (`{ "title": "Abertura", "content": "..." }`)
- `GET /api/scripts/:id` - consulta um roteiro
- `PATCH /api/scripts/:id` - atualiza título e/ou conteúdo
- `DELETE /api/scripts/:id` - remove um roteiro

## Socket.IO

Clientes podem entrar na sala de um roteiro com `script:join`, enviando `{ "scriptId": "<id>" }`. Para sincronizar alterações, emitem `script:content:change` com `{ "scriptId": "<id>", "content": "..." }`. Os demais clientes da sala recebem `script:content:updated` com o conteúdo e o horário da alteração.
