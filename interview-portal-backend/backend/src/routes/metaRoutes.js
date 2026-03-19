import express from "express";
import {
  getStates,
  getCities,
  getDomains,
  skillSuggestions
} from "../controllers/metaController.js";

const router = express.Router();

router.get("/states", getStates);
router.get("/cities/:state", getCities);
router.get("/domains", getDomains);
router.get("/skills", skillSuggestions);

export default router;
