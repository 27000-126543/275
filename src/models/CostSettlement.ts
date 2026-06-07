import mongoose, { Schema, Document } from 'mongoose';

export type CostStatus = 'pending' | 'confirmed' | 'reconciled' | 'disputed';

export interface ICostItem {
  category: 'labor' | 'fuel' | 'equipment_depreciation' | 'material' | 'service' | 'other';
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  responsibleUnit: string;
}

export interface ICostSettlement extends Document {
  settlementCode: string;
  missionId: mongoose.Types.ObjectId;
  missionName: string;
  totalAmount: number;
  costItems: ICostItem[];
  breakdownByUnit: {
    unit: string;
    laborCost: number;
    fuelCost: number;
    equipmentDepreciation: number;
    materialCost: number;
    serviceCost: number;
    otherCost: number;
    subtotal: number;
  }[];
  status: CostStatus;
  generatedAt: Date;
  confirmedBy?: mongoose.Types.ObjectId;
  confirmedAt?: Date;
  reconciledAt?: Date;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CostSettlementSchema: Schema = new Schema({
  settlementCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
  missionName: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  costItems: [{
    category: {
      type: String,
      enum: ['labor', 'fuel', 'equipment_depreciation', 'material', 'service', 'other'],
      required: true,
    },
    description: { type: String, required: true },
    unit: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    responsibleUnit: { type: String, required: true },
  }],
  breakdownByUnit: [{
    unit: { type: String, required: true },
    laborCost: { type: Number, default: 0 },
    fuelCost: { type: Number, default: 0 },
    equipmentDepreciation: { type: Number, default: 0 },
    materialCost: { type: Number, default: 0 },
    serviceCost: { type: Number, default: 0 },
    otherCost: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
  }],
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'reconciled', 'disputed'],
    default: 'pending',
  },
  generatedAt: { type: Date, default: Date.now },
  confirmedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  confirmedAt: { type: Date },
  reconciledAt: { type: Date },
  remarks: { type: String },
}, { timestamps: true });

export default mongoose.model<ICostSettlement>('CostSettlement', CostSettlementSchema);
