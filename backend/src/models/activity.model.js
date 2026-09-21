import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  user: {
    type: String,
    required: true,
  },
  action: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    default: "Approved",
  },
  time: {
    type: String,
    default: "Just Now",
  },
}, { timestamps: true });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
