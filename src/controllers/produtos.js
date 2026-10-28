import Product from "../models/Product.js";
import Roteiro from "../models/Roteiro.js";
import {
  ensureDatabaseConnected,
  ensureObjectBody,
  ensureValidObjectId,
} from "../utils/http.js";

export async function listProdutos(req, res) {
  ensureDatabaseConnected();
  const produtos = await Product.find().sort({ code: 1 });
  res.json(produtos);
}

export async function createProduto(req, res) {
  ensureDatabaseConnected();
  ensureObjectBody(req.body);
  const produto = await Product.create({
    code: req.body.code,
    name: req.body.name,
  });
  res.status(201).json(produto);
}

export async function getProduto(req, res) {
  ensureDatabaseConnected();
  ensureValidObjectId(req.params.id, "product");
  const produto = await Product.findById(req.params.id);

  if (!produto) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.json(produto);
}

export async function updateProduto(req, res) {
  ensureDatabaseConnected();
  ensureObjectBody(req.body);
  ensureValidObjectId(req.params.id, "product");
  const updates = {};

  if (req.body.code !== undefined) updates.code = req.body.code;
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (Object.keys(updates).length === 0) {
    const error = new Error("At least one product field must be provided");
    error.statusCode = 400;
    throw error;
  }

  const produto = await Product.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!produto) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.json(produto);
}

export async function deleteProduto(req, res) {
  ensureDatabaseConnected();
  ensureValidObjectId(req.params.id, "product");
  if (await Roteiro.exists({ produto: req.params.id })) {
    return res.status(409).json({
      error: "Product is linked to one or more scripts",
    });
  }

  const produto = await Product.findByIdAndDelete(req.params.id);
  if (!produto) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.status(204).end();
}
