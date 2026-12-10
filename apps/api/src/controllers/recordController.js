
import MedicalRecord from "../models/MedicalRecord.js";
import { analyzeMedicalDocumentRegions } from "../services/aiService.js";
import { fileTypeFromBuffer } from "file-type";
import { randomUUID } from "crypto";
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const uploadDirectory = path.resolve(
  currentDirectory,
  "../../uploads/medical-records"
);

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
  let storedPath;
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
    } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Record title is required.",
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

    await fs.mkdir(uploadDirectory, { recursive: true });

    const storedName =
      `${randomUUID()}${allowedExtensions[detectedType.mime]}`;

    storedPath = path.join(uploadDirectory, storedName);

    await fs.writeFile(storedPath, req.file.buffer, {
      flag: "wx",
    });

    record = await MedicalRecord.create({
      user: req.user.userId,
      title: title.trim(),
      category,
      hospital: hospital.trim(),
      doctor: doctor.trim(),
      recordDate: parsedDate,
      description: description.trim(),
      originalName: path.basename(req.file.originalname).slice(0, 200),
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
      console.log("\n========== MEDIVAULT ANALYSIS STARTED ==========");
      console.log("Record ID:", record._id);
      console.log("Document:", record.originalName);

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

      console.log("Analysis completed successfully.");
      console.log("Summary:", record.analysisSummary);
      console.log("Findings:", JSON.stringify(record.findings, null, 2));
      console.log("Body regions:", JSON.stringify(record.bodyRegions, null, 2));
      console.log("================================================\n");
    } catch (analysisError) {
      console.error("\n========== GEMINI ANALYSIS ERROR ==========");
      console.error("Error name:", analysisError?.name);
      console.error("Error message:", analysisError?.message);
      console.error("Error code:", analysisError?.code);
      console.error("Error cause:", analysisError?.cause);
      console.error("Full error:", analysisError);
      console.error("============================================\n");

      record.analysisStatus = "failed";
      record.analysisUpdatedAt = new Date();

      await record.save().catch((saveError) => {
        console.error(
          "Unable to save analysis failure status:",
          saveError
        );
      });
    }

    return res.status(201).json({
      success: true,
      message: "Medical record uploaded successfully.",
      record: getSafeRecord(record),
    });
  } catch (error) {
    if (!record && storedPath) {
      await fs.unlink(storedPath).catch(() => {});
    }

    console.error("Medical record upload error:", error);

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
    console.error("Get records error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve medical records.",
    });
  }
};

// Open a record in the browser.
export const viewRecordFile = async (req, res) => {
  try {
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

    const filePath = path.join(uploadDirectory, record.storedName);

    res.setHeader("Content-Type", record.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename*=UTF-8''${encodeURIComponent(record.originalName)}`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({
          success: false,
          message: "Medical document file is unavailable.",
        });
      }
    });
  } catch (error) {
    console.error("View record error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to open medical record.",
    });
  }
};

// Download a record.
export const downloadRecordFile = async (req, res) => {
  try {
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

    const filePath = path.join(uploadDirectory, record.storedName);

    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.download(filePath, record.originalName, (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({
          success: false,
          message: "Medical document file is unavailable.",
        });
      }
    });
  } catch (error) {
    console.error("Download record error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to download medical record.",
    });
  }
};

// Delete a record and its private file.
export const deleteRecord = async (req, res) => {
  try {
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

    const filePath = path.join(uploadDirectory, record.storedName);

    await MedicalRecord.deleteOne({
      _id: record._id,
      user: req.user.userId,
    });

    await fs.unlink(filePath).catch((error) => {
      if (error.code !== "ENOENT") {
        console.error("Record file deletion error:", error);
      }
    });

    return res.status(200).json({
      success: true,
      message: "Medical record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete record error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete medical record.",
    });
  }
};
