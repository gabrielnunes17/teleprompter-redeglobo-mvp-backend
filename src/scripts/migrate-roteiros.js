import "dotenv/config";
import mongoose from "mongoose";
import { connectToDatabase } from "../config/database.js";

try {
  await connectToDatabase();
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Cannot migrate scripts without a database connection");
  }

  const result = await mongoose.connection.collection("scripts").updateMany(
    {},
    [
      {
        $set: {
          retranca: { $ifNull: ["$retranca", { $ifNull: ["$title", ""] }] },
          lauda: { $ifNull: ["$lauda", { $ifNull: ["$content", ""] }] },
          produto: { $ifNull: ["$produto", null] },
          edicao: {
            $ifNull: ["$edicao", { data: null, turno: null }],
          },
          status: { $ifNull: ["$status", "Rascunho"] },
        },
      },
      { $unset: ["title", "content"] },
    ],
  );

  console.log(
    `Roteiro migration complete: ${result.matchedCount} matched, ${result.modifiedCount} updated.`,
  );
} catch (error) {
  console.error("Roteiro migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
