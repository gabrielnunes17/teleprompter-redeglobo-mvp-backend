import Product from "../models/Product.js";
import Roteiro from "../models/Roteiro.js";
import {
  ensureDatabaseConnected,
  ensureObjectBody,
  ensureValidObjectId,
} from "../utils/http.js";
import { getSaoPauloDayRange } from "../utils/date.js";

const STATUSES = ["Rascunho", "Aprovado", "Em Teste", "Finalizado"];

function ensureValidStatus(status) {
  if (!STATUSES.includes(status)) {
    const error = new Error(`Status must be one of: ${STATUSES.join(", ")}`);
    error.statusCode = 400;
    throw error;
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ensureValidBlocks(blocks) {
  if (
    blocks !== undefined &&
    (!Array.isArray(blocks) ||
      blocks.some(
        (block) =>
          block === null || typeof block !== "object" || Array.isArray(block),
      ))
  ) {
    const error = new Error("Blocks must be an array of objects");
    error.statusCode = 400;
    throw error;
  }
}

async function ensureProductExists(productId) {
  if (productId === null) return;
  ensureValidObjectId(productId, "product");
  if (!(await Product.exists({ _id: productId }))) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }
}

function populatedRoteiroQuery(query) {
  return query.populate("produto");
}

export async function listRoteiros(req, res) {
  ensureDatabaseConnected();
  const filters = {};
  const produtoCode = req.query.produto;

  if (req.query.status !== undefined) {
    ensureValidStatus(req.query.status);
    filters.status = req.query.status;
  }
  if (req.query.titulo !== undefined) {
    if (
      typeof req.query.titulo !== "string" ||
      req.query.titulo.trim().length === 0
    ) {
      const error = new Error("Title filter cannot be empty");
      error.statusCode = 400;
      throw error;
    }

    filters.titulo = {
      $regex: escapeRegExp(req.query.titulo.trim()),
      $options: "i",
    };
  }
  if (req.query.produtoId !== undefined) {
    ensureValidObjectId(req.query.produtoId, "product");
    filters.produto = req.query.produtoId;
  }
  if (produtoCode !== undefined) {
    if (typeof produtoCode !== "string" || produtoCode.trim().length === 0) {
      const error = new Error("Product code cannot be empty");
      error.statusCode = 400;
      throw error;
    }

    const product = await Product.findOne({
      code: produtoCode.trim().toUpperCase(),
    }).select("_id");

    if (!product) {
      return res.json([]);
    }

    if (
      req.query.produtoId !== undefined &&
      String(product._id) !== String(req.query.produtoId)
    ) {
      return res.json([]);
    }

    filters.produto = product._id;
  }
  if (req.query.data !== undefined) {
    filters["edicao.data"] = getSaoPauloDayRange(req.query.data);
  }

  const roteiros = await populatedRoteiroQuery(
    Roteiro.find(filters).sort({ updatedAt: -1 }),
  );
  res.json(roteiros);
}

export async function createRoteiro(req, res) {
  ensureDatabaseConnected();
  ensureObjectBody(req.body);
  ensureValidBlocks(req.body.blocos);
  await ensureProductExists(req.body.produtoId ?? null);
  if (req.body.status !== undefined) ensureValidStatus(req.body.status);
  if (
    req.body.edicao !== undefined &&
    (req.body.edicao === null ||
      typeof req.body.edicao !== "object" ||
      Array.isArray(req.body.edicao))
  ) {
    const error = new Error("Edition must be an object");
    error.statusCode = 400;
    throw error;
  }

  const roteiro = await Roteiro.create({
    titulo: req.body.titulo,
    blocos: req.body.blocos,
    produto: req.body.produtoId ?? null,
    edicao: req.body.edicao,
    status: req.body.status,
  });
  await roteiro.populate("produto");
  res.status(201).json(roteiro);
}

export async function getRoteiro(req, res) {
  ensureDatabaseConnected();
  ensureValidObjectId(req.params.id, "roteiro");
  const roteiro = await populatedRoteiroQuery(
    Roteiro.findById(req.params.id),
  );

  if (!roteiro) {
    return res.status(404).json({ error: "Roteiro not found" });
  }

  res.json(roteiro);
}

export async function updateRoteiro(req, res) {
  ensureDatabaseConnected();
  ensureObjectBody(req.body);
  ensureValidObjectId(req.params.id, "roteiro");
  ensureValidBlocks(req.body.blocos);
  if (req.body.status !== undefined) ensureValidStatus(req.body.status);
  if (
    req.body.edicao !== undefined &&
    (typeof req.body.edicao !== "object" ||
      Array.isArray(req.body.edicao))
  ) {
    const error = new Error("Edition must be an object");
    error.statusCode = 400;
    throw error;
  }
  if (req.body.produtoId !== undefined) {
    await ensureProductExists(req.body.produtoId);
  }

  const updates = {};
  if (req.body.titulo !== undefined) updates.titulo = req.body.titulo;
  if (req.body.blocos !== undefined) updates.blocos = req.body.blocos;
  if (req.body.produtoId !== undefined) updates.produto = req.body.produtoId;
  if (req.body.status !== undefined) updates.status = req.body.status;
  if (req.body.edicao?.data !== undefined) {
    updates["edicao.data"] = req.body.edicao.data;
  }
  if (req.body.edicao?.turno !== undefined) {
    updates["edicao.turno"] = req.body.edicao.turno;
  }
  if (req.body.edicao === null) {
    updates["edicao.data"] = null;
    updates["edicao.turno"] = null;
  }

  if (Object.keys(updates).length === 0) {
    const error = new Error("At least one roteiro field must be provided");
    error.statusCode = 400;
    throw error;
  }

  const roteiro = await populatedRoteiroQuery(
    Roteiro.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }),
  );

  if (!roteiro) {
    return res.status(404).json({ error: "Roteiro not found" });
  }

  res.json(roteiro);
}

export async function deleteRoteiro(req, res) {
  ensureDatabaseConnected();
  ensureValidObjectId(req.params.id, "roteiro");
  const roteiro = await Roteiro.findByIdAndDelete(req.params.id);

  if (!roteiro) {
    return res.status(404).json({ error: "Roteiro not found" });
  }

  res.status(204).end();
}
