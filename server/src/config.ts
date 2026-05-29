export const config = {
  port: parseInt(process.env.PORT || '3001'),
  adminToken: process.env.ADMIN_TOKEN || 'admin-secret',
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
};
