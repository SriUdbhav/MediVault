
import express from "express";
import rateLimit from "express-rate-limit";

import authMiddleware from "../middleware/authMiddleware.js";
import { chatWithAI } from "../controllers/aiController.js";

const router = express.Router();

const aiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again later."
  }
});

router.post("/chat", authMiddleware, aiRateLimit, chatWithAI);

export default router;
