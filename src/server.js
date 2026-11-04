import "dotenv/config";
import { createServer } from "node:http";
import app from "./app.js";
import { connectToDatabase } from "./config/database.js";
import { attachSocketServer } from "./sockets/index.js";

const port = Number(process.env.PORT) || 3000;
const httpServer = createServer(app);

attachSocketServer(httpServer);

try {
  await connectToDatabase();
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
}

httpServer.listen(port, () => {
  console.log(`Teleprompter API listening on port ${port}`);
  console.log(`Swagger UI available at http://localhost:${port}/api-docs`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    httpServer.close(() => process.exit(0));
  });
}
