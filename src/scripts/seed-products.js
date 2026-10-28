import "dotenv/config";
import mongoose from "mongoose";
import { connectToDatabase } from "../config/database.js";
import Product from "../models/Product.js";

try {
  await connectToDatabase();
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Cannot seed products without a database connection");
  }

  for (const code of ["NE1", "GE"]) {
    await Product.updateOne(
      { code },
      { $setOnInsert: { code, name: code } },
      { upsert: true },
    );
  }

  console.log("Product catalog seeded (NE1, GE).");
} catch (error) {
  console.error("Product seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
