import mongoose, { Schema, Document } from 'mongoose';

export type NotificationLevel = 'info' | 'warning' | 'error' | 'critical';

export interface INotification extends Document {
  notificationCode: string;
  level: NotificationLevel;
  title: string;
  message: string;
  source: string;
  missionId?: mongoose.Types.ObjectId;
  taskId?: string;
  recipients: {
    userId: mongoose.Types.ObjectId;
    read: boolean;
    readAt?: Date;
  }[];
  targetRooms: string[];
  data?: Record<string, unknown>;
  createdAt: Date;
}

const NotificationSchema: Schema = new Schema({
  notificationCode: { type: String, required: true, unique: true },
  level: {
    type: String,
    enum: ['info', 'warning', 'error', 'critical'],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  source: { type: String, required: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission' },
  taskId: { type: String },
  recipients: [{
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    read: { type: Boolean, default: false },
    readAt: { type: Date },
  }],
  targetRooms: [{ type: String }],
  data: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false } });

export default mongoose.model<INotification>('Notification', NotificationSchema);
