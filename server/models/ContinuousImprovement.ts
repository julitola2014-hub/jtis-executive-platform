import { Schema, model, Document, Model } from 'mongoose';

export type PriorityLevelType = 'NORMAL' | 'HIGH' | 'URGENT';
export type ApprovalStatusType = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IContinuousImprovement extends Document {
  formType: string;
  submittedBy: string;
  contactEmail: string;
  priorityLevel: PriorityLevelType;
  timestamp: Date;
  department: string;
  category: string;
  urgency: string;
  status: ApprovalStatusType;
}

export interface IVoucherRequisition extends Document {
  parentFormId: Schema.Types.ObjectId;
  voucherCode: string;
  item: string;
  amount: number;
  tieredApprovalGate: string;
  justification: string;
  executiveFeedbackNotes: string;
}

const ContinuousImprovementSchema = new Schema<IContinuousImprovement>({
  formType: { type: String, required: true, default: 'Continuous Improvement' },
  submittedBy: { type: String, required: true },
  contactEmail: { type: String, required: true },
  priorityLevel: { type: String, required: true, enum: ['NORMAL', 'HIGH', 'URGENT'], default: 'NORMAL' },
  timestamp: { type: Date, required: true, default: Date.now },
  department: { type: String, required: true },
  category: { type: String, required: true },
  urgency: { type: String, required: true, default: 'Normal' },
  status: { type: String, required: true, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' }
});

const VoucherRequisitionSchema = new Schema<IVoucherRequisition>({
  parentFormId: { type: Schema.Types.ObjectId, ref: 'ContinuousImprovement', required: true },
  voucherCode: { type: String, required: true, unique: true },
  item: { type: String, required: true },
  amount: { type: Number, required: true },
  tieredApprovalGate: { type: String, required: true, default: 'Executive Director Single Sign-Off' },
  justification: { type: String, required: true },
  executiveFeedbackNotes: { type: String, default: '' }
});

ContinuousImprovementSchema.index({ contactEmail: 1, status: 1 });
ContinuousImprovementSchema.index({ status: 1 });
ContinuousImprovementSchema.index({ timestamp: -1 });
VoucherRequisitionSchema.index({ voucherCode: 1 });
VoucherRequisitionSchema.index({ parentFormId: 1 });

export const ContinuousImprovementModel: Model<IContinuousImprovement> = model<IContinuousImprovement>('ContinuousImprovement', ContinuousImprovementSchema);
export const VoucherRequisitionModel: Model<IVoucherRequisition> = model<IVoucherRequisition>('VoucherRequisition', VoucherRequisitionSchema);
