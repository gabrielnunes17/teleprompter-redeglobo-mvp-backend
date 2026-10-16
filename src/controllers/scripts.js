import mongoose from "mongoose";
import Script from "../models/Script.js";

function ensureDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    const error = new Error("Database is not connected");
    error.statusCode = 503;
    throw error;
  }
}

function ensureValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Invalid script id");
    error.statusCode = 400;
    throw error;
  }
}

export async function listScripts(req, res) {
  ensureDatabaseConnected();
  const scripts = await Script.find().sort({ updatedAt: -1 });
  res.json(scripts);
}

export async function createScript(req, res) {
  ensureDatabaseConnected();
  const script = await Script.create({
    title: req.body.title,
    content: req.body.content ?? "",
  });
  res.status(201).json(script);
}

export async function getScript(req, res) {
  ensureDatabaseConnected();
  ensureValidId(req.params.id);
  const script = await Script.findById(req.params.id);

  if (!script) {
    return res.status(404).json({ error: "Script not found" });
  }

  res.json(script);
}

export async function updateScript(req, res) {
  ensureDatabaseConnected();
  ensureValidId(req.params.id);
  const updates = {};

  if (req.body.title !== undefined) updates.title = req.body.title;
  if (req.body.content !== undefined) updates.content = req.body.content;

  const script = await Script.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!script) {
    return res.status(404).json({ error: "Script not found" });
  }

  res.json(script);
}

export async function deleteScript(req, res) {
  ensureDatabaseConnected();
  ensureValidId(req.params.id);
  const script = await Script.findByIdAndDelete(req.params.id);

  if (!script) {
    return res.status(404).json({ error: "Script not found" });
  }

  res.status(204).end();
}
