
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";

const validStatuses = ["Upcoming", "Completed", "Cancelled"];

const validateAppointment = (data) => {
  if (!data || typeof data !== "object") {
    return "Invalid appointment payload.";
  }

  const {
    doctorName,
    specialty,
    hospital,
    contactNumber,
    appointmentDate,
    appointmentTime,
    reason,
    status,
  } = data;

  if (
    typeof doctorName !== "string" ||
    typeof hospital !== "string" ||
    typeof appointmentTime !== "string" ||
    !doctorName.trim() ||
    !hospital.trim() ||
    !appointmentDate ||
    !appointmentTime
  ) {
    return "Doctor name, hospital, date and time are required.";
  }

  if (
    (specialty !== undefined && typeof specialty !== "string") ||
    (contactNumber !== undefined && typeof contactNumber !== "string") ||
    (reason !== undefined && typeof reason !== "string")
  ) {
    return "One or more optional fields have invalid format.";
  }

  if (
    doctorName.length > 120 ||
    hospital.length > 150 ||
    (specialty && specialty.length > 120) ||
    (contactNumber && contactNumber.length > 20) ||
    (reason && reason.length > 1000)
  ) {
    return "One or more fields exceed the allowed length.";
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime)) {
    return "Please provide a valid appointment time.";
  }

  const parsedDate = new Date(appointmentDate);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Please provide a valid appointment date.";
  }

  if (status && !validStatuses.includes(status)) {
    return "Invalid appointment status.";
  }

  return null;
};

// GET ALL APPOINTMENTS
export const getAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      user: req.user.userId,
    })
      .sort({ appointmentDate: 1, appointmentTime: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error("Get appointments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch appointments.",
    });
  }
};

// CREATE APPOINTMENT
export const createAppointment = async (req, res) => {
  try {
    const validationError = validateAppointment(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      doctorName,
      specialty,
      hospital,
      contactNumber,
      appointmentDate,
      appointmentTime,
      reason,
    } = req.body;

    const appointment = await Appointment.create({
      user: req.user.userId,
      doctorName: doctorName.trim(),
      specialty: specialty?.trim() || "",
      hospital: hospital.trim(),
      contactNumber: contactNumber?.trim() || "",
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      reason: reason?.trim() || "",
      status: "Upcoming",
    });

    return res.status(201).json({
      success: true,
      message: "Appointment created successfully.",
      appointment,
    });
  } catch (error) {
    console.error("Create appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create appointment.",
    });
  }
};

// UPDATE APPOINTMENT
export const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    const validationError = validateAppointment(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      doctorName,
      specialty,
      hospital,
      contactNumber,
      appointmentDate,
      appointmentTime,
      reason,
    } = req.body;

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: id,
        user: req.user.userId,
      },
      {
        doctorName: doctorName.trim(),
        specialty: specialty?.trim() || "",
        hospital: hospital.trim(),
        contactNumber: contactNumber?.trim() || "",
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        reason: reason?.trim() || "",
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment updated successfully.",
      appointment,
    });
  } catch (error) {
    console.error("Update appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update appointment.",
    });
  }
};

// UPDATE APPOINTMENT STATUS
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment status.",
      });
    }

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: id,
        user: req.user.userId,
      },
      { status },
      { new: true, runValidators: true }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment status updated.",
      appointment,
    });
  } catch (error) {
    console.error("Update appointment status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update appointment status.",
    });
  }
};

// DELETE APPOINTMENT
export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    const appointment = await Appointment.findOneAndDelete({
      _id: id,
      user: req.user.userId,
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment deleted successfully.",
    });
  } catch (error) {
    console.error("Delete appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete appointment.",
    });
  }
};
