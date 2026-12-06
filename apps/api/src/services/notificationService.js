
import Notification from "../models/Notification.js";

export const createNotification = async ({
  userId,
  title,
  message,
  type = "System",
  scheduledFor = null,
}) => {
  if (!userId || !title || !message) {
    throw new Error("User, title and message are required.");
  }

  return Notification.create({
    user: userId,
    title,
    message,
    type,
    scheduledFor,
  });
};
