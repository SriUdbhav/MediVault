
import cron from "node-cron";
import { DateTime } from "luxon";

import Medicine from "../models/Medicine.js";
import Appointment from "../models/Appointment.js";
import Notification from "../models/Notification.js";

const APP_TIMEZONE =
  process.env.APP_TIMEZONE || "Asia/Kolkata";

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

async function checkMedicineReminders(now) {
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
        { zone: APP_TIMEZONE }
      ).toJSDate(),
    });
  }
}

async function checkAppointmentReminders(now) {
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
      { zone: APP_TIMEZONE }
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
  const now = DateTime.now().setZone(APP_TIMEZONE);

  try {
    await checkMedicineReminders(now);
    await checkAppointmentReminders(now);
  } catch (error) {
    console.error(
      "MediVault reminder scheduler error:",
      error.message
    );
  }
}

export function startReminderScheduler() {
  if (scheduledTask) return;

  console.log(
    `MediVault reminder scheduler started (${APP_TIMEZONE})`
  );

  scheduledTask = cron.schedule(
    "* * * * *",
    () => {
      runReminderChecks();
    },
    {
      timezone: APP_TIMEZONE,
    }
  );

  // Also check immediately when the backend starts.
  runReminderChecks();
}
