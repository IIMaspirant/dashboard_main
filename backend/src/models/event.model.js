import mongoose from "mongoose";

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["alumni", "mock", "webinar", "deadline", "checkpoint"],
    default: "alumni",
  },
  date: {
    type: String,
    required: true,
  },
  time: {
    type: String,
    default: "19:00 IST",
  },
  speaker: {
    name: { type: String, default: "" },
    role: { type: String, default: "" },
    school: { type: String, default: "" },
    batch: { type: String, default: "" },
    catScore: { type: String, default: "" },
    avatarInitials: { type: String, default: "" },
  },
  description: {
    type: String,
    default: "",
  },
  category: {
    type: String,
    default: "Masterclass",
  },
  status: {
    type: String,
    enum: ["Upcoming", "Live", "Completed"],
    default: "Upcoming",
  },
  rsvps: [{
    type: String, // Emails of users who RSVP'd
  }],
  meetLink: {
    type: String,
    default: "",
  },
  recordingUrl: {
    type: String,
    default: "",
  },
}, { timestamps: true });

const Event = mongoose.model("Event", eventSchema);

export default Event;
