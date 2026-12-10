
import mongoose from "mongoose";

const bodyRegionSchema = new mongoose.Schema(
  {
    regionId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    layer: {
      type: String,
      enum: [
        "skeleton",
        "organs",
        "muscles",
        "arteries",
        "veins",
        "nerves",
        "skin",
      ],
      required: true,
    },
    side: {
      type: String,
      enum: ["left", "right", "center", "both", "unknown"],
      default: "unknown",
    },
    matches: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["affected", "uncertain", "resolved"],
      default: "uncertain",
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },
    source: {
      type: String,
      enum: ["AI", "Manual"],
      default: "AI",
    },
  },
  { _id: false }
);

const findingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: 200,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      required: true,
    },
    severity: {
      type: String,
      enum: ["low", "moderate", "high", "unknown"],
      default: "unknown",
    },
    regionId: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Prescription",
        "Lab Report",
        "Scan / Imaging",
        "Discharge Summary",
        "Consultation",
        "Vaccination",
        "Other",
      ],
    },

    hospital: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    doctor: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    recordDate: {
      type: Date,
      default: null,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    originalName: {
      type: String,
      required: true,
    },

    storedName: {
      type: String,
      required: true,
      unique: true,
    },

    mimeType: {
      type: String,
      required: true,
      enum: [
        "application/pdf",
        "image/jpeg",
        "image/png",
      ],
    },

    fileSize: {
      type: Number,
      required: true,
    },

    // AI-generated explanation of the uploaded report.
    analysisSummary: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },

    // Individual findings extracted from the report.
    findings: {
      type: [findingSchema],
      default: [],
    },

    // Anatomical regions identified in the report.
    bodyRegions: {
      type: [bodyRegionSchema],
      default: [],
    },

    analysisStatus: {
      type: String,
      enum: [
        "pending",
        "completed",
        "failed",
        "not_applicable",
      ],
      default: "pending",
    },

    analysisUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

medicalRecordSchema.index({ user: 1, createdAt: -1 });

const MedicalRecord = mongoose.model(
  "MedicalRecord",
  medicalRecordSchema
);

export default MedicalRecord;
