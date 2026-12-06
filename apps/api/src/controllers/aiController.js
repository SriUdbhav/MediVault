
import User from "../models/User.js";
import MedicalRecord from "../models/MedicalRecord.js";
import Medicine from "../models/Medicine.js";
import Appointment from "../models/Appointment.js";
import { generateAssistantReply } from "../services/aiService.js";

import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const uploadDirectory = path.resolve(
  currentDirectory,
  "../../uploads/medical-records"
);

const supportedLanguages = ["en", "te", "hi"];

const MAX_DOCUMENTS_PER_REQUEST = 3;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const allowedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

// Recognizes health-record questions in English, Telugu and Hindi.
const documentQuestionPattern =
  /report|reports|pdf|scan|image|prescription|lab|blood|test|result|medical record|health record|history|document|uploaded|doctor report|latest report|రిపోర్ట్|రిపోర్టులు|పరీక్ష|పరీక్షలు|రక్త|స్కాన్|మెడికల్|ప్రిస్క్రిప్షన్|రికార్డు|రికార్డులు|వైద్య|పరీక్షా ఫలితాలు|रिपोर्ट|रिपोर्ट्स|जांच|जाँच|खून|रक्त|स्कैन|मेडिकल|पर्चा|प्रिस्क्रिप्शन|रिकॉर्ड|दस्तावेज|दवा|परीक्षण/i;

function safeDate(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toISOString().slice(0, 10);
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreDocument(record, message) {
  const query = normalizeText(message);

  const searchableText = normalizeText(
    [
      record.title,
      record.category,
      record.hospital,
      record.doctor,
      record.description,
      record.originalName,
    ].join(" ")
  );

  const queryWords = query
    .split(/\s+/)
    .filter((word) => word.length >= 3);

  let score = 0;

  for (const word of queryWords) {
    if (searchableText.includes(word)) {
      score += 2;
    }
  }

  const category = String(record.category || "").toLowerCase();

  if (/prescription|ప్రిస్క్రిప్షన్|పర్చా|दवा|पर्चा/.test(query)) {
    if (category.includes("prescription")) score += 8;
  }

  if (/blood|lab|रक्त|खून|రక్త|పరీక్ష|जांच|जाँच/.test(query)) {
    if (category.includes("lab")) score += 8;
  }

  if (/scan|imaging|స్కాన్|स्कैन/.test(query)) {
    if (category.includes("scan")) score += 8;
  }

  if (/discharge|డిశ్చార్జ్|छुट्टी/.test(query)) {
    if (category.includes("discharge")) score += 8;
  }

  return score;
}

async function loadRelevantDocuments(records, message) {
  if (!documentQuestionPattern.test(message)) {
    return [];
  }

  const rankedRecords = [...records].sort((a, b) => {
    const scoreDifference =
      scoreDocument(b, message) - scoreDocument(a, message);

    if (scoreDifference !== 0) return scoreDifference;

    const dateA = new Date(a.recordDate || a.createdAt || 0).getTime();
    const dateB = new Date(b.recordDate || b.createdAt || 0).getTime();

    return dateB - dateA;
  });

  const selectedRecords = rankedRecords.slice(
    0,
    MAX_DOCUMENTS_PER_REQUEST
  );

  const documents = [];

  for (const record of selectedRecords) {
    try {
      if (!record.storedName) continue;

      if (!allowedMimeTypes.includes(record.mimeType)) continue;

      const safeFilename = path.basename(record.storedName);
      const filePath = path.resolve(uploadDirectory, safeFilename);

      if (!filePath.startsWith(uploadDirectory + path.sep)) {
        continue;
      }

      const fileStats = await fs.stat(filePath);

      if (!fileStats.isFile()) continue;

      if (fileStats.size > MAX_FILE_SIZE) continue;

      const fileBuffer = await fs.readFile(filePath);

      documents.push({
        title: record.title,
        category: record.category,
        mimeType: record.mimeType,
        data: fileBuffer.toString("base64"),
      });
    } catch (error) {
      console.error(
        `Unable to load medical document ${record._id}:`,
        error.message
      );
    }
  }

  return documents;
}

export const chatWithAI = async (req, res) => {
  try {
    const { message, history = [], language } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message between 1 and 4000 characters.",
      });
    }

    if (!Array.isArray(history) || history.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history.",
      });
    }

    const user = await User.findById(req.user.userId)
      .select("preferredLanguage")
      .lean();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    const selectedLanguage = supportedLanguages.includes(language)
      ? language
      : user.preferredLanguage || "en";

    // Retrieve only the authenticated user's own health information.
    const [records, medicines, appointments] = await Promise.all([
      MedicalRecord.find({
        user: req.user.userId,
      })
        .select(
          "title category hospital doctor recordDate description originalName storedName mimeType fileSize createdAt"
        )
        .sort({ recordDate: -1, createdAt: -1 })
        .lean(),

      Medicine.find({
        user: req.user.userId,
      })
        .select(
          "name dosage frequency reminderTimes startDate endDate instructions prescribingDoctor status"
        )
        .sort({ startDate: -1 })
        .lean(),

      Appointment.find({
        user: req.user.userId,
      })
        .select(
          "doctorName specialty hospital contactNumber appointmentDate appointmentTime reason status"
        )
        .sort({ appointmentDate: -1, appointmentTime: -1 })
        .lean(),
    ]);

    const healthContext = {
      medicalRecords: records.map((record) => ({
        title: record.title,
        category: record.category,
        hospital: record.hospital,
        doctor: record.doctor,
        recordDate: safeDate(record.recordDate),
        description: record.description,
        fileType: record.mimeType,
        uploadedAt: safeDate(record.createdAt),
      })),

      medicines: medicines.map((medicine) => ({
        name: medicine.name,
        dosage: medicine.dosage,
        frequency: medicine.frequency,
        reminderTimes: medicine.reminderTimes,
        startDate: safeDate(medicine.startDate),
        endDate: safeDate(medicine.endDate),
        instructions: medicine.instructions,
        prescribingDoctor: medicine.prescribingDoctor,
        status: medicine.status,
      })),

      appointments: appointments.map((appointment) => ({
        doctorName: appointment.doctorName,
        specialty: appointment.specialty,
        hospital: appointment.hospital,
        appointmentDate: safeDate(appointment.appointmentDate),
        appointmentTime: appointment.appointmentTime,
        reason: appointment.reason,
        status: appointment.status,
      })),

      totals: {
        medicalRecords: records.length,
        medicines: medicines.length,
        appointments: appointments.length,
      },
    };

    // Attach relevant uploaded documents only for report/document questions.
    const documents = await loadRelevantDocuments(
      records,
      message.trim()
    );

    const reply = await generateAssistantReply({
      message: message.trim(),
      history,
      language: selectedLanguage,
      healthContext,
      documents,
    });

    return res.status(200).json({
      success: true,
      reply,
      language: selectedLanguage,

      contextUsed: {
        medicalRecords: records.length,
        medicines: medicines.length,
        appointments: appointments.length,
        documentsAnalyzed: documents.length,
      },
    });
  } catch (error) {
    console.error("MediVault AI error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        "Unable to process your message right now. Please try again.",
    });
  }
};
