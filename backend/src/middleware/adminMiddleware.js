export function requireAdmin(req, res, next) {
  // Only enforce if explicitly enabled
  if (process.env.ENABLE_MOD_ROLES === 'true') {
    const user = req.user;
    const isAdmin = user && (user.role === 'admin' || (process.env.ADMIN_USER_IDS || '').split(',').includes(user.sub));
    if (!isAdmin) {
      const err = new Error('Forbidden');
      err.status = 403;
      return next(err);
    }
  }
  return next();
}