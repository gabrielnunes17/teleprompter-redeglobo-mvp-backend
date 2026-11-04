const port = Number(process.env.PORT) || 3000;

const objectId = {
  type: "string",
  pattern: "^[a-fA-F0-9]{24}$",
  example: "671234567890abcdef123456",
};

const productProperties = {
  _id: objectId,
  code: { type: "string", maxLength: 40, example: "NE1" },
  name: { type: "string", maxLength: 120, example: "NE1" },
};

const roteiroProperties = {
  _id: objectId,
  titulo: { type: "string", maxLength: 160, example: "Edição da noite" },
  blocos: {
    type: "array",
    items: { $ref: "#/components/schemas/Bloco" },
  },
  produto: {
    allOf: [{ $ref: "#/components/schemas/Product" }],
    nullable: true,
  },
  edicao: {
    type: "object",
    properties: {
      data: {
        type: "string",
        format: "date-time",
        nullable: true,
        example: "2026-10-28T12:00:00.000-03:00",
      },
      turno: { type: "string", nullable: true, example: "Noite" },
    },
    required: ["data", "turno"],
  },
  status: {
    type: "string",
    enum: ["Rascunho", "Aprovado", "Em Teste", "Finalizado"],
    default: "Rascunho",
  },
};

const blocoRequest = {
  type: "object",
  properties: {
    retranca: {
      type: "string",
      maxLength: 160,
      example: "Abertura do jornal",
    },
    lauda: { type: "string", example: "Boa noite. Começa agora..." },
  },
  required: ["retranca"],
};

const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Teleprompter API",
    version: "2.0.0",
    description:
      "API para gerenciamento de produtos e roteiros do Teleprompter. Os endpoints de dados exigem conexão com MongoDB.",
  },
  servers: [
    { url: `http://localhost:${port}`, description: "Servidor local" },
  ],
  tags: [
    { name: "Health", description: "Estado da API e conexão com o banco" },
    { name: "Produtos", description: "Catálogo de produtos" },
    { name: "Roteiros", description: "Gerenciamento de roteiros" },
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
                schema: { $ref: "#/components/schemas/Health" },
                example: { status: "ok", database: "connected" },
              },
            },
          },
        },
      },
    },
    "/api/produtos": {
      get: {
        tags: ["Produtos"],
        summary: "Listar produtos",
        operationId: "listProdutos",
        responses: {
          200: {
            description: "Produtos ordenados pelo código",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Product" },
                },
              },
            },
          },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      post: {
        tags: ["Produtos"],
        summary: "Cadastrar produto",
        operationId: "createProduto",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProductRequest" },
              example: { code: "NE1", name: "NE1" },
            },
          },
        },
        responses: {
          201: {
            description: "Produto cadastrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Product" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidData" },
          409: { $ref: "#/components/responses/Conflict" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
    },
    "/api/produtos/{id}": {
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: objectId,
        },
      ],
      get: {
        tags: ["Produtos"],
        summary: "Consultar produto",
        operationId: "getProduto",
        responses: {
          200: {
            description: "Produto encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Product" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidId" },
          404: { $ref: "#/components/responses/ProductNotFound" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      patch: {
        tags: ["Produtos"],
        summary: "Atualizar produto",
        operationId: "updateProduto",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProductUpdateRequest" },
            },
          },
        },
        responses: {
          200: {
            description: "Produto atualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Product" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidData" },
          404: { $ref: "#/components/responses/ProductNotFound" },
          409: { $ref: "#/components/responses/Conflict" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      delete: {
        tags: ["Produtos"],
        summary: "Excluir produto sem roteiros vinculados",
        operationId: "deleteProduto",
        responses: {
          204: { description: "Produto removido" },
          400: { $ref: "#/components/responses/InvalidId" },
          404: { $ref: "#/components/responses/ProductNotFound" },
          409: { $ref: "#/components/responses/Conflict" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
    },
    "/api/roteiros": {
      get: {
        tags: ["Roteiros"],
        summary: "Listar roteiros",
        operationId: "listRoteiros",
        parameters: [
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: ["Rascunho", "Aprovado", "Em Teste", "Finalizado"],
            },
          },
          {
            name: "produtoId",
            in: "query",
            description: "Filtra pelo ID do produto",
            schema: objectId,
          },
          {
            name: "produto",
            in: "query",
            description: "Filtra pelo código do produto, por exemplo NE1",
            schema: { type: "string", example: "NE1" },
          },
          {
            name: "titulo",
            in: "query",
            description:
              "Filtra por trecho do título, sem diferenciar maiúsculas de minúsculas",
            schema: { type: "string", example: "Edição da noite" },
          },
          {
            name: "data",
            in: "query",
            description:
              "Filtra pela data da edição no fuso America/Sao_Paulo (YYYY-MM-DD)",
            schema: {
              type: "string",
              format: "date",
              example: "2026-10-28",
            },
          },
        ],
        responses: {
          200: {
            description: "Roteiros ordenados pela atualização mais recente",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Roteiro" },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidData" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      post: {
        tags: ["Roteiros"],
        summary: "Criar roteiro",
        operationId: "createRoteiro",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateRoteiroRequest" },
              example: {
                produtoId: "671234567890abcdef123456",
                edicao: {
                  data: "2026-10-28T12:00:00.000-03:00",
                  turno: "Noite",
                },
                titulo: "Edição da noite",
                blocos: [
                  {
                    retranca: "Abertura do jornal",
                    lauda: "Boa noite. Começa agora...",
                  },
                ],
                status: "Rascunho",
              },
            },
          },
        },
        responses: {
          201: {
            description: "Roteiro criado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Roteiro" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidData" },
          404: { $ref: "#/components/responses/ProductNotFound" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
    },
    "/api/roteiros/{id}": {
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: objectId,
        },
      ],
      get: {
        tags: ["Roteiros"],
        summary: "Consultar roteiro",
        operationId: "getRoteiro",
        responses: {
          200: {
            description: "Roteiro encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Roteiro" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidId" },
          404: { $ref: "#/components/responses/RoteiroNotFound" },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      patch: {
        tags: ["Roteiros"],
        summary: "Atualizar roteiro",
        operationId: "updateRoteiro",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateRoteiroRequest" },
            },
          },
        },
        responses: {
          200: {
            description: "Roteiro atualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Roteiro" },
              },
            },
          },
          400: { $ref: "#/components/responses/InvalidData" },
          404: {
            description: "Roteiro ou produto não encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          503: { $ref: "#/components/responses/DatabaseUnavailable" },
        },
      },
      delete: {
        tags: ["Roteiros"],
        summary: "Excluir roteiro",
        operationId: "deleteRoteiro",
        responses: {
          204: { description: "Roteiro removido" },
          400: { $ref: "#/components/responses/InvalidId" },
          404: { $ref: "#/components/responses/RoteiroNotFound" },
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
      Product: {
        type: "object",
        properties: productProperties,
        required: ["_id", "code", "name"],
      },
      ProductRequest: {
        type: "object",
        properties: {
          code: productProperties.code,
          name: productProperties.name,
        },
        required: ["code", "name"],
      },
      ProductUpdateRequest: {
        type: "object",
        minProperties: 1,
        properties: {
          code: productProperties.code,
          name: productProperties.name,
        },
      },
      Bloco: {
        type: "object",
        properties: {
          _id: objectId,
          retranca: {
            type: "string",
            maxLength: 160,
            example: "Abertura do jornal",
          },
          lauda: { type: "string", example: "Boa noite. Começa agora..." },
        },
        required: ["retranca", "lauda"],
      },
      Roteiro: {
        type: "object",
        properties: roteiroProperties,
        required: [
          "_id",
          "titulo",
          "blocos",
          "produto",
          "edicao",
          "status",
        ],
      },
      CreateRoteiroRequest: {
        type: "object",
        properties: {
          produtoId: { ...objectId, nullable: true },
          edicao: {
            type: "object",
            properties: {
              data: { type: "string", format: "date-time", nullable: true },
              turno: { type: "string", nullable: true },
            },
          },
          titulo: roteiroProperties.titulo,
          blocos: {
            type: "array",
            items: blocoRequest,
          },
          status: roteiroProperties.status,
        },
        required: ["titulo"],
      },
      UpdateRoteiroRequest: {
        type: "object",
        minProperties: 1,
        properties: {
          produtoId: { ...objectId, nullable: true },
          edicao: {
            type: "object",
            nullable: true,
            properties: {
              data: { type: "string", format: "date-time", nullable: true },
              turno: { type: "string", nullable: true },
            },
          },
          titulo: roteiroProperties.titulo,
          blocos: {
            type: "array",
            items: blocoRequest,
          },
          status: roteiroProperties.status,
        },
      },
      Error: {
        type: "object",
        properties: { error: { type: "string" } },
        required: ["error"],
      },
    },
    responses: {
      InvalidId: {
        description: "ID inválido",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { error: "Invalid roteiro id" },
          },
        },
      },
      InvalidData: {
        description: "Dados inválidos",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { error: "Validation failed" },
          },
        },
      },
      RoteiroNotFound: {
        description: "Roteiro não encontrado",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { error: "Roteiro not found" },
          },
        },
      },
      ProductNotFound: {
        description: "Produto não encontrado",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { error: "Product not found" },
          },
        },
      },
      Conflict: {
        description: "Código duplicado ou produto ainda vinculado a roteiros",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { error: "Product is linked to one or more scripts" },
          },
        },
      },
      DatabaseUnavailable: {
        description: "MongoDB não está conectado",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { error: "Database is not connected" },
          },
        },
      },
    },
  },
};

export default openApiSpec;
