import './Config/env.config';
import { createApp } from './app';
import { connectDB } from './DB/connection';
import { env } from './Config/env.config';

const startServer = async () => {
  await connectDB();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
