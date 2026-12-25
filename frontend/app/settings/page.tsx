"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { LoadingState } from "@/components/LoadingState";
import {
  fetchConfigStatus,
  fetchHealth,
  formatApiErrorMessage,
  getApiBaseUrl,
} from "@/lib/api";
import type { ConfigStatusResponse, HealthResponse } from "@/lib/types";

export default function SettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [config, setConfig] = useState<ConfigStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{
    title: string;
    message: string;
    code?: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, c] = await Promise.all([fetchHealth(), fetchConfigStatus()]);
      setHealth(h);
      setConfig(c);
    } catch (err) {
      setHealth(null);
      setConfig(null);
      setError(formatApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-[16px] text-[#55655C]">
          Check live connectivity and confirm API credentials remain strictly on
          the server.
        </p>
        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={loading}
          className="lp-btn-paper !py-2.5 !text-[14px]"
        >
          Refresh Status
        </button>
      </div>

      {loading && (
        <LoadingState
          title="Checking backend connection..."
          description={`Connecting to ${getApiBaseUrl()}`}
        />
      )}

      {error && (
        <ErrorMessage title={error.title} message={error.message} code={error.code} />
      )}

      {!loading && health && config && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="lp-paper-sheet p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[22px] font-medium text-[#15231D]">
                Backend Health
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F6F5B]/35 bg-[#EEF5F2] px-3 py-1 text-[12px] font-bold uppercase tracking-[0.06em] text-[#1F6F5B]">
                <span className="h-2 w-2 rounded-full bg-[#1F6F5B]" />
                {health.status}
              </span>
            </div>

            <dl className="mt-5 divide-y divide-[#E9E0CB] text-[15px]">
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#55655C]">API Base URL</dt>
                <dd className="font-mono text-[13px] text-[#15231D]">
                  {getApiBaseUrl()}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#55655C]">Service</dt>
                <dd className="font-semibold text-[#15231D]">{health.service}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#55655C]">Version</dt>
                <dd className="lp-num font-mono text-[13px] text-[#15231D]">
                  {health.version}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#55655C]">Storage Mode</dt>
                <dd className="font-semibold text-[#15231D]">
                  {health.storage_mode} (No Database)
                </dd>
              </div>
            </dl>
          </section>

          <section className="lp-paper-sheet p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[22px] font-medium text-[#15231D]">
                Gemini AI Readiness
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-bold ${
                  config.gemini_configured
                    ? "border-[#1F6F5B]/35 bg-[#EEF5F2] text-[#1F6F5B]"
                    : "border-[#7A4E00]/35 bg-[#FAF2E1] text-[#7A4E00]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    config.gemini_configured ? "bg-[#1F6F5B]" : "bg-[#7A4E00]"
                  }`}
                />
                {config.gemini_configured ? "Configured" : "Not Configured"}
              </span>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-[#55655C]">
              {config.message}
            </p>

            <dl className="mt-4 divide-y divide-[#E9E0CB] text-[15px]">
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#55655C]">Model</dt>
                <dd className="font-mono text-[13px] text-[#15231D]">
                  {config.gemini_model}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#55655C]">Orchestrator</dt>
                <dd className="font-semibold text-[#15231D]">
                  {config.orchestrator_enabled ? "Enabled" : "Disabled"}
                </dd>
              </div>
              <div className="py-3">
                <dt className="text-[#55655C]">Registered Agents</dt>
                <dd className="mt-2 flex flex-wrap gap-2">
                  {config.agents_registered.map((agent) => (
                    <span
                      key={agent}
                      className="rounded-full border border-[#E9E0CB] bg-[#FAF6EC] px-3 py-0.5 font-mono text-[12px] text-[#15231D]"
                    >
                      {agent}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      <section className="lp-paper-sheet p-6">
        <h2 className="font-display text-[22px] font-medium text-[#15231D]">
          Privacy &amp; Storage
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              title: "In-memory PDFs",
              body: "Uploaded worksheets are processed in memory and never saved permanently to disk.",
            },
            {
              title: "Session-only state",
              body: "No database or account service is active. Data resets on refresh.",
            },
            {
              title: "Server-side keys",
              body: "API credentials stay inside backend/.env and are never sent to the browser.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-[14px] border border-[#E9E0CB] bg-[#FAF6EC] p-4"
            >
              <h3 className="text-[15px] font-semibold text-[#15231D]">
                {item.title}
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-[#55655C]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
