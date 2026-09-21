import jwt from "jsonwebtoken";
import config from "../config/config.js";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";

export async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    // Verify session in database (checks if manually or automatically revoked)
    if (decoded.sessionId) {
      const session = await Session.findById(decoded.sessionId);
      if (!session || session.revoked) {
        return res.status(401).json({ message: "Session has been revoked or expired" });
      }
      req.session = session;
    } else {
      const activeSession = await Session.findOne({ userId: decoded.id, revoked: false });
      if (!activeSession) {
        return res.status(401).json({ message: "Session has been revoked or expired" });
      }
      req.session = activeSession;
    }

    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);
    return res.status(401).json({ message: "Invalid or expired session token" });
  }
}
