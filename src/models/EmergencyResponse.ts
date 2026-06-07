import mongoose, { Schema, Document } from 'mongoose';

export type ResponseStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface IRescueUnit {
  unitId: mongoose.Types.ObjectId;
  unitName: string;
  type: string;
  personnelCount: number;
  equipment: string[];
  dispatched: boolean;
  dispatchTime?: Date;
  arrivalTime?: Date;
}

export interface IEmergencyResponse extends Document {
  responseCode: string;
  missionId: mongoose.Types.ObjectId;
  telemetryDataId?: mongoose.Types.ObjectId;
  level: 'caution' | 'warning' | 'critical' | 'destruct';
  type: string;
  description: string;
  triggerTime: Date;
  status: ResponseStatus;
  responseTime?: Date;
  resolutionTime?: Date;
  destructCommandIssued: boolean;
  destructCommandTime?: Date;
  impactPoint?: {
    latitude: number;
    longitude: number;
  };
  rescueUnits: IRescueUnit[];
  evacuationZones: string[];
  commanderId?: mongoose.Types.ObjectId;
  resolution?: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmergencyResponseSchema: Schema = new Schema({
  responseCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
  telemetryDataId: { type: Schema.Types.ObjectId, ref: 'TelemetryData' },
  level: {
    type: String,
    enum: ['caution', 'warning', 'critical', 'destruct'],
    required: true,
  },
  type: { type: String, required: true },
  description: { type: String, required: true },
  triggerTime: { type: Date, required: true },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
    default: 'pending',
  },
  responseTime: { type: Date },
  resolutionTime: { type: Date },
  destructCommandIssued: { type: Boolean, default: false },
  destructCommandTime: { type: Date },
  impactPoint: {
    latitude: { type: Number },
    longitude: { type: Number },
  },
  rescueUnits: [{
    unitId: { type: Schema.Types.ObjectId, ref: 'RescueTeam' },
    unitName: { type: String, required: true },
    type: { type: String, required: true },
    personnelCount: { type: Number, required: true },
    equipment: [{ type: String }],
    dispatched: { type: Boolean, default: false },
    dispatchTime: { type: Date },
    arrivalTime: { type: Date },
  }],
  evacuationZones: [{ type: String }],
  commanderId: { type: Schema.Types.ObjectId, ref: 'User' },
  resolution: { type: String },
}, { timestamps: true });

export default mongoose.model<IEmergencyResponse>('EmergencyResponse', EmergencyResponseSchema);
