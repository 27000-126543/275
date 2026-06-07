import mongoose, { Schema, Document } from 'mongoose';

export type WindowStatus = 'candidate' | 'selected' | 'passed' | 'aborted';

export interface IWeatherConstraints {
  maxWindSpeed: number;
  maxCloudHeight: number;
  allowLightning: boolean;
  maxPrecipitation: number;
  visibility: number;
}

export interface IOrbitConstraints {
  inclination: number;
  altitude: number;
  localTime?: string;
}

export interface ILaunchWindow extends Document {
  windowCode: string;
  missionId: mongoose.Types.ObjectId;
  windowNumber: number;
  startTime: Date;
  endTime: Date;
  duration: number;
  weatherForecast: {
    windSpeed: number;
    temperature: number;
    humidity: number;
    cloudCover: number;
    lightningRisk: boolean;
    precipitation: number;
    visibility: number;
  };
  weatherConstraints: IWeatherConstraints;
  orbitConstraints: IOrbitConstraints;
  weatherPassed: boolean;
  orbitPassed: boolean;
  allConstraintsPassed: boolean;
  status: WindowStatus;
  score?: number;
  reason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LaunchWindowSchema: Schema = new Schema({
  windowCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
  windowNumber: { type: Number, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  duration: { type: Number, required: true },
  weatherForecast: {
    windSpeed: { type: Number, required: true },
    temperature: { type: Number },
    humidity: { type: Number },
    cloudCover: { type: Number },
    lightningRisk: { type: Boolean, default: false },
    precipitation: { type: Number, default: 0 },
    visibility: { type: Number, required: true },
  },
  weatherConstraints: {
    maxWindSpeed: { type: Number, required: true },
    maxCloudHeight: { type: Number, required: true },
    allowLightning: { type: Boolean, default: false },
    maxPrecipitation: { type: Number, default: 0 },
    visibility: { type: Number, required: true },
  },
  orbitConstraints: {
    inclination: { type: Number, required: true },
    altitude: { type: Number, required: true },
    localTime: { type: String },
  },
  weatherPassed: { type: Boolean, default: false },
  orbitPassed: { type: Boolean, default: false },
  allConstraintsPassed: { type: Boolean, default: false },
  status: { type: String, enum: ['candidate', 'selected', 'passed', 'aborted'], default: 'candidate' },
  score: { type: Number },
  reason: { type: String },
}, { timestamps: true });

export default mongoose.model<ILaunchWindow>('LaunchWindow', LaunchWindowSchema);
