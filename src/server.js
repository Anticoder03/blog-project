import app from './app.js';
import { connectDB } from './config/db.js';
import { config, isProduction } from './config/env.js';

if (
  isProduction &&
  config.jwtSecret === 'development-only-secret-change-me'
) {
  console.warn('WARNING: Set a strong JWT_SECRET before running in production.');
}

try {
  await connectDB();
  app.listen(config.port, () => {
    console.info(`Server listening on http://localhost:${config.port}/api/v1`);
  });
} catch (error) {
  console.error('Failed to start server:', error.message);
  process.exit(1);
}
