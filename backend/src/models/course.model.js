import mongoose from "mongoose";

const courseSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  priceLabel: {
    type: String,
    default: "",
  },
  originalPrice: {
    type: String,
    default: "",
  },
  instructor: {
    type: String,
    default: "IIM Faculty",
  },
  instructorTitle: {
    type: String,
    default: "CAT Mentor",
  },
  duration: {
    type: String,
    default: "12 Weeks",
  },
  modulesCount: {
    type: String,
    default: "",
  },
  tag: {
    type: String,
    default: "",
  },
  enrolledCount: {
    type: Number,
    default: 0,
  },
  rating: {
    type: String,
    default: "4.9",
  },
  description: {
    type: String,
    default: "",
  },
  bullets: [{
    type: String,
  }],
  curriculum: [mongoose.Schema.Types.Mixed],
  sections: [mongoose.Schema.Types.Mixed],
  image: {
    type: String,
    default: "/logo.png",
  },
}, { timestamps: true });

const Course = mongoose.model("Course", courseSchema);

export default Course;
