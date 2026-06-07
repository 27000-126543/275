import mongoose, { Schema, Document } from 'mongoose';

export type MissionStatus = 'planning' | 'preparation' | 'transport' | 'fueling' | 'countdown' | 'launched' | 'completed' | 'aborted' | 'delayed';

export interface IMission extends Document {
  missionCode: string;
  name: string;
  rocketId: mongoose.Types.ObjectId;
  satelliteName?: string;
  orbitType: string;
  orbitParameters?: {
    inclination: number;
    altitude: number;
    eccentricity?: number;
  };
  launchSite: string;
  targetLaunchDate?: Date;
  status: MissionStatus;
  commander?: mongoose.Types.ObjectId;
  operators: mongoose.Types.ObjectId[];
  participatingUnits: string[];
  priority: number;
  testItems: mongoose.Types.ObjectId[];
  actualLaunchTime?: Date;
  completionTime?: Date;
  delayReason?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MissionSchema: Schema = new Schema({
  missionCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  rocketId: { type: Schema.Types.ObjectId, ref: 'Rocket', required: true },
  satelliteName: { type: String },
  orbitType: { type: String, required: true },
  orbitParameters: {
    inclination: { type: Number },
    altitude: { type: Number },
    eccentricity: { type: Number },
  },
  launchSite: { type: String, required: true },
  targetLaunchDate: { type: Date },
  status: {
    type: String,
    enum: ['planning', 'preparation', 'transport', 'fueling', 'countdown', 'launched', 'completed', 'aborted', 'delayed'],
    default: 'planning',
  },
  commander: { type: Schema.Types.ObjectId, ref: 'User' },
  operators: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  participatingUnits: [{ type: String }],
  priority: { type: Number, default: 1 },
  testItems: [{ type: Schema.Types.ObjectId, ref: 'TestItem' }],
  actualLaunchTime: { type: Date },
  completionTime: { type: Date },
  delayReason: { type: String },
  remarks: { type: String },
}, { timestamps: true });

export default mongoose.model<IMission>('Mission', MissionSchema);
