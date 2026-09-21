import Setting from "../models/setting.model.js";
import Activity from "../models/activity.model.js";

const DEFAULT_COUNTER = {
  targetDate: "2026-11-29T08:30:00+05:30",
  examName: "CAT 2026",
};

export async function getCounterSetting(req, res) {
  try {
    const setting = await Setting.findOne({ key: "cat_counter" });
    if (!setting || !setting.value) {
      return res.status(200).json(DEFAULT_COUNTER);
    }
    res.status(200).json({
      targetDate: setting.value.targetDate || DEFAULT_COUNTER.targetDate,
      examName: setting.value.examName || DEFAULT_COUNTER.examName,
      updatedAt: setting.updatedAt,
    });
  } catch (err) {
    console.error("Error fetching counter setting:", err);
    res.status(200).json(DEFAULT_COUNTER);
  }
}

export async function updateCounterSetting(req, res) {
  try {
    const { targetDate, examName } = req.body || {};

    if (!targetDate) {
      return res.status(400).json({ message: "targetDate is required" });
    }

    const parsed = new Date(targetDate);
    if (isNaN(parsed.getTime())) {
      return res.status(400).json({ message: "Invalid date format for targetDate" });
    }

    const value = {
      targetDate: parsed.toISOString(),
      examName: (examName || "CAT 2026 Examination").trim(),
    };

    const setting = await Setting.findOneAndUpdate(
      { key: "cat_counter" },
      { key: "cat_counter", value },
      { upsert: true, returnDocument: "after" }
    );

    // Record activity
    await Activity.create({
      user: (req.user && req.user.username) || "Admin",
      action: `Updated platform CAT countdown target to ${parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
      status: "Approved",
      time: "Just Now",
    });

    res.status(200).json({
      message: "Countdown counter updated successfully!",
      targetDate: value.targetDate,
      examName: value.examName,
    });
  } catch (err) {
    console.error("Error updating counter setting:", err);
    res.status(500).json({ message: "Failed to update counter setting", error: err.message });
  }
}
