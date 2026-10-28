import { Router } from "express";
import {
  createRoteiro,
  deleteRoteiro,
  getRoteiro,
  listRoteiros,
  updateRoteiro,
} from "../controllers/roteiros.js";

const router = Router();

router.get("/", listRoteiros);
router.post("/", createRoteiro);
router.get("/:id", getRoteiro);
router.patch("/:id", updateRoteiro);
router.delete("/:id", deleteRoteiro);

export default router;
