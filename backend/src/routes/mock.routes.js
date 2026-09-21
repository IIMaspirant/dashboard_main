import express from "express";
import { getAllMocks, getMockById, saveMock, deleteMock } from "../controllers/mock.controller.js";

const router = express.Router();

router.get("/", getAllMocks);
router.get("/:id", getMockById);
router.post("/", saveMock);
router.delete("/:id", deleteMock);

export default router;
