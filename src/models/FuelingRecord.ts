import mongoose, { Schema, Document } from 'mongoose';

export type FuelType = 'liquid_oxygen' | 'kerosene' | 'liquid_hydrogen' | 'hydrazine' | 'nitrogen_tetroxide';
export type FuelingStatus = 'planned' | 'safety_check' | 'in_progress' | 'paused' | 'completed' | 'cancelled' | 'rejected';

export interface IFuelingRecord extends Document {
  recordCode: string;
  missionId: mongoose.Types.ObjectId;
  rocketId: mongoose.Types.ObjectId;
  fuelType: FuelType;
  targetAmount: number;
  actualAmount?: number;
  temperature: number;
  flowRate: number;
  estimatedDuration: number;
  actualDuration?: number;
  startTime?: Date;
  endTime?: Date;
  safetyZoneCheck: {
    personnelCleared: boolean;
    fireSourceControlled: boolean;
    emergencyEquipmentReady: boolean;
    passed: boolean;
  };
  status: FuelingStatus;
  rejectReason?: string;
  operatorId?: mongoose.Types.ObjectId;
  supervisorId?: mongoose.Types.ObjectId;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FuelingRecordSchema: Schema = new Schema({
  recordCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
  rocketId: { type: Schema.Types.ObjectId, ref: 'Rocket', required: true },
  fuelType: {
    type: String,
    enum: ['liquid_oxygen', 'kerosene', 'liquid_hydrogen', 'hydrazine', 'nitrogen_tetroxide'],
    required: true,
  },
  targetAmount: { type: Number, required: true },
  actualAmount: { type: Number },
  temperature: { type: Number, required: true },
  flowRate: { type: Number, required: true },
  estimatedDuration: { type: Number, required: true },
  actualDuration: { type: Number },
  startTime: { type: Date },
  endTime: { type: Date },
  safetyZoneCheck: {
    personnelCleared: { type: Boolean, default: false },
    fireSourceControlled: { type: Boolean, default: false },
    emergencyEquipmentReady: { type: Boolean, default: false },
    passed: { type: Boolean, default: false },
  },
  status: {
    type: String,
    enum: ['planned', 'safety_check', 'in_progress', 'paused', 'completed', 'cancelled', 'rejected'],
    default: 'planned',
  },
  rejectReason: { type: String },
  operatorId: { type: Schema.Types.ObjectId, ref: 'User' },
  supervisorId: { type: Schema.Types.ObjectId, ref: 'User' },
  remarks: { type: String },
}, { timestamps: true });

export default mongoose.model<IFuelingRecord>('FuelingRecord', FuelingRecordSchema);
