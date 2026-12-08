import mongoose, { Schema, Model } from "mongoose";
import type { RiskLevel } from "@/lib/riskIndexStore";

export interface IRiskIndexRecord {
  _id: string;
  temperature: number;
  humidity: number;
  smokeRaw: number;
  flameDetected: boolean;
  riskScore: number;
  riskLevel: RiskLevel;
  receivedAt: Date;
}

const RiskIndexRecordSchema = new Schema<IRiskIndexRecord>(
  {
    _id: { type: String, required: true },
    temperature: { type: Number, required: true },
    humidity: { type: Number, required: true },
    smokeRaw: { type: Number, required: true },
    flameDetected: { type: Boolean, required: true },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    riskLevel: {
      type: String,
      enum: ["LOW", "MODERATE", "HIGH", "VERY_HIGH", "CRITICAL"],
      required: true,
    },
    receivedAt: { type: Date, required: true },
  },
  { versionKey: false, collection: "risk_index_records" },
);

export const RiskIndexRecord: Model<IRiskIndexRecord> =
  mongoose.models.RiskIndexRecord ||
  mongoose.model<IRiskIndexRecord>("RiskIndexRecord", RiskIndexRecordSchema);
