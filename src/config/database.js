import mongoose from "mongoose";

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn(
      "MONGODB_URI is not set; product and roteiro endpoints will be unavailable.",
    );
    return;
  }

  const databaseName = process.env.MONGODB_DB || "teleprompter";

  await mongoose.connect(uri, {
    dbName: databaseName,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`Connected to MongoDB database "${databaseName}".`);
}
