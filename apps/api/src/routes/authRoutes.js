
import express from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  getMe
} from "../controllers/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later."
  }
});

router.post("/register", authRateLimit, register);
router.post("/login", authRateLimit, login);
router.get("/me", authMiddleware, getMe);

export default router;
