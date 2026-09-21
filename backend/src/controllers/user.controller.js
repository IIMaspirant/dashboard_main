import User from "../models/user.model.js";
import Course from "../models/course.model.js";
import Attempt from "../models/attempt.model.js";
import Activity from "../models/activity.model.js";
import crypto from "crypto";
import mongoose from "mongoose";

// Enroll authenticated user into a course
export async function enrollCourse(req, res) {
  try {
    const { courseId, courseTitle, cohort, phone } = req.body;
    const user = req.user;

    if (!courseTitle) {
      return res.status(400).json({ message: "Course title is required for enrollment" });
    }

    // Check if already enrolled
    const alreadyEnrolled = user.enrolledCourses && user.enrolledCourses.includes(courseTitle);
    if (!alreadyEnrolled) {
      if (!user.enrolledCourses) user.enrolledCourses = [];
      user.enrolledCourses.push(courseTitle);
      if (phone) user.phone = phone;
      if (cohort) user.targetExam = cohort;
      await user.save();

      // Increment course enrolled count if found
      if (courseId) {
        await Course.findOneAndUpdate(
          { id: courseId },
          { $inc: { enrolledCount: 1 } }
        );
      }

      // Record activity
      await Activity.create({
        user: user.username,
        action: `Enrolled in curriculum package "${courseTitle}" (${cohort || 'CAT 2026'})`,
        status: "Approved",
        time: "Just Now",
      });
    }

    res.status(200).json({
      message: "Successfully enrolled in course",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        enrolledCourses: user.enrolledCourses,
        targetExam: user.targetExam,
        phone: user.phone,
        registeredDate: user.registeredDate,
      },
    });
  } catch (err) {
    console.error("Error in enrollCourse:", err);
    res.status(500).json({ message: "Failed to enroll in course", error: err.message });
  }
}

// Record a mock test attempt in MongoDB
export async function recordAttempt(req, res) {
  try {
    const user = req.user;
    const {
      mockId,
      testTitle,
      score,
      maxScore,
      correctCount,
      incorrectCount,
      unattemptedCount,
      accuracy,
      percentile,
      analysis,
      date,
    } = req.body;

    if (!mockId || !testTitle) {
      return res.status(400).json({ message: "Mock ID and Test Title are required" });
    }

    const attempt = await Attempt.create({
      userId: user._id,
      userEmail: user.email,
      mockId,
      testTitle,
      score: score || 0,
      maxScore: maxScore || 198,
      correctCount: correctCount || 0,
      incorrectCount: incorrectCount || 0,
      unattemptedCount: unattemptedCount || 0,
      accuracy: accuracy || 0,
      percentile: percentile || 0,
      analysis: analysis || {},
      date: date || new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    });

    // Record activity
    await Activity.create({
      user: user.username,
      action: `Submitted Mock "${testTitle}" (Score: ${score || 0}/${maxScore || 198}, ${percentile || 0}%ile)`,
      status: "Approved",
      time: "Just Now",
    });

    res.status(201).json({
      message: "Test attempt recorded successfully",
      attempt,
    });
  } catch (err) {
    console.error("Error in recordAttempt:", err);
    res.status(500).json({ message: "Failed to record attempt", error: err.message });
  }
}

// Get all mock test attempts for the authenticated user
export async function getUserAttempts(req, res) {
  try {
    const user = req.user;
    const attempts = await Attempt.find({ userId: user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      message: "Attempts retrieved successfully",
      attempts,
    });
  } catch (err) {
    console.error("Error in getUserAttempts:", err);
    res.status(500).json({ message: "Failed to fetch user attempts", error: err.message });
  }
}

// Get user full profile
export async function getUserProfile(req, res) {
  try {
    const user = req.user;
    const attempts = await Attempt.find({ userId: user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        enrolledCourses: user.enrolledCourses || [],
        targetExam: (user.targetExam || "CAT 2026").replace(/2024/g, "2026"),
        phone: user.phone || "",
        registeredDate: user.registeredDate || "N/A",
      },
      attempts,
    });
  } catch (err) {
    console.error("Error in getUserProfile:", err);
    res.status(500).json({ message: "Failed to fetch profile", error: err.message });
  }
}

// Get all registered students from MongoDB
export async function getAllStudents(req, res) {
  try {
    const users = await User.find({}, "-password").sort({ createdAt: -1 });
    const students = users.map(u => ({
      id: `STU-${u._id.toString().slice(-6)}`,
      name: u.username,
      email: u.email,
      avatarInitials: (u.username || "ST").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "ST",
      targetExam: (u.targetExam || "CAT 2026").replace(/2024/g, "2026"),
      enrolledCourses: u.enrolledCourses || [],
      status: u.verified ? "Active" : "Pending",
      verified: Boolean(u.verified),
      role: u.role || "student",
      isAdmin: Boolean(u.isAdmin || u.role === "admin"),
      registeredDate: u.registeredDate || (u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : "Recently")
    }));
    res.status(200).json({ students });
  } catch (err) {
    console.error("Error fetching students:", err);
    res.status(500).json({ message: "Failed to fetch students", error: err.message });
  }
}

// Admin: create student directly in MongoDB
export async function createStudent(req, res) {
  try {
    const { name, email, targetExam, status } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "Student already registered with this email" });
    }

    const newStudent = await User.create({
      username: name.trim(),
      email: email.trim().toLowerCase(),
      password: crypto.createHash("sha256").update("password123").digest("hex"),
      verified: status === "Active",
      targetExam: targetExam || "CAT 2026",
      enrolledCourses: [],
      role: "student",
    });

    res.status(201).json({
      message: "Student created successfully",
      student: {
        id: `STU-${newStudent._id.toString().slice(-6)}`,
        name: newStudent.username,
        email: newStudent.email,
        avatarInitials: (newStudent.username || "ST").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
        targetExam: newStudent.targetExam,
        enrolledCourses: [],
        status: newStudent.verified ? "Active" : "Pending",
        role: "student",
        registeredDate: newStudent.registeredDate,
      }
    });
  } catch (err) {
    console.error("Error creating student:", err);
    res.status(500).json({ message: "Failed to create student", error: err.message });
  }
}

// Admin: delete student from MongoDB
export async function deleteStudent(req, res) {
  try {
    const { id } = req.params;
    let query = null;
    if (id.startsWith("STU-")) {
      const suffix = id.replace("STU-", "");
      const users = await User.find();
      const matched = users.find(u => u._id.toString().slice(-6) === suffix || u._id.toString() === id);
      if (matched) {
        query = { _id: matched._id };
      }
    } else if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    }
    
    if (!query) {
      query = { email: id.trim().toLowerCase() };
    }

    const deleted = await User.findOneAndDelete(query);
    res.status(200).json({ message: "Student record removed successfully", deleted: Boolean(deleted) });
  } catch (err) {
    console.error("Error deleting student:", err);
    res.status(500).json({ message: "Failed to delete student", error: err.message });
  }
}

// Admin: approve student registration in MongoDB
export async function approveStudent(req, res) {
  try {
    const { id } = req.params;
    let query = null;
    if (id.startsWith("STU-")) {
      const suffix = id.replace("STU-", "");
      const users = await User.find();
      const matched = users.find(u => u._id.toString().slice(-6) === suffix || u._id.toString() === id);
      if (matched) {
        query = { _id: matched._id };
      }
    } else if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    }
    
    if (!query) {
      query = { email: id.trim().toLowerCase() };
    }

    const shouldVerify = req.body && typeof req.body.verified === 'boolean' ? req.body.verified : true;

    const user = await User.findOneAndUpdate(
      query,
      { verified: shouldVerify },
      { returnDocument: "after", select: "-password" }
    );

    if (!user) {
      return res.status(404).json({ message: "Student record not found" });
    }

    await Activity.create({
      user: (req.user && req.user.username) || "Admin Team",
      action: `${shouldVerify ? 'Approved' : 'Revoked'} login access for ${user.username} (${user.email})`,
      status: shouldVerify ? "Approved" : "Pending",
      time: "Just Now",
    });

    res.status(200).json({
      message: shouldVerify 
        ? `Successfully approved login for ${user.username}!` 
        : `Login approval revoked for ${user.username}.`,
      student: {
        id: `STU-${user._id.toString().slice(-6)}`,
        name: user.username,
        email: user.email,
        status: shouldVerify ? "Active" : "Pending",
        verified: shouldVerify,
      }
    });
  } catch (err) {
    console.error("Error updating student approval:", err);
    res.status(500).json({ message: "Failed to update student approval", error: err.message });
  }
}

// Admin: assign or update courses granted to a student in MongoDB
export async function assignStudentCourses(req, res) {
  try {
    const { id } = req.params;
    let { enrolledCourses } = req.body;

    if (!Array.isArray(enrolledCourses)) {
      enrolledCourses = enrolledCourses ? [enrolledCourses] : [];
    }

    // Smart identifier lookup (matches STU-xxxx, ObjectId, or email)
    let query = null;
    if (id.startsWith("STU-")) {
      const suffix = id.replace("STU-", "");
      const users = await User.find();
      const matched = users.find(u => u._id.toString().slice(-6) === suffix || u._id.toString() === id);
      if (matched) {
        query = { _id: matched._id };
      }
    } else if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    }
    
    if (!query) {
      query = { email: id.trim().toLowerCase() };
    }

    const user = await User.findOneAndUpdate(
      query,
      { enrolledCourses },
      { returnDocument: "after", select: "-password" }
    );

    if (!user) {
      return res.status(404).json({ message: "Student record not found in database" });
    }

    // Record activity
    const operator = (req.user && req.user.username) || "Admin Team";
    const courseSummary = enrolledCourses.length > 0 
      ? enrolledCourses.join(", ")
      : "Revoked all course access";

    await Activity.create({
      user: operator,
      action: `Assigned courses to ${user.username} (${user.email}): ${courseSummary}`,
      status: "Approved",
      time: "Just Now",
    });

    res.status(200).json({
      message: `Updated courses for ${user.username} successfully!`,
      student: {
        id: `STU-${user._id.toString().slice(-6)}`,
        name: user.username,
        email: user.email,
        avatarInitials: (user.username || "ST").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
        targetExam: (user.targetExam || "CAT 2026").replace(/2024/g, "2026"),
        enrolledCourses: user.enrolledCourses || [],
        status: user.verified ? "Active" : "Pending",
        verified: Boolean(user.verified),
        role: user.role || "student",
        registeredDate: user.registeredDate,
      }
    });
  } catch (err) {
    console.error("Error assigning courses to student:", err);
    res.status(500).json({ message: "Failed to update assigned courses", error: err.message });
  }
}

// Promote or demote user to/from Admin directly in MongoDB
export async function makeUserAdmin(req, res) {
  try {
    const { email, makeAdmin = true } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required to update privileges" });
    }

    const shouldMakeAdmin = makeAdmin === true || makeAdmin === "true" || makeAdmin === "admin";
    const user = await User.findOneAndUpdate(
      { email: email.trim().toLowerCase() },
      { 
        role: shouldMakeAdmin ? "admin" : "student", 
        isAdmin: shouldMakeAdmin 
      },
      { returnDocument: "after", select: "-password" }
    );

    if (!user) {
      return res.status(404).json({ message: `User with email "${email}" not found in database.` });
    }

    // Record activity
    const operator = (req.user && req.user.username) || "Admin Hub";
    await Activity.create({
      user: operator,
      action: shouldMakeAdmin 
        ? `Granted Administrator role to ${user.username} (${user.email})` 
        : `Demoted ${user.username} (${user.email}) to Student`,
      status: "Approved",
      time: "Just Now",
    });

    res.status(200).json({
      message: shouldMakeAdmin 
        ? `Successfully promoted ${user.username} (${user.email}) to Administrator!` 
        : `Administrator privileges removed for ${user.username} (${user.email}).`,
      user: {
        id: user._id,
        name: user.username,
        email: user.email,
        role: user.role,
        isAdmin: user.isAdmin,
      }
    });
  } catch (err) {
    console.error("Error in makeUserAdmin:", err);
    res.status(500).json({ message: "Failed to update admin role", error: err.message });
  }
}

// Get global leaderboard from live MongoDB test attempts and aspirants based on percentage and improvement
export async function getLeaderboard(req, res) {
  try {
    const allUsers = await User.find({}, "username email targetExam createdAt verified").lean();
    const allAttempts = await Attempt.find().sort({ createdAt: 1 }).lean();

    // Group attempts by normalized userEmail
    const attemptsByEmail = {};
    for (const att of allAttempts) {
      const email = (att.userEmail || "").trim().toLowerCase();
      if (email) {
        if (!attemptsByEmail[email]) attemptsByEmail[email] = [];
        attemptsByEmail[email].push(att);
      }
    }

    const leaderboardItems = [];
    const processedEmails = new Set();

    // 1. Process all registered users
    for (const u of allUsers) {
      const email = (u.email || "").trim().toLowerCase();
      processedEmails.add(email);
      const userAttempts = attemptsByEmail[email] || [];
      const count = userAttempts.length;

      if (count > 0) {
        const first = userAttempts[0];
        const latest = userAttempts[count - 1];

        const score = Number(latest.score) || 0;
        const maxScore = Number(latest.maxScore) || 198;
        const percentage = Number(((score / Math.max(1, maxScore)) * 100).toFixed(1));

        const firstScore = Number(first.score) || 0;
        const firstMax = Number(first.maxScore) || 198;
        const firstPercentage = Number(((firstScore / Math.max(1, firstMax)) * 100).toFixed(1));

        const scoreDelta = score - firstScore;
        const deltaPercentage = Number((percentage - firstPercentage).toFixed(1));

        let improvementText = "Baseline";
        let improvementScoreText = "0 pts";
        let improvementRate = 0;

        if (count >= 2) {
          improvementRate = deltaPercentage;
          improvementText = deltaPercentage >= 0 ? `+${deltaPercentage}%` : `${deltaPercentage}%`;
          improvementScoreText = scoreDelta >= 0 ? `+${scoreDelta} pts` : `${scoreDelta} pts`;
        }

        const isUserAdmin = Boolean(u.role === "admin" || u.isAdmin || email === "admin@iimaspirant.in");
        const badge = isUserAdmin ? "Administrator" : "Student";

        leaderboardItems.push({
          name: u.username || email.split("@")[0],
          email,
          targetExam: u.targetExam || "CAT 2026",
          testTitle: latest.testTitle || "All-India Mock",
          score,
          maxScore,
          percentage,
          accuracy: Number(latest.accuracy) || (latest.correctCount ? Math.round((latest.correctCount / Math.max(1, latest.correctCount + latest.incorrectCount)) * 100) : 0),
          percentile: Number(latest.percentile) || 0,
          attemptsCount: count,
          improvementRate,
          improvementText,
          improvementScoreText,
          badge,
          isAdmin: isUserAdmin,
          hasAttempted: true,
          date: latest.date || "Recent",
        });
      } else {
        const isUserAdmin = Boolean(u.role === "admin" || u.isAdmin || email === "admin@iimaspirant.in");
        const badge = isUserAdmin ? "Administrator" : "Student";

        leaderboardItems.push({
          name: u.username || email.split("@")[0],
          email,
          targetExam: u.targetExam || "CAT 2026",
          testTitle: "Diagnostic Baseline",
          score: 0,
          maxScore: 198,
          percentage: 0,
          accuracy: 0,
          percentile: 0,
          attemptsCount: 0,
          improvementRate: 0,
          improvementText: "Pending",
          improvementScoreText: "0 pts",
          badge,
          isAdmin: isUserAdmin,
          hasAttempted: false,
          date: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : "Registered",
        });
      }
    }

    // 2. Include any attempts whose email wasn't in User collection (edge case)
    for (const [email, userAttempts] of Object.entries(attemptsByEmail)) {
      if (!processedEmails.has(email) && userAttempts.length > 0) {
        processedEmails.add(email);
        const count = userAttempts.length;
        const first = userAttempts[0];
        const latest = userAttempts[count - 1];

        const score = Number(latest.score) || 0;
        const maxScore = Number(latest.maxScore) || 198;
        const percentage = Number(((score / Math.max(1, maxScore)) * 100).toFixed(1));
        const firstScore = Number(first.score) || 0;
        const firstPercentage = Number(((firstScore / Math.max(1, Number(first.maxScore) || 198)) * 100).toFixed(1));
        const deltaPercentage = Number((percentage - firstPercentage).toFixed(1));

        leaderboardItems.push({
          name: email.split("@")[0],
          email,
          targetExam: "CAT 2026",
          testTitle: latest.testTitle || "Mock Test",
          score,
          maxScore,
          percentage,
          accuracy: Number(latest.accuracy) || 0,
          percentile: Number(latest.percentile) || 0,
          attemptsCount: count,
          improvementRate: count >= 2 ? deltaPercentage : 0,
          improvementText: count >= 2 ? (deltaPercentage >= 0 ? `+${deltaPercentage}%` : `${deltaPercentage}%`) : "Baseline",
          improvementScoreText: count >= 2 ? `${score - firstScore} pts` : "0 pts",
          badge: email === "admin@iimaspirant.in" ? "Administrator" : "Student",
          isAdmin: email === "admin@iimaspirant.in",
          hasAttempted: true,
          date: latest.date || "Recent",
        });
      }
    }

    // Sort primarily by percentage descending, secondarily by improvementRate descending
    leaderboardItems.sort((a, b) => {
      if (b.percentage !== a.percentage) {
        return b.percentage - a.percentage;
      }
      return b.improvementRate - a.improvementRate;
    });

    // Assign rank 1, 2, 3...
    const leaderboard = leaderboardItems.map((item, idx) => ({
      rank: idx + 1,
      ...item,
    }));

    res.status(200).json({ leaderboard });
  } catch (err) {
    console.error("Error in getLeaderboard:", err);
    res.status(500).json({ message: "Failed to fetch leaderboard", error: err.message });
  }
}


