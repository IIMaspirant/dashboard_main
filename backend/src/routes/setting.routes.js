import express from "express";
import { getCounterSetting, updateCounterSetting } from "../controllers/setting.controller.js";

const router = express.Router();

router.get("/counter", getCounterSetting);
router.post("/counter", updateCounterSetting);

export default router;
