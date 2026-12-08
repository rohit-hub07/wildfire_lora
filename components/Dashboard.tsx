"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, Droplets, Flame, MessageSquare, Radio, RefreshCw, Thermometer } from "lucide-react";
import Link from "next/link";
import { RiskIndicator } from "./RiskIndicator";

type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH" | "CRITICAL";

interface RiskIndexPayload {
  temperature: number;
  humidity: number;
  smokeRaw: number;
  flameDetected: boolean;
  riskScore: number;
  riskLevel: RiskLevel;
}

interface RiskIndexResponse {
  success: boolean;
  data: RiskIndexPayload | null;
  receivedAt: string | null;
  error?: string;
}

export const Dashboard: React.FC = () => {
  const [snapshot, setSnapshot] = useState<{
    reading: RiskIndexPayload | null;
    receivedAt: string | null;
  }>({ reading: null, receivedAt: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateSnapshot = useCallback(
    (reading: RiskIndexPayload | null, receivedAt: string | null) => {
      if (!reading || !receivedAt) return;

      setSnapshot((current) => {
        if (
          current.receivedAt &&
          Date.parse(receivedAt) < Date.parse(current.receivedAt)
        ) {
          return current;
        }

        return { reading, receivedAt };
      });
    },
    [],
  );

  const { reading, receivedAt } = snapshot;

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch("/api/risk-index", { cache: "no-store" });
      const result: RiskIndexResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not load ESP32 data.");
      }

      updateSnapshot(result.data, result.receivedAt);
      setError(null);
    } catch (fetchError) {
      console.error("Error fetching ESP32 risk data:", fetchError);
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Could not load ESP32 data.",
      );
    } finally {
      setLoading(false);
    }
  }, [updateSnapshot]);

  useEffect(() => {
    const eventSource = new EventSource("/api/events");
    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === "RISK_INDEX_UPDATED") {
          updateSnapshot(payload.data?.data, payload.data?.receivedAt);
          if (payload.data?.data && payload.data?.receivedAt) {
            setError(null);
            setLoading(false);
          }
        }
      } catch (eventError) {
        console.error("SSE parse error:", eventError);
      }
    };

    const initialFetch = window.setTimeout(() => {
      void fetchData();
    }, 0);
    const interval = window.setInterval(() => {
      void fetchData();
    }, 3000);

    return () => {
      eventSource.close();
      window.clearTimeout(initialFetch);
      window.clearInterval(interval);
    };
  }, [fetchData, updateSnapshot]);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <header className="mx-auto flex max-w-5xl flex-col justify-between gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-orange-600 p-3 text-white shadow-lg shadow-orange-600/30">
            <Flame className="h-7 w-7" />
          </div>
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-xl font-black tracking-tight sm:text-2xl">
              WILDFIRE RAG
              <span className="rounded border border-orange-500/40 bg-orange-950/80 px-2 py-0.5 font-mono text-xs font-bold text-orange-400">
                LIVE ESP32
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Live wildfire telemetry from your risk-index API
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchData()}
            className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 transition-colors hover:bg-slate-800"
            title="Refresh live data"
            aria-label="Refresh live data"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-orange-400" : ""}`} />
          </button>
          <Link
            href="/chat"
            className="flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-orange-600/30 transition-all hover:bg-orange-500"
          >
            <MessageSquare className="h-4 w-4" />
            AI Chatbot Assistant
          </Link>
        </div>
      </header>

      <section className="mx-auto mt-8 max-w-5xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Radio className="h-5 w-5 text-orange-400" />
              ESP32 Sensor Node
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Showing the latest payload received at <code>/api/risk-index</code>
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              reading
                ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300"
                : "border-slate-700 bg-slate-900 text-slate-400"
            }`}
          >
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-current" />
            {reading ? "Payload received" : "Waiting for ESP32"}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">
          {reading ? (
            <>
              <div className="flex flex-col justify-between gap-5 border-b border-slate-800 pb-5 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Single live node
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-100">ESP32</p>
                  {receivedAt && (
                    <p className="mt-1 text-xs text-slate-400">
                      Last received: {new Date(receivedAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <RiskIndicator
                  score={reading.riskScore}
                  level={reading.riskLevel}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-2 lg:grid-cols-4">
                <Metric
                  label="Temperature"
                  value={`${reading.temperature} °C`}
                  icon={<Thermometer className="h-5 w-5 text-rose-400" />}
                />
                <Metric
                  label="Humidity"
                  value={`${reading.humidity}%`}
                  icon={<Droplets className="h-5 w-5 text-cyan-400" />}
                />
                <Metric
                  label="Raw smoke"
                  value={reading.smokeRaw}
                  icon={<Activity className="h-5 w-5 text-orange-400" />}
                />
                <Metric
                  label="Flame detected"
                  value={reading.flameDetected ? "Yes" : "No"}
                  icon={<Flame className="h-5 w-5 text-red-400" />}
                />
              </div>

              <details className="border-t border-slate-800 pt-4">
                <summary className="cursor-pointer text-xs font-semibold text-slate-400 hover:text-slate-200">
                  View received JSON payload
                </summary>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-emerald-300">
                  {JSON.stringify(reading, null, 2)}
                </pre>
              </details>
            </>
          ) : (
            <div className="py-12 text-center">
              <Radio className="mx-auto h-9 w-9 text-slate-600" />
              <p className="mt-3 font-semibold text-slate-300">
                {loading ? "Connecting to the live feed..." : "No ESP32 payload received yet"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                The node will appear here after it sends data to{" "}
                <code className="text-slate-300">POST /api/risk-index</code>.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

interface MetricProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}

function Metric({ label, value, icon }: MetricProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        {icon}
      </div>
      <p className="mt-3 font-mono text-2xl font-bold text-slate-100">{value}</p>
    </div>
  );
}
