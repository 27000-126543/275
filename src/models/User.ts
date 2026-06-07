import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'commander' | 'operator' | 'team_leader' | 'admin' | 'maintainer';
export type UserStatus = 'on_duty' | 'off_duty' | 'busy' | 'leave';

export interface IUser extends Document {
  username: string;
  password: string;
  name: string;
  role: UserRole;
  unit: string;
  team?: string;
  skills: string[];
  status: UserStatus;
  phone: string;
  email?: string;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['commander', 'operator', 'team_leader', 'admin', 'maintainer'], required: true },
  unit: { type: String, required: true },
  team: { type: String },
  skills: [{ type: String }],
  status: { type: String, enum: ['on_duty', 'off_duty', 'busy', 'leave'], default: 'off_duty' },
  phone: { type: String, required: true },
  email: { type: String },
  lastLogin: { type: Date },
}, { timestamps: true });

export default mongoose.model<IUser>('User', UserSchema);
