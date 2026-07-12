const authService = require("../services/authService");

function requireAuth(req, res, next) {
  const bearerHeader = req.headers.authorization;
  const cookieToken = req.cookies?.token;
  let token = null;

  if (bearerHeader && bearerHeader.startsWith("Bearer ")) {
    token = bearerHeader.slice("Bearer ".length).trim();
  } else if (cookieToken) {
    token = cookieToken;
  }

  if (!token) {
    return res.status(401).json({ error: "Missing or invalid token" });
  }

  try {
    const payload = authService.verifyToken(token);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = { requireAuth };
