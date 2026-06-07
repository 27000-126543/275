import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';

let io: SocketIOServer | null = null;

export const initSocket = (httpServer: HTTPServer): SocketIOServer => {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('join', (room: string) => {
      socket.join(room);
      console.log('Socket ' + socket.id + ' joined room: ' + room);
    });

    socket.on('leave', (room: string) => {
      socket.leave(room);
      console.log('Socket ' + socket.id + ' left room: ' + room);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
};

export const getIO = (): SocketIOServer => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

export type NotificationLevel = 'info' | 'warning' | 'error' | 'critical';

export interface NotificationData {
  id: string;
  level: NotificationLevel;
  title: string;
  message: string;
  timestamp: Date;
  source?: string;
  taskId?: string;
}

export const sendNotification = (
  rooms: string | string[],
  data: NotificationData
): void => {
  if (!io) return;
  io.to(rooms).emit('notification', data);
};

export const broadcastTaskUpdate = (
  taskType: string,
  data: Record<string, unknown>
): void => {
  if (!io) return;
  const eventName = 'task:' + taskType;
  io.emit(eventName, data);
};
