import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import openApiSpec from "./docs/openapi.js";
import healthRouter from "./routes/health.js";
import produtosRouter from "./routes/produtos.js";
import roteirosRouter from "./routes/roteiros.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",") ?? "*" }));
app.use(express.json());

app.get("/api-docs.json", (req, res) => res.json(openApiSpec));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use("/api/health", healthRouter);
app.use("/api/produtos", produtosRouter);
app.use("/api/roteiros", roteirosRouter);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode =
    error.name === "ValidationError" || error.name === "CastError"
      ? 400
      : error.code === 11000
        ? 409
        : (error.statusCode ?? 500);

  res.status(statusCode).json({
    error: statusCode === 500 ? "Internal server error" : error.message,
  });
});

export default app;
