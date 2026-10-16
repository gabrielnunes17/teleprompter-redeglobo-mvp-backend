import { Router } from "express";
import {
  createScript,
  deleteScript,
  getScript,
  listScripts,
  updateScript,
} from "../controllers/scripts.js";

const router = Router();

router.get("/", listScripts);
router.post("/", createScript);
router.get("/:id", getScript);
router.patch("/:id", updateScript);
router.delete("/:id", deleteScript);

export default router;
