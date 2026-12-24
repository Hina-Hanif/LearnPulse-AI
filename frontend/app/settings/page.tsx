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
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<{
    title: string;
    message: string;
    code?: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, configRes] = await Promise.all([
        fetchHealth(),
        fetchConfigStatus(),
      ]);
      setHealth(healthRes);
      setConfig(configRes);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Backend Connection & AI Configuration
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            API keys remain strictly on the FastAPI backend and are never
            exposed to the browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Refresh Status
        </button>
      </div>

      {loading && (
        <LoadingState
          title="Checking backend status..."
          description={`Connecting to ${getApiBaseUrl()}`}
        />
      )}

      {error && (
        <ErrorMessage
          title={error.title}
          message={error.message}
          code={error.code}
        />
      )}

      {!loading && health && config && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                FastAPI Backend Health
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {health.status.toUpperCase()}
              </span>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">API Base URL</dt>
                <dd className="font-mono text-xs text-slate-900">
                  {getApiBaseUrl()}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Service</dt>
                <dd className="font-medium text-slate-900">{health.service}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Version</dt>
                <dd className="font-mono text-xs text-slate-900">
                  {health.version}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Storage Mode</dt>
                <dd className="font-medium text-slate-900">
                  {health.storage_mode} (No Database)
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Gemini AI Readiness
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                  config.gemini_configured
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-amber-50 text-amber-800 ring-amber-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    config.gemini_configured ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {config.gemini_configured ? "Configured" : "Not Configured"}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              {config.message}
            </p>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Configured Model</dt>
                <dd className="font-mono text-xs text-slate-900">
                  {config.gemini_model}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Orchestrator</dt>
                <dd className="font-medium text-slate-900">
                  {config.orchestrator_enabled ? "Enabled" : "Disabled"}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500">Registered Agents</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {config.agents_registered.map((agent) => (
                    <span
                      key={agent}
                      className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700"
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

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">
          MVP Privacy & Storage Architecture
        </h3>
        <ul className="mt-3 space-y-2 text-sm text-slate-600">
          <li>
            • Uploaded PDFs are processed strictly in memory via PyMuPDF and are
            never saved permanently to disk.
          </li>
          <li>
            • No database or user authentication service is active in this MVP;
            session state resets on browser refresh.
          </li>
          <li>
            • Gemini API credentials are read exclusively from{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              backend/.env
            </code>{" "}
            and never bundled into frontend code.
          </li>
        </ul>
      </section>
    </div>
  );
}
