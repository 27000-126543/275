import mongoose, { Schema, Document } from 'mongoose';

export type EmergencyLevel = 'normal' | 'caution' | 'warning' | 'critical' | 'destruct';
export type FlightStatus = 'nominal' | 'abnormal' | 'critical' | 'lost';

export interface ITelemetryData extends Document {
  dataCode: string;
  missionId: mongoose.Types.ObjectId;
  timestamp: Date;
  altitude: number;
  velocity: number;
  acceleration: number;
  attitude: {
    pitch: number;
    yaw: number;
    roll: number;
  };
  position: {
    latitude: number;
    longitude: number;
  };
  engineStatus: {
    stage: number;
    thrust: number;
    chamberPressure: number;
    temperature: number;
  }[];
  fuelLevels: {
    fuelType: string;
    level: number;
  }[];
  flightStatus: FlightStatus;
  emergencyLevel: EmergencyLevel;
  anomalyDetected: boolean;
  anomalyDescription?: string;
  predictedImpactPoint?: {
    latitude: number;
    longitude: number;
    timeToImpact?: number;
  };
  createdAt: Date;
}

const TelemetryDataSchema: Schema = new Schema({
  dataCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
  timestamp: { type: Date, required: true },
  altitude: { type: Number, required: true },
  velocity: { type: Number, required: true },
  acceleration: { type: Number, required: true },
  attitude: {
    pitch: { type: Number, required: true },
    yaw: { type: Number, required: true },
    roll: { type: Number, required: true },
  },
  position: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  engineStatus: [{
    stage: { type: Number, required: true },
    thrust: { type: Number, required: true },
    chamberPressure: { type: Number },
    temperature: { type: Number },
  }],
  fuelLevels: [{
    fuelType: { type: String, required: true },
    level: { type: Number, required: true },
  }],
  flightStatus: {
    type: String,
    enum: ['nominal', 'abnormal', 'critical', 'lost'],
    default: 'nominal',
  },
  emergencyLevel: {
    type: String,
    enum: ['normal', 'caution', 'warning', 'critical', 'destruct'],
    default: 'normal',
  },
  anomalyDetected: { type: Boolean, default: false },
  anomalyDescription: { type: String },
  predictedImpactPoint: {
    latitude: { type: Number },
    longitude: { type: Number },
    timeToImpact: { type: Number },
  },
}, { timestamps: { createdAt: true, updatedAt: false } });

export default mongoose.model<ITelemetryData>('TelemetryData', TelemetryDataSchema);
