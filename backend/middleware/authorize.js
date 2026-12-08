// Usage: authorize('agent') or authorize('agent', 'admin'). Runs after authGuard.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission for this action' });
  }
  return next();
};

module.exports = authorize;
