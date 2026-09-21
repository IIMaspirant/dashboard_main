import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import { sendEmail } from "../services/email.service.js";
import {generateOtp, getOtpHtml} from "../utils/otp.util.js";
import otpModel from "../models/otp.model.js";

export async function register(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const isAlreadyRegistered = await User.findOne({
      $or: [{ username }, { email }],
    });
    if (isAlreadyRegistered) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    console.log("Creating user with:", { username, email });

    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    // These were the OTP email generation and sending functionality
    /*
    const otp = generateOtp();
    console.error("=========================================");
    console.error(`Generated OTP for ${email}: ${otp}`);
    console.error("=========================================");
    const htmlContent = getOtpHtml(otp);
    
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    await otpModel.create({
      email,
      userId: newUser._id,
      otpHash,
    });

    // Send email asynchronously in the background so it doesn't block the API response
    sendEmail(email, "Your OTP Code", `Your OTP is: ${otp}`, htmlContent);
    */

    res.status(201).json({
      message: "Registration submitted successfully! Please wait, you will be approved by our team and we will let you know through mail. Till that time, please remember your credentials.",
      user: {   
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        verified: newUser.verified,
      },
    });

  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      message: "Registration failed",
      error: error.message,
    });
  }
}

export async function login(req, res) {
  try {
        console.log("Login req.body:", req.body); // ye add karo
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.verified) {
      return res.status(403).json({ message: "Your account is pending review. Please wait, you will be approved by our team and we will let you know through mail. Till that time, please remember your credentials." });
    }

    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    const isPasswordValid = hashedPassword === user.password;

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const refreshToken = jwt.sign(
      {
        id: user._id,
      },
      config.jwtSecret,
      { expiresIn: "7d" },
    );

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await Session.create({
      userId: user._id,
      refreshTokenHash,
      ip: req.ip,
      userAgent: req.get("User-Agent"),
    });

    const accessToken = jwt.sign(
      {
        id: user._id,
        sessionId: session._id,
      },
      config.jwtSecret,
      { expiresIn: "15m" },
    );

    // Cross-site cookie configuration for separate frontend/backend origins
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    const isUserAdmin = Boolean(user.isAdmin || user.role === 'admin' || user.email === 'admin@iimaspirant.in');

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: isUserAdmin ? 'admin' : (user.role || 'student'),
        isAdmin: isUserAdmin,
        enrolledCourses: user.enrolledCourses || [],
        targetExam: user.targetExam || "CAT 2026",
        phone: user.phone || "",
        registeredDate: user.registeredDate || "N/A",
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
}   

export async function getMe(req, res) {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    // Validate active session in database (checks if manually or automatically revoked)
    if (decoded.sessionId) {
      const session = await Session.findById(decoded.sessionId);
      if (!session || session.revoked) {
        return res.status(401).json({ message: "Session has been revoked or expired" });
      }
    } else {
      const activeSession = await Session.findOne({ userId: decoded.id, revoked: false });
      if (!activeSession) {
        return res.status(401).json({ message: "Session has been revoked or expired" });
      }
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isUserAdmin = Boolean(user.isAdmin || user.role === 'admin' || user.email === 'admin@iimaspirant.in');

    res.status(200).json({
      message: "User fetched successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: isUserAdmin ? 'admin' : (user.role || 'student'),
        isAdmin: isUserAdmin,
        enrolledCourses: user.enrolledCourses || [],
        targetExam: user.targetExam || "CAT 2026",
        phone: user.phone || "",
        registeredDate: user.registeredDate || "N/A",
      },
    });
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired session" });
  }
}

export async function refreshToken(req, res) {
  try {
    const rawToken =
      req.cookies?.refreshToken ||
      req.headers["x-refresh-token"] ||
      req.body?.refreshToken;

    if (!rawToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    const decoded = jwt.verify(rawToken, config.jwtSecret);

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const session = await Session.findOne({
      refreshTokenHash,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({ message: "Invalid or revoked session" });
    }

    const accessToken = jwt.sign(
      {
        id: decoded.id,
        sessionId: session._id,
      },
      config.jwtSecret,
      { expiresIn: "15m" },
    );

    const newRefreshToken = jwt.sign(
      {
        id: decoded.id,
      },
      config.jwtSecret,
      { expiresIn: "7d" },
    );

    const newRefreshTokenHash = crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");

    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      message: "Access token refreshed successfully",
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error("RefreshToken error:", error);
    res.status(401).json({
      message: "Failed to refresh token",
      error: error.message,
    });
  }
}

export async function logout(req, res) {
  try {
    const rawToken =
      req.cookies?.refreshToken ||
      req.headers["x-refresh-token"] ||
      req.body?.refreshToken;

    if (rawToken) {
      const refreshTokenHash = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

      await Session.findOneAndUpdate({ refreshTokenHash }, { revoked: true });
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
    res.status(200).json({ message: "Logout successful" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      message: "Failed to logout",
      error: error.message,
    });
  }
}


// These were the OTP email verification functionality
export async function verifyEmail(req, res) {
    const { email, otp } = req.body
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const otpDoc = await otpModel.findOne({ email, otpHash });
    
    if (!otpDoc) {
        return res.status(400).json({ message: "Invalid OTP" });
    }

    const user = await User.findByIdAndUpdate( otpDoc.userId, { verified: true }, { new: true });
    
    await otpModel.deleteMany({ user : otpDoc.userId});

    res.status(200).json({
        message: "Email verified successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
            verified: user.verified,
        },
    });
}