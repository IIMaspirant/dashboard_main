import mongoose from "mongoose";

const mockSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
  },
  examType: {
    type: String,
    default: "CAT",
  },
  duration: {
    type: Number,
    default: 120,
  },
  totalMarks: {
    type: Number,
    default: 198,
  },
  totalQuestions: {
    type: Number,
    default: 66,
  },
  status: {
    type: String,
    default: "Live",
  },
  sections: [mongoose.Schema.Types.Mixed],
  rules: [{
    type: String,
  }],
  questions: [mongoose.Schema.Types.Mixed],
}, { timestamps: true, strict: false });

const Mock = mongoose.model("Mock", mockSchema);

export default Mock;
