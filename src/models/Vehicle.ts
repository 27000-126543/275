import mongoose, { Schema, Document } from 'mongoose';

export type VehicleType = 'transporter' | 'escort' | 'security' | 'emergency' | 'command';
export type VehicleStatus = 'available' | 'in_use' | 'maintenance' | 'fault';

export interface IVehicle extends Document {
  plateNumber: string;
  type: VehicleType;
  vehicleModel: string;
  status: VehicleStatus;
  currentLocation: string;
  driver?: mongoose.Types.ObjectId;
  fuelLevel: number;
  mileage: number;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  equipment: string[];
  createdAt: Date;
  updatedAt: Date;
}

const VehicleSchema: Schema = new Schema({
  plateNumber: { type: String, required: true, unique: true },
  type: { type: String, enum: ['transporter', 'escort', 'security', 'emergency', 'command'], required: true },
  vehicleModel: { type: String, required: true },
  status: { type: String, enum: ['available', 'in_use', 'maintenance', 'fault'], default: 'available' },
  currentLocation: { type: String, required: true },
  driver: { type: Schema.Types.ObjectId, ref: 'User' },
  fuelLevel: { type: Number, default: 100 },
  mileage: { type: Number, default: 0 },
  lastMaintenanceDate: { type: Date },
  nextMaintenanceDate: { type: Date },
  equipment: [{ type: String }],
}, { timestamps: true });

export default mongoose.model<IVehicle>('Vehicle', VehicleSchema);
