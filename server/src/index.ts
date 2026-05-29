import express from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './middleware/errorHandler';
import feedbackRoutes from './routes/feedback';
import surveyRoutes from './routes/surveys';
import analyticsRoutes from './routes/analytics';
import workflowRoutes from './routes/workflows';
import notificationRoutes from './routes/notifications';
import reportRoutes from './routes/reports';
import { startSlaWatcher } from './jobs/slaWatcher';
import { startSocialMonitor } from './jobs/socialMonitor';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/feedback', feedbackRoutes);
app.use('/api/surveys', surveyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

app.use(errorHandler);

startSlaWatcher();
startSocialMonitor();

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});
