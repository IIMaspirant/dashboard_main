import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  verified: {
    type: Boolean,
    default: false,
  },
  role: {
    type: String,
    enum: ["student", "admin"],
    default: "student",
  },
  isAdmin: {
    type: Boolean,
    default: false,
  },
  enrolledCourses: [{
    type: String,
  }],
  targetExam: {
    type: String,
    default: "CAT 2026",
  },
  phone: {
    type: String,
    default: "",
  },
  registeredDate: {
    type: String,
    default: () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  },
}, { timestamps: true });

const userModel = mongoose.model("users", userSchema);

export default userModel;