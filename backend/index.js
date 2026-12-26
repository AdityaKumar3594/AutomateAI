import 'dotenv/config';
import express from 'express';
import connectDB from './config/db.js';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth.routes.js';
import agentRouter from './routes/agent.routes.js';
import chatRouter from './routes/chat.route.js';
import integrationRouter from './routes/integration.routes.js';
import activityRouter from './routes/activity.routes.js';


const app = express();

const PORT = process.env.PORT || 8000;

app.use(express.json({ limit: "15mb" }));
app.use(cors(
    {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true //to allow cookies to be sent in cross-origin requests

    }
));

app.use(cookieParser());

app.use("/api/auth",authRouter);
app.use("/api/agent", agentRouter);
app.use("/api/chat", chatRouter);
app.use("/api/integrations", integrationRouter);
app.use("/api/activity", activityRouter);

app.listen(PORT, () => {
    connectDB();
    console.log(`Server is running on port ${PORT}`);
});

