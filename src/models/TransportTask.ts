import mongoose, { Schema, Document } from 'mongoose';

export type TransportStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';

export interface ITransportRoute {
  startPoint: string;
  endPoint: string;
  distance: number;
  estimatedDuration: number;
  waypoints: string[];
}

export interface IFleetAssignment {
  vehicleId: mongoose.Types.ObjectId;
  role: string;
  driverId?: mongoose.Types.ObjectId;
  position: number;
}

export interface ITransportTask extends Document {
  taskCode: string;
  missionId: mongoose.Types.ObjectId;
  rocketId: mongoose.Types.ObjectId;
  route: ITransportRoute;
  plannedDepartureTime: Date;
  plannedArrivalTime: Date;
  actualDepartureTime?: Date;
  actualArrivalTime?: Date;
  weatherCondition?: {
    windSpeed: number;
    visibility: number;
    temperature: number;
    rainfall: boolean;
  };
  fleet: IFleetAssignment[];
  status: TransportStatus;
  commanderId?: mongoose.Types.ObjectId;
  escortPersonnel: mongoose.Types.ObjectId[];
  securityPersonnel: mongoose.Types.ObjectId[];
  emergencyBackup?: boolean;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TransportTaskSchema: Schema = new Schema({
  taskCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
  rocketId: { type: Schema.Types.ObjectId, ref: 'Rocket', required: true },
  route: {
    startPoint: { type: String, required: true },
    endPoint: { type: String, required: true },
    distance: { type: Number, required: true },
    estimatedDuration: { type: Number, required: true },
    waypoints: [{ type: String }],
  },
  plannedDepartureTime: { type: Date, required: true },
  plannedArrivalTime: { type: Date, required: true },
  actualDepartureTime: { type: Date },
  actualArrivalTime: { type: Date },
  weatherCondition: {
    windSpeed: { type: Number },
    visibility: { type: Number },
    temperature: { type: Number },
    rainfall: { type: Boolean },
  },
  fleet: [{
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    role: { type: String, required: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'User' },
    position: { type: Number, required: true },
  }],
  status: { type: String, enum: ['planned', 'in_progress', 'completed', 'cancelled'], default: 'planned' },
  commanderId: { type: Schema.Types.ObjectId, ref: 'User' },
  escortPersonnel: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  securityPersonnel: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  emergencyBackup: { type: Boolean, default: true },
  remarks: { type: String },
}, { timestamps: true });

export default mongoose.model<ITransportTask>('TransportTask', TransportTaskSchema);
