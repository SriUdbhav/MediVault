
import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    doctorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    specialty: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    hospital: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    contactNumber: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },

    appointmentDate: {
      type: Date,
      required: true,
    },

    appointmentTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    status: {
      type: String,
      enum: ["Upcoming", "Completed", "Cancelled"],
      default: "Upcoming",
    },
  },
  { timestamps: true }
);

appointmentSchema.index({
  user: 1,
  appointmentDate: 1,
  appointmentTime: 1,
});

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
