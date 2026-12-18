
import cron from "node-cron";
import mongoose from "mongoose";
import { DateTime } from "luxon";

import Medicine from "../models/Medicine.js";
import Appointment from "../models/Appointment.js";
import Notification from "../models/Notification.js";

function getAppTimezone() {
  return process.env.APP_TIMEZONE?.trim() || "Asia/Kolkata";
}

let scheduledTask = null;

async function createReminder({
  userId,
  title,
  message,
  type,
  reminderKey,
  relatedId,
  scheduledFor,
}) {
  try {
    await Notification.updateOne(
      { reminderKey },
      {
        $setOnInsert: {
          user: userId,
          title,
          message,
          type,
          reminderKey,
          relatedId,
          scheduledFor,
          isRead: false,
          deliveryStatus: "Sent",
        },
      },
      { upsert: true }
    );
  } catch (error) {
    // Another scheduler instance may have created this reminder.
    if (error.code !== 11000) {
      console.error("Reminder creation error:", error.message);
    }
  }
}

async function checkMedicineReminders(now, timezone) {
  const today = now.toISODate();
  const currentTime = now.toFormat("HH:mm");

  const medicines = await Medicine.find({
    status: "Active",
  }).lean();

  for (const medicine of medicines) {
    if (!medicine.startDate) continue;

    const startDate = DateTime
      .fromJSDate(medicine.startDate, { zone: "utc" })
      .toISODate();

    const endDate = medicine.endDate
      ? DateTime.fromJSDate(medicine.endDate, {
          zone: "utc",
        }).toISODate()
      : null;

    if (today < startDate) continue;
    if (endDate && today > endDate) continue;

    if (!Array.isArray(medicine.reminderTimes)) continue;

    if (!medicine.reminderTimes.includes(currentTime)) continue;

    const reminderKey =
      `medicine:${medicine._id}:${today}:${currentTime}`;

    await createReminder({
      userId: medicine.user,
      title: "Medicine Reminder",
      message: `It's time to take ${medicine.name} (${medicine.dosage}). Follow your prescribed instructions.`,
      type: "Medicine",
      reminderKey,
      relatedId: medicine._id,
      scheduledFor: DateTime.fromFormat(
        `${today} ${currentTime}`,
        "yyyy-MM-dd HH:mm",
        { zone: timezone }
      ).toJSDate(),
    });
  }
}

async function checkAppointmentReminders(now, timezone) {
  const appointments = await Appointment.find({
    status: "Upcoming",
  }).lean();

  const reminderIntervals = [
    { hours: 24, label: "24-hour" },
    { hours: 1, label: "1-hour" },
  ];

  for (const appointment of appointments) {
    if (!appointment.appointmentDate || !appointment.appointmentTime) {
      continue;
    }

    const appointmentDate = DateTime
      .fromJSDate(appointment.appointmentDate, { zone: "utc" })
      .toISODate();

    const appointmentAt = DateTime.fromFormat(
      `${appointmentDate} ${appointment.appointmentTime}`,
      "yyyy-MM-dd HH:mm",
      { zone: timezone }
    );

    if (!appointmentAt.isValid || appointmentAt <= now) continue;

    for (const interval of reminderIntervals) {
      const reminderAt = appointmentAt.minus({
        hours: interval.hours,
      });

      // Allow a two-minute window in case the scheduler
      // starts slightly late.
      const isDue =
        now >= reminderAt &&
        now < reminderAt.plus({ minutes: 2 });

      if (!isDue) continue;

      const reminderKey =
        `appointment:${appointment._id}:${interval.label}`;

      await createReminder({
        userId: appointment.user,
        title: "Upcoming Appointment",
        message: `Your appointment with ${appointment.doctorName} at ${appointment.hospital} is in ${interval.hours === 24 ? "24 hours" : "1 hour"}.`,
        type: "Appointment",
        reminderKey,
        relatedId: appointment._id,
        scheduledFor: reminderAt.toJSDate(),
      });
    }
  }
}

export async function runReminderChecks() {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  const timezone = getAppTimezone();
  const now = DateTime.now().setZone(timezone);

  try {
    await checkMedicineReminders(now, timezone);
    await checkAppointmentReminders(now, timezone);
  } catch (error) {
    console.error(
      "MediVault reminder scheduler error:",
      error.message
    );
  }
}

export function startReminderScheduler() {
  if (scheduledTask) return;

  const timezone = getAppTimezone();

  console.log(
    `MediVault reminder scheduler started (${timezone})`
  );

  scheduledTask = cron.schedule(
    "* * * * *",
    () => {
      runReminderChecks();
    },
    {
      timezone,
    }
  );

  // Also check immediately when the backend starts.
  runReminderChecks();
}

export function stopReminderScheduler() {
  if (!scheduledTask) return;

  scheduledTask.stop();
  scheduledTask = null;
}
