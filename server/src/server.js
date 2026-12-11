const app = require('./app');
const env = require('./config/env');
const { connectDatabase } = require('./config/db');
const { bootstrapDemoData } = require('./utils/bootstrapDemo.util');

const startServer = async () => {
  try {
    await connectDatabase();
    if (env.nodeEnv !== 'test') {
      await bootstrapDemoData().catch((err) => {
        console.warn('Demo bootstrap skipped:', err.message);
      });
    }
    app.listen(env.port, () => {
      console.log(`Server listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
