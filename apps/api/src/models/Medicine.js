
import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    dosage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    frequency: {
      type: String,
      required: true,
      enum: [
        "Once daily",
        "Twice daily",
        "Three times daily",
        "Four times daily",
        "As needed",
        "Custom",
      ],
    },
    reminderTimes: {
      type: [String],
      default: [],
      validate: {
        validator: (times) =>
          times.every((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)),
        message: "Reminder times must use HH:MM format.",
      },
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      default: null,
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    prescribingDoctor: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    status: {
      type: String,
      enum: ["Active", "Paused", "Completed"],
      default: "Active",
    },
  },
  { timestamps: true }
);

medicineSchema.index({ user: 1, status: 1, startDate: 1 });

const Medicine = mongoose.model("Medicine", medicineSchema);

export default Medicine;
