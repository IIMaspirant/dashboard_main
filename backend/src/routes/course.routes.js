import express from "express";
import { getAllCourses, getCourseById, saveCourse, deleteCourse } from "../controllers/course.controller.js";

const router = express.Router();

router.get("/", getAllCourses);
router.get("/:id", getCourseById);
router.post("/", saveCourse);
router.delete("/:id", deleteCourse);

export default router;
