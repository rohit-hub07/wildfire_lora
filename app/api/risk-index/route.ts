import { NextResponse } from "next/server";
import { realtimeManager } from "@/lib/realtime";
import {
  getLatestRiskIndex,
  setLatestRiskIndex,
  type RiskIndexPayload,
} from "@/lib/riskIndexStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isRiskIndexPayload(value: unknown): value is RiskIndexPayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const payload = value as Record<string, unknown>;
  const isFiniteNumber = (field: string) =>
    typeof payload[field] === "number" && Number.isFinite(payload[field]);

  return (
    isFiniteNumber("temperature") &&
    isFiniteNumber("humidity") &&
    isFiniteNumber("smokeRaw") &&
    typeof payload.flameDetected === "boolean" &&
    isFiniteNumber("riskScore") &&
    typeof payload.riskScore === "number" &&
    payload.riskScore >= 0 &&
    payload.riskScore <= 100 &&
    typeof payload.riskLevel === "string" &&
    ["LOW", "MODERATE", "HIGH", "VERY_HIGH", "CRITICAL"].includes(payload.riskLevel)
  );
}

export async function GET() {
  try {
    const snapshot = await getLatestRiskIndex();
    return NextResponse.json(
      {
        success: true,
        data: snapshot?.data ?? null,
        receivedAt: snapshot?.receivedAt ?? null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Error loading latest risk-index payload:", error);
    return NextResponse.json(
      { error: "Unable to load the latest ESP32 data." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (!isRiskIndexPayload(body)) {
    return NextResponse.json(
      {
        error:
          "Payload must include numeric temperature, humidity, smokeRaw, riskScore (0-100), boolean flameDetected, and a valid riskLevel.",
      },
      { status: 400 },
    );
  }

  try {
    const snapshot = await setLatestRiskIndex(body);
    realtimeManager.notify({
      type: "RISK_INDEX_UPDATED",
      data: snapshot,
    });

    return NextResponse.json({ success: true, ...snapshot });
  } catch (error) {
    console.error("Error saving latest risk-index payload:", error);
    return NextResponse.json(
      { error: "Unable to save ESP32 data." },
      { status: 500 },
    );
  }
}
