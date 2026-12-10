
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
const MAX_RECORDS = 30;
const MAX_MEDICINES = 30;
const MAX_APPOINTMENTS = 20;

// Maximum time the HTTP request waits for the AI response.
// This does not cancel the underlying Gemini operation.


const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const documentQuestionPattern =
  /report|reports|pdf|scan|image|prescription|lab|blood|test|result|medical record|health record|history|document|uploaded|doctor report|latest report|రిపోర్ట్|రిపోర్టులు|పరీక్ష|పరీక్షలు|రక్త|స్కాన్|మెడికల్|ప్రిస్క్రిప్షన్|రికార్డు|రికార్డులు|వైద్య|పరీక్షా ఫలితాలు|रिपोर्ट|रिपोर्ट्स|जांच|जाँच|खून|रक्त|स्कैन|मेडिकल|पर्चा|प्रिस्क्रिप्शन|रिकॉर्ड|दस्तावेज|परीक्षण/i;

const medicineQuestionPattern =
  /medicine|medicines|medication|medications|tablet|tablets|capsule|capsules|dosage|dose|dosages|drug|drugs|reminder|reminders|మందు|మందులు|టాబ్లెట్|మాత్ర|డోస్|దవా|దవాయి|दवा|दवाइयां|दवाइयाँ|गोली|गोलियां|गोलियाँ|खुराक|मेडिसिन/i;

const appointmentQuestionPattern =
  /appointment|appointments|doctor visit|consultation|schedule|scheduled|upcoming visit|hospital visit|అపాయింట్మెంట్|అపాయింట్‌మెంట్|డాక్టర్|సందర్శన|తేదీ|నియామకం|अपॉइंटमेंट|डॉक्टर|मुलाकात|भेंट|नियुक्ति|तारीख/i;

const generalHealthPattern =
  /my health|health status|health history|medical history|my records|my details|my information|what do you know about me|నా ఆరోగ్యం|నా వైద్య|నా రికార్డులు|నా వివరాలు|मेरी सेहत|मेरा स्वास्थ्य|मेरा इतिहास|मेरी जानकारी/i;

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

function getRequestIntent(message) {
  const wantsDocuments = documentQuestionPattern.test(message);
  const wantsMedicines = medicineQuestionPattern.test(message);
  const wantsAppointments = appointmentQuestionPattern.test(message);
  const wantsGeneralHealth = generalHealthPattern.test(message);

  return {
    records: wantsDocuments || wantsGeneralHealth,
    medicines: wantsMedicines || wantsGeneralHealth,
    appointments: wantsAppointments || wantsGeneralHealth,
    documents: wantsDocuments,
  };
}

function scoreDocument(record, message) {
  const query = normalizeText(message);

  const searchableText = normalizeText([
    record.title,
    record.category,
    record.hospital,
    record.doctor,
    record.description,
    record.originalName,
  ].join(" "));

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

  if (/prescription|ప్రిస్క్రిప్షన్|पर्चा|दवा/.test(query)) {
    if (category.includes("prescription")) score += 8;
  }

  if (/blood|lab|రక్త|పరీక్ష|रक्त|खून|जांच|जाँच/.test(query)) {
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

async function loadOneDocument(record) {
  try {
    if (!record.storedName || !allowedMimeTypes.has(record.mimeType)) {
      return null;
    }

    const safeFilename = path.basename(record.storedName);
    const filePath = path.resolve(uploadDirectory, safeFilename);

    if (!filePath.startsWith(uploadDirectory + path.sep)) {
      return null;
    }

    const stats = await fs.stat(filePath);

    if (!stats.isFile() || stats.size > MAX_FILE_SIZE) {
      return null;
    }

    const fileBuffer = await fs.readFile(filePath);

    return {
      title: record.title || "Medical document",
      category: record.category || "Unknown",
      mimeType: record.mimeType,
      data: fileBuffer.toString("base64"),
    };
  } catch (error) {
    console.error("[MediVault AI] Document loading failed:", {
      recordId: String(record._id),
      message: error.message,
    });

    return null;
  }
}

async function loadRelevantDocuments(records, message) {
  if (!documentQuestionPattern.test(message)) {
    return [];
  }

  const rankedRecords = [...records].sort((a, b) => {
    const scoreDifference =
      scoreDocument(b, message) - scoreDocument(a, message);

    if (scoreDifference !== 0) {
      return scoreDifference;
    }

    const dateA = new Date(a.recordDate || a.createdAt || 0).getTime();
    const dateB = new Date(b.recordDate || b.createdAt || 0).getTime();

    return dateB - dateA;
  });

  const selectedRecords = rankedRecords.slice(
    0,
    MAX_DOCUMENTS_PER_REQUEST
  );

  // Read the selected files concurrently instead of sequentially.
  const results = await Promise.all(
    selectedRecords.map(loadOneDocument)
  );

  return results.filter(Boolean);
}

function createTimeoutError() {
  const error = new Error(
    "MediVault AI took too long to respond. Please try again."
  );

  error.statusCode = 504;

  return error;
}

async function withTimeout(promise, timeoutMs) {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(createTimeoutError());
    }, timeoutMs);

    timeoutId.unref?.();
  });

  try {
    return await Promise.race([
      promise,
      timeoutPromise,
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
}

export const chatWithAI = async (req, res) => {
  const requestStartedAt = Date.now();

  try {
    const { message, history = [], language } = req.body || {};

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

    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const cleanMessage = message.trim();

    // Load language preference first.
    const user = await User.findById(userId)
      .select("preferredLanguage")
      .lean();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    const preferredLanguage = supportedLanguages.includes(
      user.preferredLanguage
    )
      ? user.preferredLanguage
      : "en";

    const selectedLanguage = supportedLanguages.includes(language)
      ? language
      : preferredLanguage;

    const intent = getRequestIntent(cleanMessage);

    // Only retrieve health categories needed by the current question.
    const databaseStartedAt = Date.now();

    const recordQuery = intent.records
      ? MedicalRecord.find({
          user: userId,
        })
          .select(
            "title category hospital doctor recordDate description originalName storedName mimeType createdAt"
          )
          .sort({ recordDate: -1, createdAt: -1 })
          .limit(MAX_RECORDS)
          .lean()
      : Promise.resolve([]);

    const medicineQuery = intent.medicines
      ? Medicine.find({
          user: userId,
        })
          .select(
            "name dosage frequency reminderTimes startDate endDate instructions prescribingDoctor status"
          )
          .sort({ startDate: -1 })
          .limit(MAX_MEDICINES)
          .lean()
      : Promise.resolve([]);

    const appointmentQuery = intent.appointments
      ? Appointment.find({
          user: userId,
        })
          .select(
            "doctorName specialty hospital appointmentDate appointmentTime reason status"
          )
          .sort({ appointmentDate: -1, appointmentTime: -1 })
          .limit(MAX_APPOINTMENTS)
          .lean()
      : Promise.resolve([]);

    const [records, medicines, appointments] = await Promise.all([
      recordQuery,
      medicineQuery,
      appointmentQuery,
    ]);

    console.info("[MediVault AI] Database retrieval:", {
      durationMs: Date.now() - databaseStartedAt,
      records: records.length,
      medicines: medicines.length,
      appointments: appointments.length,
    });

    // Build a compact context containing only relevant information.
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

    // Attach report files only when the question needs document analysis.
    const documentStartedAt = Date.now();

    const documents = intent.documents
      ? await loadRelevantDocuments(records, cleanMessage)
      : [];

    if (intent.documents) {
      console.info("[MediVault AI] Document retrieval:", {
        durationMs: Date.now() - documentStartedAt,
        documentsLoaded: documents.length,
      });
    }

    // Protect the HTTP request from waiting indefinitely.
    const geminiStartedAt = Date.now();

const reply = await generateAssistantReply({
  message: cleanMessage,
  history,
  language: selectedLanguage,
  healthContext,
  documents,
});

console.info("[MediVault AI] Gemini response received:", {
  durationMs: Date.now() - geminiStartedAt,
});

    console.info("[MediVault AI] Request completed:", {
      durationMs: Date.now() - requestStartedAt,
      language: selectedLanguage,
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
    const statusCode =
      error.statusCode === 504 ? 504 : 500;

    console.error("[MediVault AI] Controller error:", {
      message: error.message,
      status: error.status || error.statusCode || "unknown",
      durationMs: Date.now() - requestStartedAt,
    });

    if (res.headersSent) {
      return;
    }

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 504
          ? "The AI is taking longer than expected. Please try again."
          : "Unable to process your message right now. Please try again.",
    });
  }
};
