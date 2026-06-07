import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import http from 'http';

import { config } from './config';
import { connectDB } from './config/database';
import { initSocket } from './config/socket';

import authRoutes from './routes/auth';
import missionRoutes from './routes/mission';
import transportRoutes from './routes/transport';
import fuelingRoutes from './routes/fueling';
import launchWindowRoutes from './routes/launchWindow';
import emergencyRoutes from './routes/emergency';
import maintenanceRoutes from './routes/maintenance';
import costRoutes from './routes/cost';
import dashboardRoutes from './routes/dashboard';

const app = express();
const server = http.createServer(app);

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

initSocket(server);

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/missions', missionRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/fueling', fuelingRoutes);
app.use('/api/launch-windows', launchWindowRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/cost', costRoutes);
app.use('/api', dashboardRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || '内部服务器错误',
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `路由不存在: ${req.method} ${req.originalUrl}`,
  });
});

export { app, server };
