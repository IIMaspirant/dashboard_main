import Activity from "../models/activity.model.js";

// Get live activity log from MongoDB
export async function getActivities(req, res) {
  try {
    const activities = await Activity.find().sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ activities });
  } catch (err) {
    console.error("Error fetching activities:", err);
    res.status(500).json({ message: "Failed to fetch activities", error: err.message });
  }
}

// Create a new activity log
export async function createActivity(req, res) {
  try {
    const { user, action, status } = req.body;
    const activity = await Activity.create({
      user: user || "System",
      action,
      status: status || "Approved",
      time: "Just Now",
    });
    res.status(201).json({ activity });
  } catch (err) {
    console.error("Error creating activity:", err);
    res.status(500).json({ message: "Failed to create activity", error: err.message });
  }
}
