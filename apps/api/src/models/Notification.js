
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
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

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    type: {
      type: String,
      enum: [
        "Medicine",
        "Appointment",
        "Record",
        "System",
      ],
      default: "System",
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    scheduledFor: {
      type: Date,
      default: null,
    },

    reminderKey: {
      type: String,
      default: null,
    },

    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    deliveryStatus: {
      type: String,
      enum: ["Pending", "Sent", "Failed"],
      default: "Sent",
    },
  },
  { timestamps: true }
);

// Prevent duplicate reminders when a reminder key is provided.
notificationSchema.index(
  { reminderKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      reminderKey: { $type: "string" },
    },
  }
);

// Efficient notification retrieval.
notificationSchema.index({
  user: 1,
  isRead: 1,
  createdAt: -1,
});

// Efficient scheduled reminder processing.
notificationSchema.index({
  deliveryStatus: 1,
  scheduledFor: 1,
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;
