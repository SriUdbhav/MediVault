
import mongoose from "mongoose";
import Medicine from "../models/Medicine.js";

const validFrequencies = [
  "Once daily",
  "Twice daily",
  "Three times daily",
  "Four times daily",
  "As needed",
  "Custom",
];

const validStatuses = ["Active", "Paused", "Completed"];

const validateMedicine = (data) => {
  if (!data || typeof data !== "object") return "Invalid medicine payload.";
  if (typeof data.name !== "string" || !data.name.trim()) {
    return "Medicine name is required.";
  }
  if (typeof data.dosage !== "string" || !data.dosage.trim()) {
    return "Prescribed dosage is required.";
  }
  if (!validFrequencies.includes(data.frequency)) {
    return "Select a valid frequency.";
  }
  if (
    typeof data.startDate !== "string" &&
    !(data.startDate instanceof Date)
  ) {
    return "A valid start date is required.";
  }
  if (!data.startDate || Number.isNaN(Date.parse(data.startDate))) {
    return "A valid start date is required.";
  }

  const start = new Date(data.startDate);
  const end = data.endDate ? new Date(data.endDate) : null;

  if (end && (Number.isNaN(end.getTime()) || end < start)) {
    return "End date cannot be earlier than start date.";
  }

  if (
    data.instructions !== undefined &&
    typeof data.instructions !== "string"
  ) {
    return "Instructions must be text.";
  }

  if (
    data.prescribingDoctor !== undefined &&
    typeof data.prescribingDoctor !== "string"
  ) {
    return "Prescribing doctor must be text.";
  }

  if (
    data.reminderTimes !== undefined &&
    (!Array.isArray(data.reminderTimes) ||
      !data.reminderTimes.every((time) =>
        typeof time === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
      ))
  ) {
    return "Reminder times must use HH:MM format.";
  }

  return null;
};

// GET /api/medicines
export const getMedicines = async (req, res) => {
  try {
    const medicines = await Medicine.find({
      user: req.user.userId,
    }).sort({ status: 1, startDate: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to retrieve medicines.",
    });
  }
};

// POST /api/medicines
export const createMedicine = async (req, res) => {
  try {
    const validationError = validateMedicine(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const medicine = await Medicine.create({
      user: req.user.userId,
      name: req.body.name,
      dosage: req.body.dosage,
      frequency: req.body.frequency,
      reminderTimes: req.body.reminderTimes || [],
      startDate: new Date(req.body.startDate),
      endDate: req.body.endDate ? new Date(req.body.endDate) : null,
      instructions: req.body.instructions || "",
      prescribingDoctor: req.body.prescribingDoctor || "",
      status: "Active",
    });

    res.status(201).json({
      success: true,
      message: "Medicine added successfully.",
      medicine,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to add medicine.",
    });
  }
};

// PUT /api/medicines/:id
export const updateMedicine = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID.",
      });
    }

    const validationError = validateMedicine(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const medicine = await Medicine.findOneAndUpdate(
      { _id: req.params.id, user: req.user.userId },
      {
        name: req.body.name,
        dosage: req.body.dosage,
        frequency: req.body.frequency,
        reminderTimes: req.body.reminderTimes || [],
        startDate: new Date(req.body.startDate),
        endDate: req.body.endDate ? new Date(req.body.endDate) : null,
        instructions: req.body.instructions || "",
        prescribingDoctor: req.body.prescribingDoctor || "",
      },
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found.",
      });
    }

    res.json({
      success: true,
      message: "Medicine updated successfully.",
      medicine,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update medicine.",
    });
  }
};

// PATCH /api/medicines/:id/status
export const updateMedicineStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID.",
      });
    }

    if (!validStatuses.includes(req.body.status)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid medicine status.",
      });
    }

    const medicine = await Medicine.findOneAndUpdate(
      { _id: req.params.id, user: req.user.userId },
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found.",
      });
    }

    res.json({
      success: true,
      medicine,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update medicine status.",
    });
  }
};

// DELETE /api/medicines/:id
export const deleteMedicine = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID.",
      });
    }

    const medicine = await Medicine.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId,
    });

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found.",
      });
    }

    res.json({
      success: true,
      message: "Medicine deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete medicine.",
    });
  }
};
