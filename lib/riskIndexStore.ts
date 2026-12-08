import { RiskIndexRecord } from "@/models/RiskIndexRecord";
import { connectToDatabase } from "@/lib/mongodb";

export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH" | "CRITICAL";

export interface RiskIndexPayload {
  temperature: number;
  humidity: number;
  smokeRaw: number;
  flameDetected: boolean;
  riskScore: number;
  riskLevel: RiskLevel;
}

export interface RiskIndexSnapshot {
  data: RiskIndexPayload;
  receivedAt: string;
}

export async function getLatestRiskIndex(): Promise<RiskIndexSnapshot | null> {
  await connectToDatabase();
  const record = await RiskIndexRecord.findById("latest").lean();
  if (!record) return null;

  return {
    data: {
      temperature: record.temperature,
      humidity: record.humidity,
      smokeRaw: record.smokeRaw,
      flameDetected: record.flameDetected,
      riskScore: record.riskScore,
      riskLevel: record.riskLevel,
    },
    receivedAt: record.receivedAt.toISOString(),
  };
}

export async function setLatestRiskIndex(
  data: RiskIndexPayload,
): Promise<RiskIndexSnapshot> {
  await connectToDatabase();
  const receivedAt = new Date();

  await RiskIndexRecord.findOneAndUpdate(
    { _id: "latest" },
    { $set: { ...data, receivedAt } },
    { upsert: true, new: true, runValidators: true },
  );

  return { data, receivedAt: receivedAt.toISOString() };
}
