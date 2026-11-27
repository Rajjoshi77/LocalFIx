import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Verify JWT from httpOnly cookie (or Authorization header fallback)
export const protect = async (req, res, next) => {
  try {
    let token = null;
    if (req.cookies?.token) token = req.cookies.token;
    const header = req.headers.authorization;
    if (!token && header?.startsWith("Bearer ")) token = header.split(" ")[1];

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: "User no longer exists" });
    }
    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Account is blocked" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

// Attach user if a valid token is present, but never reject the request.
// Used on public routes where logged-in owners/admins should see more than guests.
export const optionalAuth = async (req, _res, next) => {
  try {
    let token = req.cookies?.token;
    const header = req.headers.authorization;
    if (!token && header?.startsWith("Bearer ")) token = header.split(" ")[1];
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && !user.isBlocked) req.user = user;
    }
  } catch {
    // Invalid/expired token -> stay anonymous, request continues
  }
  next();
};

// Restrict route to specific roles
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Role '${req.user.role}' is not allowed to access this resource`,
    });
  }
  next();
};
