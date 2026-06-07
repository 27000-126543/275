import mongoose, { Schema, Document } from 'mongoose';

export type MaintenanceStatus = 'planned' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
export type MaintenanceType = 'routine' | 'preventive' | 'corrective' | 'overhaul';

export interface IMaintenancePlan extends Document {
  planCode: string;
  deviceId: mongoose.Types.ObjectId;
  type: MaintenanceType;
  title: string;
  description: string;
  requiredSkills: string[];
  estimatedDuration: number;
  plannedStartTime: Date;
  plannedEndTime: Date;
  actualStartTime?: Date;
  actualEndTime?: Date;
  status: MaintenanceStatus;
  assignedTeam?: string;
  assigneeIds: mongoose.Types.ObjectId[];
  partsRequired: {
    partName: string;
    quantity: number;
  }[];
  checklist: {
    item: string;
    completed: boolean;
    completedBy?: mongoose.Types.ObjectId;
    completedAt?: Date;
  }[];
  notes?: string;
  completedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MaintenancePlanSchema: Schema = new Schema({
  planCode: { type: String, required: true, unique: true },
  deviceId: { type: Schema.Types.ObjectId, ref: 'Device', required: true },
  type: {
    type: String,
    enum: ['routine', 'preventive', 'corrective', 'overhaul'],
    required: true,
  },
  title: { type: String, required: true },
  description: { type: String, required: true },
  requiredSkills: [{ type: String }],
  estimatedDuration: { type: Number, required: true },
  plannedStartTime: { type: Date, required: true },
  plannedEndTime: { type: Date, required: true },
  actualStartTime: { type: Date },
  actualEndTime: { type: Date },
  status: {
    type: String,
    enum: ['planned', 'assigned', 'in_progress', 'completed', 'cancelled'],
    default: 'planned',
  },
  assignedTeam: { type: String },
  assigneeIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  partsRequired: [{
    partName: { type: String, required: true },
    quantity: { type: Number, required: true },
  }],
  checklist: [{
    item: { type: String, required: true },
    completed: { type: Boolean, default: false },
    completedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    completedAt: { type: Date },
  }],
  notes: { type: String },
  completedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.model<IMaintenancePlan>('MaintenancePlan', MaintenancePlanSchema);
