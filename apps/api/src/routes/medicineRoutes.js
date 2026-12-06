
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getMedicines,
  createMedicine,
  updateMedicine,
  updateMedicineStatus,
  deleteMedicine,
} from "../controllers/medicineController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getMedicines);
router.post("/", createMedicine);
router.put("/:id", updateMedicine);
router.patch("/:id/status", updateMedicineStatus);
router.delete("/:id", deleteMedicine);

export default router;
