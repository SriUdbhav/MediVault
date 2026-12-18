import mongoose from "mongoose";
import MedicalRecord from "../models/MedicalRecord.js";
import { analyzeMedicalDocumentRegions } from "../services/aiService.js";
import {
  saveRecordFile,
  readRecordFile,
  deleteRecordFile,
} from "../services/storageService.js";
import { fileTypeFromBuffer } from "file-type";
import { randomUUID } from "crypto";
import path from "path";

const allowedExtensions = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

const categories = [
  "Prescription",
  "Lab Report",
  "Scan / Imaging",
  "Discharge Summary",
  "Consultation",
  "Vaccination",
  "Other",
];

const sanitizeOriginalName = (originalname) => {
  const baseName = path.basename(String(originalname || "document"));
  const cleaned = baseName
    .replace(/[\r\n\x00-\x1f\x7f"]/g, "")
    .trim()
    .slice(0, 200);

  return cleaned || "document";
};

const buildContentDisposition = (dispositionType, filename) => {
  const safeAscii = filename.replace(/[^\x20-\x7e]/g, "_") || "document";
  return `${dispositionType}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
};

const getOwnedRecord = (recordId, userId) => {
  return MedicalRecord.findOne({
    _id: recordId,
    user: userId,
  });
};

const getSafeRecord = (record) => {
  const safeRecord = record.toObject
    ? record.toObject()
    : { ...record };

  delete safeRecord.storedName;

  return safeRecord;
};

// Upload a medical document and analyze its contents.
export const uploadRecord = async (req, res) => {
  let savedFileName = null;
  let record;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a medical document.",
      });
    }

    const {
      title,
      category,
      hospital = "",
      doctor = "",
      recordDate,
      description = "",
    } = req.body || {};

    if (typeof title !== "string" || !title.trim() || title.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Record title is required and cannot exceed 150 characters.",
      });
    }

    if (!categories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid record category.",
      });
    }

    if (
      typeof hospital !== "string" ||
      typeof doctor !== "string" ||
      typeof description !== "string" ||
      hospital.length > 150 ||
      doctor.length > 120 ||
      description.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more record details are invalid or too long.",
      });
    }

    let parsedDate = null;

    if (recordDate) {
      parsedDate = new Date(recordDate);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid medical record date.",
        });
      }
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (
      !detectedType ||
      !Object.prototype.hasOwnProperty.call(
        allowedExtensions,
        detectedType.mime
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a valid PDF, JPG or PNG.",
      });
    }

    const storedName =
      `${randomUUID()}${allowedExtensions[detectedType.mime]}`;

    await saveRecordFile({
      storedName,
      buffer: req.file.buffer,
    });
    savedFileName = storedName;

    record = await MedicalRecord.create({
      user: req.user.userId,
      title: title.trim(),
      category,
      hospital: hospital.trim(),
      doctor: doctor.trim(),
      recordDate: parsedDate,
      description: description.trim(),
      originalName: sanitizeOriginalName(req.file.originalname),
      storedName,
      mimeType: detectedType.mime,
      fileSize: req.file.size,
      analysisStatus: "pending",
      analysisSummary: "",
      findings: [],
      bodyRegions: [],
    });

    // Analyze the document without making upload dependent on Gemini.
    try {
      console.info(`[MediVault AI] Document analysis started for record ${record._id}`);

      const analysis = await analyzeMedicalDocumentRegions({
        data: req.file.buffer.toString("base64"),
        mimeType: detectedType.mime,
        title: record.title,
        category: record.category,
      });

      record.analysisSummary = analysis.summary;
      record.findings = analysis.findings;
      record.bodyRegions = analysis.bodyRegions;

      record.analysisStatus = "completed";
      record.analysisUpdatedAt = new Date();

      await record.save();

      console.info(`[MediVault AI] Document analysis completed for record ${record._id}`);
    } catch (analysisError) {
      console.error(
        `[MediVault AI] Document analysis failed for record ${record._id}:`,
        analysisError?.message || "Unknown error"
      );

      record.analysisStatus = "failed";
      record.analysisUpdatedAt = new Date();

      await record.save().catch((saveError) => {
        console.error(
          "Unable to save analysis failure status:",
          saveError?.message || "Unknown error"
        );
      });
    }

    return res.status(201).json({
      success: true,
      message: "Medical record uploaded successfully.",
      record: getSafeRecord(record),
    });
  } catch (error) {
    if (!record && savedFileName) {
      await deleteRecordFile(savedFileName).catch(() => {});
    }

    console.error("Medical record upload error:", error?.message || "Unknown error");

    return res.status(500).json({
      success: false,
      message: "Unable to upload medical record.",
    });
  }
};

// Get only the logged-in user's records.
export const getRecords = async (req, res) => {
  try {
    const records = await MedicalRecord.find({
      user: req.user.userId,
    })
      .select("-storedName")
      .sort({ recordDate: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: records.length,
      records,
    });
  } catch (error) {
    console.error("Get records error:", error?.message || "Unknown error");

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve medical records.",
    });
  }
};

// Open a record in the browser.
export const viewRecordFile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medical record ID.",
      });
    }

    const record = await getOwnedRecord(
      req.params.id,
      req.user.userId
    );

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found.",
      });
    }

    let fileData;
    try {
      fileData = await readRecordFile(record.storedName);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Medical document file is unavailable.",
      });
    }

    const safeName = sanitizeOriginalName(record.originalName);

    res.setHeader("Content-Type", record.mimeType);
    res.setHeader(
      "Content-Disposition",
      buildContentDisposition("inline", safeName)
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    return res.status(200).send(fileData.buffer);
  } catch (error) {
    console.error("View record error:", error?.message || "Unknown error");

    return res.status(500).json({
      success: false,
      message: "Unable to open medical record.",
    });
  }
};

// Download a record.
export const downloadRecordFile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medical record ID.",
      });
    }

    const record = await getOwnedRecord(
      req.params.id,
      req.user.userId
    );

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found.",
      });
    }

    let fileData;
    try {
      fileData = await readRecordFile(record.storedName);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Medical document file is unavailable.",
      });
    }

    const safeName = sanitizeOriginalName(record.originalName);

    res.setHeader("Content-Type", record.mimeType);
    res.setHeader(
      "Content-Disposition",
      buildContentDisposition("attachment", safeName)
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.status(200).send(fileData.buffer);
  } catch (error) {
    console.error("Download record error:", error?.message || "Unknown error");

    return res.status(500).json({
      success: false,
      message: "Unable to download medical record.",
    });
  }
};

// Delete a record and its private file.
export const deleteRecord = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medical record ID.",
      });
    }

    const record = await getOwnedRecord(
      req.params.id,
      req.user.userId
    );

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found.",
      });
    }

    const storedName = record.storedName;

    await MedicalRecord.deleteOne({
      _id: record._id,
      user: req.user.userId,
    });

    await deleteRecordFile(storedName).catch((error) => {
      if (error.code !== "ENOENT") {
        console.error(
          "Record file deletion error:",
          error?.message || "Unknown error"
        );
      }
    });

    return res.status(200).json({
      success: true,
      message: "Medical record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete record error:", error?.message || "Unknown error");

    return res.status(500).json({
      success: false,
      message: "Unable to delete medical record.",
    });
  }
};
