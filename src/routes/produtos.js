import { Router } from "express";
import {
  createProduto,
  deleteProduto,
  getProduto,
  listProdutos,
  updateProduto,
} from "../controllers/produtos.js";

const router = Router();

router.get("/", listProdutos);
router.post("/", createProduto);
router.get("/:id", getProduto);
router.patch("/:id", updateProduto);
router.delete("/:id", deleteProduto);

export default router;
