import mongoose, { Schema, Document } from 'mongoose';

export type RocketStatus = 'in_assembly' | 'ready_for_transport' | 'in_transport' | 'at_launch_site' | 'fueling' | 'ready_for_launch' | 'launched' | 'aborted';

export interface IRocket extends Document {
  serialNumber: string;
  rocketModel: string;
  name?: string;
  payload: number;
  status: RocketStatus;
  location: string;
  stages: {
    number: number;
    engineType: string;
    fuelType: string;
    fuelCapacity: number;
  }[];
  totalFuelCapacity: number;
  currentFuelLevel?: number;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RocketSchema: Schema = new Schema({
  serialNumber: { type: String, required: true, unique: true },
  rocketModel: { type: String, required: true },
  name: { type: String },
  payload: { type: Number, required: true },
  status: {
    type: String,
    enum: ['in_assembly', 'ready_for_transport', 'in_transport', 'at_launch_site', 'fueling', 'ready_for_launch', 'launched', 'aborted'],
    default: 'in_assembly',
  },
  location: { type: String, required: true },
  stages: [{
    number: { type: Number, required: true },
    engineType: { type: String, required: true },
    fuelType: { type: String, required: true },
    fuelCapacity: { type: Number, required: true },
  }],
  totalFuelCapacity: { type: Number, required: true },
  currentFuelLevel: { type: Number, default: 0 },
  lastMaintenanceDate: { type: Date },
  nextMaintenanceDate: { type: Date },
}, { timestamps: true });

export default mongoose.model<IRocket>('Rocket', RocketSchema);
