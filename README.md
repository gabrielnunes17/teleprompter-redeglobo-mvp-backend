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

Para iniciar sem o modo de desenvolvimento, execute `npm start`. Sem `MONGODB_URI` ou sem conexão ao Atlas, o servidor ainda inicia, mas as rotas de dados respondem `503`.

## Documentação da API

Com o servidor rodando, abra `http://localhost:3000/api-docs` para explorar e testar as rotas pelo Swagger UI. Cada operação inclui exemplos de request e response. A especificação OpenAPI em JSON está disponível em `http://localhost:3000/api-docs.json`.

## Modelo de dados e migração

O catálogo de produtos tem código único e nome. O seed inicial inclui `NE1` e `GE`, com o código também usado como nome provisório. Para cadastrar esses produtos:

```bash
npm run seed:products
```

Antes de publicar a nova versão da API, migre os documentos existentes na collection `scripts`:

```bash
npm run migrate:roteiros
```

A migração preserva os IDs, move `title` para `retranca` e `content` para `lauda`, remove os campos legados e define `produto` e os campos de `edicao` como `null`, além de `status: "Rascunho"`. A operação é idempotente. Faça e verifique um backup do banco antes de executá-la em produção. Os scripts exigem uma conexão válida em `MONGODB_URI`.

## Endpoints

- `GET /api/health` - estado do servidor e da conexão com o MongoDB
- `GET /api/produtos` - lista produtos
- `POST /api/produtos` - cadastra produto (`{ "code": "NE1", "name": "NE1" }`)
- `GET /api/produtos/:id` - consulta produto
- `PATCH /api/produtos/:id` - atualiza código e/ou nome
- `DELETE /api/produtos/:id` - remove produto sem roteiros vinculados (409 se estiver vinculado)
- `GET /api/roteiros` - lista roteiros; aceita filtros combináveis `status`, `produtoId` (ID do catálogo), `produto` (código, ex. `NE1`) e `retranca` (busca parcial, sem diferenciar maiúsculas/minúsculas). Exemplos: `/api/roteiros?produto=NE1` e `/api/roteiros?produto=NE1&retranca=abertura`
- `POST /api/roteiros` - cria roteiro (`{ "produtoId": "...", "edicao": { "data": "2026-10-28T00:00:00.000Z", "turno": "Noite" }, "retranca": "Abertura", "lauda": "...", "status": "Rascunho" }`)
- `GET /api/roteiros/:id` - consulta roteiro
- `PATCH /api/roteiros/:id` - atualiza campos do roteiro; `edicao: null` limpa data e turno
- `DELETE /api/roteiros/:id` - remove roteiro

O turno é texto livre não vazio; data, turno e produto podem ficar nulos enquanto a informação estiver pendente. Os status aceitos são `Rascunho`, `Aprovado`, `Em Teste` e `Finalizado`, sem transições sequenciais obrigatórias.

## Socket.IO

### Sincronização de conteúdo

Clientes podem entrar na sala de um roteiro com `script:join`, enviando `{ "scriptId": "<id>" }`. Para sincronizar alterações, emitem `script:content:change` com `{ "scriptId": "<id>", "content": "..." }`. Os demais clientes da sala recebem `script:content:updated` com o conteúdo e o horário da alteração. Esses eventos Socket.IO ainda usam os nomes de campo `scriptId` e `content`; clientes devem migrar para a API REST `/api/roteiros` sem alterar esse protocolo de tempo real nesta etapa.

### Telas duplas e comandos de reprodução

Cada par de telas compartilha um `sessionId` e o mesmo `scriptId`. A sessão separa os comandos de reprodução de outras telas abertas, mesmo quando usam o mesmo roteiro. O primeiro cliente entra como `emitter`; os outros entram como `receiver`. Apenas um emissor pode estar conectado à sessão por vez.

O cliente entra na sessão pelo evento `teleprompter:join`:

```js
socket.emit(
  "teleprompter:join",
  { scriptId: "<script-id>", sessionId: "estudio-1", role: "emitter" },
  (result) => {
    if (result.ok) console.log("Estado atual:", result.state);
  },
);
```

Use `role: "receiver"` na tela receptora. O servidor envia `teleprompter:state` após a entrada e devolve o mesmo estado no callback. Um receptor que entra ou reconecta recebe o estado mais recente da sessão (`playing` e `speed`).

O emissor envia Play, Pause ou ajuste de velocidade usando `teleprompter:command`. Cada comando precisa de `scriptId`, `sessionId` e um `commandId` único:

```js
socket.emit(
  "teleprompter:command",
  {
    scriptId: "<script-id>",
    sessionId: "estudio-1",
    commandId: crypto.randomUUID(),
    command: "set-speed",
    speed: 1.25,
  },
  (result) => console.log("Comando aplicado:", result),
);
```

Valores aceitos para `command`: `play`, `pause` e `set-speed`. Para ajustar a velocidade, envie `speed` como multiplicador entre `0.5` e `3` (por exemplo, `1.25`). Play e Pause não precisam do campo `speed`.

Receptores da mesma sessão recebem `teleprompter:command:received` com o comando, `commandId`, horário e estado atualizado. O callback do emissor confirma o processamento com `{ "ok": true, "commandId": "...", "state": { ... } }`. Comandos sem sessão, enviados por receptores ou com dados inválidos retornam `{ "ok": false, "error": "..." }`.

O estado das sessões fica em memória no processo Node.js: uma reconexão recebe o estado enquanto o processo continuar ativo. Reiniciar o servidor apaga esses estados. Para várias instâncias do backend ou persistência após reinício, será necessário adicionar um adapter compartilhado do Socket.IO e armazenamento persistente.
