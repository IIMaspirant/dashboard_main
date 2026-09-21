import express from "express";
import { getEvents, rsvpEvent, createEvent, deleteEvent } from "../controllers/event.controller.js";

const router = express.Router();

router.get("/", getEvents);
router.post("/rsvp", rsvpEvent);
router.post("/", createEvent);
router.delete("/:id", deleteEvent);

export default router;
