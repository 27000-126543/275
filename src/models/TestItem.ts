import mongoose, { Schema, Document } from 'mongoose';

export type TestStatus = 'pending' | 'in_progress' | 'passed' | 'failed' | 'skipped';

export interface ITestItem extends Document {
  testCode: string;
  missionId?: mongoose.Types.ObjectId;
  name: string;
  category: string;
  description: string;
  estimatedDuration: number;
  actualDuration?: number;
  status: TestStatus;
  startTime?: Date;
  endTime?: Date;
  operatorId?: mongoose.Types.ObjectId;
  prerequisites: mongoose.Types.ObjectId[];
  testProcedure: string[];
  acceptanceCriteria: string;
  result?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TestItemSchema: Schema = new Schema({
  testCode: { type: String, required: true, unique: true },
  missionId: { type: Schema.Types.ObjectId, ref: 'Mission' },
  name: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  estimatedDuration: { type: Number, required: true },
  actualDuration: { type: Number },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'passed', 'failed', 'skipped'],
    default: 'pending',
  },
  startTime: { type: Date },
  endTime: { type: Date },
  operatorId: { type: Schema.Types.ObjectId, ref: 'User' },
  prerequisites: [{ type: Schema.Types.ObjectId, ref: 'TestItem' }],
  testProcedure: [{ type: String }],
  acceptanceCriteria: { type: String, required: true },
  result: { type: String },
  remarks: { type: String },
}, { timestamps: true });

export default mongoose.model<ITestItem>('TestItem', TestItemSchema);
