import Course from "../models/course.model.js";

// Get all courses from MongoDB
export async function getAllCourses(req, res) {
  try {
    const courses = await Course.find().sort({ createdAt: 1 });
    res.status(200).json({ courses });
  } catch (err) {
    console.error("Error fetching courses:", err);
    res.status(500).json({ message: "Failed to fetch courses", error: err.message });
  }
}

// Get single course by ID
export async function getCourseById(req, res) {
  try {
    const course = await Course.findOne({ id: req.params.id });
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }
    res.status(200).json({ course });
  } catch (err) {
    console.error("Error fetching course:", err);
    res.status(500).json({ message: "Failed to fetch course", error: err.message });
  }
}

// Create or update a course (Admin)
export async function saveCourse(req, res) {
  try {
    const courseData = req.body;
    if (!courseData.id || !courseData.title) {
      return res.status(400).json({ message: "Course id and title are required" });
    }

    const course = await Course.findOneAndUpdate(
      { id: courseData.id },
      courseData,
      { new: true, upsert: true }
    );

    res.status(200).json({ message: "Course saved successfully", course });
  } catch (err) {
    console.error("Error saving course:", err);
    res.status(500).json({ message: "Failed to save course", error: err.message });
  }
}

// Delete a course (Admin)
export async function deleteCourse(req, res) {
  try {
    const course = await Course.findOneAndDelete({ id: req.params.id });
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }
    res.status(200).json({ message: "Course deleted successfully" });
  } catch (err) {
    console.error("Error deleting course:", err);
    res.status(500).json({ message: "Failed to delete course", error: err.message });
  }
}
