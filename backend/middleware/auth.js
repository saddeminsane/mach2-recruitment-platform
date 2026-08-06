const { verifyToken } = require('../utils/token');

/**
 * Verifies the Authorization: Bearer <token> header.
 * On success attaches req.user = { id, role }.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded; // { id, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Use after requireAuth. Restricts route to specific roles.
 * Example: requireRole('client', 'recruiter')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role' });
    }
    next();
  };
}

/**
 * Like requireAuth, but doesn't fail if there's no token —
 * just leaves req.user undefined. Used for guest-friendly routes
 * (e.g. applying to a job without an account).
 */
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) return next();

  try {
    req.user = verifyToken(token);
  } catch (err) {
    // invalid/expired token — just proceed as a guest
  }
  next();
}

module.exports = { requireAuth, requireRole, optionalAuth };
