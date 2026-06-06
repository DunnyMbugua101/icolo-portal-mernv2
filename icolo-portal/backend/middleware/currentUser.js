import User from "../models/User.js";

/**
 * STEP 1 stand-in for authentication.
 * The frontend sends the selected user's id in the "x-user-id" header.
 * In the auth step this gets replaced by JWT verification.
 */
export async function currentUser(req, res, next) {
  const id = req.header("x-user-id");
  if (id) {
    try {
      req.user = await User.findById(id);
    } catch {
      req.user = null;
    }
  }
  next();
}

// Use on routes that require *someone* to be acting.
export function requireUser(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "No acting user. Select a user first." });
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin only." });
  }
  next();
}
