// Mock auth middleware to accept requests and attach a fake user for tests
jest.mock('../src/middleware/authMiddleware.js', () => ({
  requireAuth: (req, res, next) => {
    req.user = { sub: 'test-user', email: 'test@example.com' };
    next();
  }
}));

// Mock DB to a minimal stub to avoid requiring DATABASE_URL in tests
jest.mock('../src/db/db.js', () => {
  const stub = {
    select: () => ({ from: () => ({ where: () => ({ limit: () => ({ offset: () => [] }) }) }) }),
    insert: () => ({ values: () => ({ returning: async () => [] }) }),
    update: () => ({ set: () => ({ where: async () => [] }) }),
    delete: () => ({ where: async () => true }),
    execute: async () => ({ rows: [] }),
  };
  return stub;
});
