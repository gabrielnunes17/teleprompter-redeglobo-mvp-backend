import mongoose from "mongoose";

export function ensureDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    const error = new Error("Database is not connected");
    error.statusCode = 503;
    throw error;
  }
}

export function ensureValidObjectId(id, resource) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error(`Invalid ${resource} id`);
    error.statusCode = 400;
    throw error;
  }
}

export function ensureObjectBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const error = new Error("A JSON object body is required");
    error.statusCode = 400;
    throw error;
  }
}
