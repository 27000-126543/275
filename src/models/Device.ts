import mongoose, { Schema, Document } from 'mongoose';

export type DeviceCategory = 'command' | 'tracking' | 'communication' | 'power' | 'fueling' | 'transport';
export type DeviceStatus = 'operational' | 'maintenance' | 'fault' | 'decommissioned';

export interface IDevice extends Document {
  deviceCode: string;
  name: string;
  category: DeviceCategory;
  deviceModel: string;
  serialNumber: string;
  location: string;
  status: DeviceStatus;
  installationDate: Date;
  totalOperatingHours: number;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  maintenanceIntervalHours: number;
  responsibleUnit: string;
  specifications?: Record<string, unknown>;
  faultCount: number;
  lastFaultDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DeviceSchema: Schema = new Schema({
  deviceCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['command', 'tracking', 'communication', 'power', 'fueling', 'transport'],
    required: true,
  },
  deviceModel: { type: String, required: true },
  serialNumber: { type: String, required: true },
  location: { type: String, required: true },
  status: {
    type: String,
    enum: ['operational', 'maintenance', 'fault', 'decommissioned'],
    default: 'operational',
  },
  installationDate: { type: Date, required: true },
  totalOperatingHours: { type: Number, default: 0 },
  lastMaintenanceDate: { type: Date },
  nextMaintenanceDate: { type: Date },
  maintenanceIntervalHours: { type: Number, required: true },
  responsibleUnit: { type: String, required: true },
  specifications: { type: Schema.Types.Mixed },
  faultCount: { type: Number, default: 0 },
  lastFaultDate: { type: Date },
}, { timestamps: true });

export default mongoose.model<IDevice>('Device', DeviceSchema);
