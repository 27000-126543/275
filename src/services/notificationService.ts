import Notification from '../models/Notification';
import { sendNotification as socketSend, NotificationData } from '../config/socket';
import { generateId } from '../utils/helpers';
import { Types } from 'mongoose';

export interface CreateNotificationParams {
  level: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  source: string;
  missionId?: string;
  taskId?: string;
  recipientIds?: string[];
  targetRooms?: string[];
  data?: Record<string, unknown>;
}

export const createNotification = async (params: CreateNotificationParams): Promise<void> => {
  const { level, title, message, source, missionId, taskId, recipientIds = [], targetRooms = [], data } = params;

  const notification = new Notification({
    notificationCode: generateId(),
    level,
    title,
    message,
    source,
    missionId,
    taskId,
    recipients: recipientIds.map((userId) => ({
      userId: new Types.ObjectId(userId),
      read: false,
    })),
    targetRooms,
    data,
  });

  await notification.save();

  const socketData: NotificationData = {
    id: notification._id.toString(),
    level,
    title,
    message,
    timestamp: new Date(),
    source,
    taskId,
  };

  if (targetRooms.length > 0) {
    socketSend(targetRooms, socketData);
  } else {
    socketSend('all', socketData);
  }
};

export const getNotificationsByUser = async (
  userId: string,
  limit: number = 50
): Promise<any[]> => {
  return Notification.find({
    'recipients.userId': new Types.ObjectId(userId),
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

export const markNotificationRead = async (
  notificationId: string,
  userId: string
): Promise<void> => {
  await Notification.updateOne(
    {
      _id: notificationId,
      'recipients.userId': new Types.ObjectId(userId),
    },
    {
      $set: {
        'recipients.$.read': true,
        'recipients.$.readAt': new Date(),
      },
    }
  );
};
