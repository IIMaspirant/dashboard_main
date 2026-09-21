import mongoose from "mongoose";

const attemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "users",
    required: true,
  },
  userEmail: {
    type: String,
    required: true,
  },
  mockId: {
    type: String,
    required: true,
  },
  testTitle: {
    type: String,
    required: true,
  },
  score: {
    type: Number,
    default: 0,
  },
  maxScore: {
    type: Number,
    default: 198,
  },
  correctCount: {
    type: Number,
    default: 0,
  },
  incorrectCount: {
    type: Number,
    default: 0,
  },
  unattemptedCount: {
    type: Number,
    default: 0,
  },
  accuracy: {
    type: Number,
    default: 0,
  },
  percentile: {
    type: Number,
    default: 0,
  },
  analysis: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  date: {
    type: String,
    default: () => new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }),
  },
}, { timestamps: true });

const Attempt = mongoose.model("Attempt", attemptSchema);

export default Attempt;
