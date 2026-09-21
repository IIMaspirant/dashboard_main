import Event from "../models/event.model.js";
import Activity from "../models/activity.model.js";

// Initial seed data if collection is empty
const INITIAL_EVENTS = [
  {
    title: "IIM Ahmedabad AMA: Decoding 99.8%ile in VARC Without Literature Background",
    type: "alumni",
    date: "2026-10-18",
    time: "19:00 - 20:30 IST",
    speaker: {
      name: "Rohan Malhotra",
      role: "Associate, McKinsey & Company",
      school: "IIM Ahmedabad",
      batch: "PGP Class of 2022",
      catScore: "99.86%ile (VARC 99.94)",
      avatarInitials: "RM"
    },
    description: "Deep dive into active passage scanning, option elimination heuristics, and tackling dense philosophical/abstract RC passages.",
    category: "Strategy & AMA",
    status: "Upcoming",
    rsvps: ["ayushhmishra17@gmail.com"],
    meetLink: "https://meet.google.com/iim-varc-ama",
    recordingUrl: ""
  },
  {
    title: "IIM Bangalore Masterclass: Cracking Complex LRDI Caselets Under 12 Mins",
    type: "alumni",
    date: "2026-10-22",
    time: "20:00 - 21:30 IST",
    speaker: {
      name: "Sneha Krishnan",
      role: "Product Manager, Google",
      school: "IIM Bangalore",
      batch: "PGP Class of 2023",
      catScore: "99.72%ile (LRDI 99.98)",
      avatarInitials: "SK"
    },
    description: "Framework for rapid set selection during the initial 5-minute scan. How to identify trap sets and maximize 3-set accuracy.",
    category: "LRDI Masterclass",
    status: "Upcoming",
    rsvps: [],
    meetLink: "https://meet.google.com/iim-lrdi-mastery",
    recordingUrl: ""
  },
  {
    title: "IIM Calcutta Quant Sprint: 100%ile Arithmetic & Modern Math Shortcuts",
    type: "alumni",
    date: "2026-10-27",
    time: "18:30 - 20:00 IST",
    speaker: {
      name: "Aditya Verma",
      role: "Investment Banking Analyst, Goldman Sachs",
      school: "IIM Calcutta",
      batch: "PGP Class of 2021",
      catScore: "99.95%ile (QA 100%ile)",
      avatarInitials: "AV"
    },
    description: "Mental math shortcuts, smart variable substitution, and geometry diagramming techniques for maximum speed in CAT Quant.",
    category: "Quant Workshop",
    status: "Upcoming",
    rsvps: [],
    meetLink: "https://meet.google.com/iim-quant-sprint",
    recordingUrl: ""
  },
  {
    title: "IIM Lucknow & Kozhikode: Complete GD-PI Strategy & WAT SOP Blueprint",
    type: "alumni",
    date: "2026-11-03",
    time: "17:00 - 18:30 IST",
    speaker: {
      name: "Pooja Deshmukh",
      role: "Management Consultant, Bain & Co.",
      school: "IIM Lucknow",
      batch: "PGP Class of 2023",
      catScore: "99.45%ile (Calls: A, B, C, L, K)",
      avatarInitials: "PD"
    },
    description: "What interview panels at BLACKI IIMs actually evaluate. Crafting compelling stories for academic gaps, non-engineer backgrounds, and work-ex.",
    category: "GD-PI & Admissions",
    status: "Upcoming",
    rsvps: [],
    meetLink: "https://meet.google.com/iim-gdpi-blueprint",
    recordingUrl: ""
  },
  {
    title: "National Diagnostic All-India Mock CAT 01 Window Closes",
    type: "deadline",
    date: "2026-10-25",
    time: "23:59 IST",
    speaker: {
      name: "Chief Academic Team",
      role: "National Mock Panel",
      school: "IIMaspirant Academic Board",
      batch: "National Assessment",
      catScore: "AIR Benchmark",
      avatarInitials: "CAT"
    },
    description: "Final deadline to submit AIMCAT 01 to receive official all-India rank percentiles and detailed psychometric analysis.",
    category: "Mock Assessment",
    status: "Upcoming",
    rsvps: [],
    meetLink: "",
    recordingUrl: ""
  },
  {
    title: "CAT 2026 Official Admit Card Download Checkpoint",
    type: "checkpoint",
    date: "2026-11-05",
    time: "10:00 IST",
    speaker: {
      name: "IIM Convenor Advisory",
      role: "National Examination Portal",
      school: "IIM Calcutta (Convenor)",
      batch: "CAT 2026",
      catScore: "Exam Portal",
      avatarInitials: "IIM"
    },
    description: "Official download window opens for CAT 2026 exam center slot allocations and admit cards on iimcat.ac.in.",
    category: "Official Milestone",
    status: "Upcoming",
    rsvps: [],
    meetLink: "https://iimcat.ac.in",
    recordingUrl: ""
  },
  {
    title: "D-Day: CAT 2026 All-India Computer Based Test",
    type: "checkpoint",
    date: "2026-11-29",
    time: "08:30 - 18:30 IST (Slots 1, 2, 3)",
    speaker: {
      name: "IIMaspirant War Room",
      role: "Live Sectional Exam Analysis",
      school: "IIM Alumni Faculty",
      batch: "2026",
      catScore: "Official Test Day",
      avatarInitials: "D-DAY"
    },
    description: "Official examination day for CAT 2026 across 170+ cities. Morning, afternoon, and evening slot live difficulty impressions.",
    category: "Official Exam",
    status: "Upcoming",
    rsvps: [],
    meetLink: "",
    recordingUrl: ""
  }
];

// Fetch all events with optional type filtering
export async function getEvents(req, res) {
  try {
    const count = await Event.countDocuments();
    if (count === 0) {
      console.log("Seeding initial events & alumni sessions into MongoDB...");
      await Event.insertMany(INITIAL_EVENTS);
    }

    const { type } = req.query;
    const filter = type && type !== "all" ? { type } : {};
    const events = await Event.find(filter).sort({ date: 1, createdAt: 1 });

    const normalizedEvents = events.map(e => {
      const doc = e.toObject ? e.toObject() : { ...e };
      if (typeof doc.date === 'string' && doc.date.includes('2024')) {
        doc.date = doc.date.replace(/2024/g, '2026');
      }
      if (typeof doc.title === 'string' && doc.title.includes('2024')) {
        doc.title = doc.title.replace(/2024/g, '2026');
      }
      return doc;
    });

    res.status(200).json({ events: normalizedEvents });
  } catch (err) {
    console.error("Error fetching events:", err);
    res.status(500).json({ message: "Failed to fetch events", error: err.message });
  }
}

// RSVP toggle for an event
export async function rsvpEvent(req, res) {
  try {
    const { eventId, email } = req.body;
    if (!eventId || !email) {
      return res.status(400).json({ message: "Event ID and user email are required" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const isAlreadyRsvpd = event.rsvps.includes(cleanEmail);
    if (isAlreadyRsvpd) {
      event.rsvps = event.rsvps.filter(e => e !== cleanEmail);
    } else {
      event.rsvps.push(cleanEmail);
      // Log activity
      await Activity.create({
        user: cleanEmail,
        action: `RSVP'd for "${event.title}"`,
        status: "Approved",
        time: "Just Now"
      });
    }

    await event.save();

    res.status(200).json({
      message: isAlreadyRsvpd ? "RSVP cancelled" : "Seat reserved successfully! Check your dashboard calendar.",
      isRsvpd: !isAlreadyRsvpd,
      event
    });
  } catch (err) {
    console.error("Error updating RSVP:", err);
    res.status(500).json({ message: "Failed to process RSVP", error: err.message });
  }
}

// Admin create new event
export async function createEvent(req, res) {
  try {
    const { title, type, date, time, speaker, description, category, meetLink } = req.body;
    if (!title || !date) {
      return res.status(400).json({ message: "Title and date are required" });
    }

    const newEvent = await Event.create({
      title,
      type: type || "alumni",
      date,
      time: time || "19:00 IST",
      speaker: speaker || {},
      description: description || "",
      category: category || "Session",
      meetLink: meetLink || "",
      status: "Upcoming",
      rsvps: []
    });

    await Activity.create({
      user: req.user?.username || "Admin Hub",
      action: `Scheduled new ${type || "alumni"} event: "${title}"`,
      status: "Approved",
      time: "Just Now"
    });

    res.status(201).json({
      message: "Event scheduled successfully",
      event: newEvent
    });
  } catch (err) {
    console.error("Error creating event:", err);
    res.status(500).json({ message: "Failed to create event", error: err.message });
  }
}

// Admin delete event
export async function deleteEvent(req, res) {
  try {
    const { id } = req.params;
    const deleted = await Event.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Event not found" });
    }

    await Activity.create({
      user: req.user?.username || "Admin",
      action: `Removed ${deleted.type || "calendar"} item: "${deleted.title}"`,
      status: "Approved",
      time: "Just Now"
    });

    res.status(200).json({
      message: "Event removed successfully",
      deleted: true
    });
  } catch (err) {
    console.error("Error deleting event:", err);
    res.status(500).json({ message: "Failed to delete event", error: err.message });
  }
}

