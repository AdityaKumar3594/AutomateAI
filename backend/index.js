import 'dotenv/config';
import express from 'express';
import connectDB from './config/db.js';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRouter from './routes/auth.routes.js';
import agentRouter from './routes/agent.routes.js';
import chatRouter from './routes/chat.route.js';
import integrationRouter from './routes/integration.routes.js';
import activityRouter from './routes/activity.routes.js';
import scheduleRouter from './routes/schedule.routes.js';
import { startScheduler } from './utils/scheduleRunner.js';

const app = express();

const PORT = process.env.PORT || 8000;

app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json({ limit: '15mb' }));
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication requests. Please try again later.' },
});

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Rate limit exceeded. Please wait a moment and try again.' },
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.use('/api/auth', authLimiter, authRouter);
app.use('/api/agent', agentRouter);
app.use('/api/chat', chatLimiter, chatRouter);
app.use('/api/integrations', integrationRouter);
app.use('/api/activity', activityRouter);
app.use('/api/schedules', scheduleRouter);

app.listen(PORT, () => {
  connectDB();
  startScheduler();
  console.log(`Server is running on port ${PORT}`);
});
