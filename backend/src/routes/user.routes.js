import express from "express";
import { 
  enrollCourse, 
  recordAttempt, 
  getUserAttempts, 
  getUserProfile,
  getAllStudents,
  createStudent,
  deleteStudent,
  approveStudent,
  assignStudentCourses,
  makeUserAdmin,
  getLeaderboard
} from "../controllers/user.controller.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Allow fetching, adding, approving, deleting student records and assigning courses
router.get("/students", getAllStudents);
router.post("/students", createStudent);
router.post("/students/:id/approve", approveStudent);
router.put("/students/:id/courses", assignStudentCourses);
router.post("/students/:id/courses", assignStudentCourses);
router.delete("/students/:id", deleteStudent);

// Admin role updates and Leaderboard
router.post("/make-admin", makeUserAdmin);
router.get("/leaderboard", getLeaderboard);

// Protected routes
router.use(authenticateToken);

router.post("/enroll", enrollCourse);
router.post("/attempt", recordAttempt);
router.get("/attempts", getUserAttempts);
router.get("/profile", getUserProfile);

export default router;
