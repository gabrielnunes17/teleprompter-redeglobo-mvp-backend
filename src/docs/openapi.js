const port = Number(process.env.PORT) || 3000;

const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Teleprompter API",
    version: "1.0.0",
    description:
      "API REST para gerenciamento de roteiros do Teleprompter. Os endpoints de roteiros exigem conexão com MongoDB Atlas.",
  },
  servers: [
    {
      url: `http://localhost:${port}`,
      description: "Servidor local",
    },
  ],
  tags: [
    { name: "Health", description: "Estado da API e conexão com o banco" },
    { name: "Scripts", description: "Gerenciamento de roteiros" },
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Verificar estado da API",
        operationId: "getHealth",
        responses: {
          200: {
            description: "API disponível",
            content: {
              "application/json": {
                example: { status: "ok", database: "connected" },
                schema: { $ref: "#/components/schemas/Health" },
              },
            },
          },
        },
      },
    },
    "/api/scripts": {
      get: {
        tags: ["Scripts"],
        summary: "Listar roteiros",
        operationId: "listScripts",
        responses: {
          200: {
            description: "Roteiros ordenados pela atualização mais recente",
            content: {
              "application/json": {
                example: [
                  {
                    _id: "671234567890abcdef123456",
                    title: "Abertura do jornal",
                    content: "Boa noite. Começa agora...",
                    createdAt: "2026-10-16T12:00:00.000Z",
                    updatedAt: "2026-10-16T12:00:00.000Z",
                  },
                ],
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Script" },
                },
              },
            },
          },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      post: {
        tags: ["Scripts"],
        summary: "Criar roteiro",
        operationId: "createScript",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateScriptRequest" },
              example: {
                title: "Abertura do jornal",
                content: "Boa noite. Começa agora o nosso jornal...",
              },
            },
          },
        },
        responses: {
          201: {
            description: "Roteiro criado",
            content: {
              "application/json": {
                example: {
                  _id: "671234567890abcdef123456",
                  title: "Abertura do jornal",
                  content: "Boa noite. Começa agora o nosso jornal...",
                  createdAt: "2026-10-16T12:00:00.000Z",
                  updatedAt: "2026-10-16T12:00:00.000Z",
                },
                schema: { $ref: "#/components/schemas/Script" },
              },
            },
          },
          400: {
            description: "Dados inválidos ou título obrigatório ausente",
            content: {
              "application/json": {
                example: {
                  error:
                    "Script validation failed: title: Path `title` is required.",
                },
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
    },
    "/api/scripts/{id}": {
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "ObjectId do MongoDB retornado ao criar o roteiro",
          schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
          example: "671234567890abcdef123456",
        },
      ],
      get: {
        tags: ["Scripts"],
        summary: "Consultar roteiro por ID",
        operationId: "getScript",
        responses: {
          200: {
            description: "Roteiro encontrado",
            content: {
              "application/json": {
                example: {
                  _id: "671234567890abcdef123456",
                  title: "Abertura do jornal",
                  content: "Boa noite. Começa agora...",
                  createdAt: "2026-10-16T12:00:00.000Z",
                  updatedAt: "2026-10-16T12:00:00.000Z",
                },
                schema: { $ref: "#/components/schemas/Script" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidId" },
          404: { $ref: "#/components/responses/NotFound" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      patch: {
        tags: ["Scripts"],
        summary: "Atualizar título e/ou conteúdo",
        operationId: "updateScript",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateScriptRequest" },
              example: { content: "Texto revisado para a abertura..." },
            },
          },
        },
        responses: {
          200: {
            description: "Roteiro atualizado",
            content: {
              "application/json": {
                example: {
                  _id: "671234567890abcdef123456",
                  title: "Abertura do jornal",
                  content: "Texto revisado para a abertura...",
                  createdAt: "2026-10-16T12:00:00.000Z",
                  updatedAt: "2026-10-16T12:15:00.000Z",
                },
                schema: { $ref: "#/components/schemas/Script" },
              },
            },
          },
          400: {
            description: "ID ou dados inválidos",
            content: {
              "application/json": {
                example: { error: "Invalid script id" },
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          404: { $ref: "#/components/responses/NotFound" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      delete: {
        tags: ["Scripts"],
        summary: "Remover roteiro",
        operationId: "deleteScript",
        responses: {
          204: { description: "Roteiro removido; resposta sem conteúdo" },
          400: { $ref: "#/components/responses/InvalidId" },
          404: { $ref: "#/components/responses/NotFound" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
    },
  },
  components: {
    schemas: {
      Health: {
        type: "object",
        properties: {
          status: { type: "string", example: "ok" },
          database: {
            type: "string",
            enum: ["connected", "disconnected"],
            example: "connected",
          },
        },
        required: ["status", "database"],
      },
      Script: {
        type: "object",
        properties: {
          _id: { type: "string", example: "671234567890abcdef123456" },
          title: {
            type: "string",
            maxLength: 160,
            example: "Abertura do jornal",
          },
          content: { type: "string", example: "Boa noite. Começa agora..." },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: ["_id", "title", "content", "createdAt", "updatedAt"],
      },
      CreateScriptRequest: {
        type: "object",
        properties: {
          title: {
            type: "string",
            maxLength: 160,
            example: "Abertura do jornal",
          },
          content: { type: "string", example: "Boa noite. Começa agora..." },
        },
        required: ["title"],
      },
      UpdateScriptRequest: {
        type: "object",
        minProperties: 1,
        properties: {
          title: {
            type: "string",
            maxLength: 160,
            example: "Abertura revisada",
          },
          content: { type: "string", example: "Texto revisado..." },
        },
      },
      Error: {
        type: "object",
        properties: { error: { type: "string", example: "Script not found" } },
        required: ["error"],
      },
    },
    responses: {
      InvalidId: {
        description: "ID inválido",
        content: {
          "application/json": {
            example: { error: "Invalid script id" },
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
      NotFound: {
        description: "Roteiro não encontrado",
        content: {
          "application/json": {
            example: { error: "Script not found" },
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
      DatabaseUnavailable: {
        description: "MongoDB Atlas não está conectado",
        content: {
          "application/json": {
            example: { error: "Database is not connected" },
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
    },
  },
};

export default openApiSpec;
