
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { uploadRecordFile } from "../middleware/recordUpload.js";

import {
  uploadRecord,
  getRecords,
  viewRecordFile,
  downloadRecordFile,
  deleteRecord,
} from "../controllers/recordController.js";

const router = express.Router();

// Every endpoint requires authentication.
router.use(authMiddleware);

// Upload a new record
router.post("/", uploadRecordFile, uploadRecord);

// List the logged-in user's records
router.get("/", getRecords);

// View a document
router.get("/:id/file", viewRecordFile);

// Download a document
router.get("/:id/download", downloadRecordFile);

// Delete a document
router.delete("/:id", deleteRecord);

export default router;
