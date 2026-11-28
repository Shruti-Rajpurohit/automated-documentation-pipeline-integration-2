"use client";

import { useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { useRole } from "./shell";

type AuthMode = "login" | "signup";

export function AuthWall() {
  const { demoUsers, signIn, loading, demoAllowed, mode: authMode } = useRole();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/auth/${mode === "signup" ? "signup" : "login"}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, workspaceName, email, password }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Authentication failed.");
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto mt-16 max-w-md">
      <div className="card p-6 sm:p-8">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-panel-2">
          <Lock size={18} className="text-mint" />
        </div>
        <h1 className="text-center text-[17px] font-semibold text-snow">
          {mode === "login" ? "Welcome back" : "Create your workspace"}
        </h1>
        <p className="mt-2 text-center text-[12.5px] leading-relaxed text-fog">
          {authMode === "sso"
            ? "Sign-in is managed by your organization."
            : "Sign in to Docline or create a workspace with 10 trial runs."}
        </p>
        {authMode !== "sso" && (
          <>
            <div className="mt-5 grid grid-cols-2 rounded-lg border border-hairline bg-panel-2 p-1">
              {(["login", "signup"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { setMode(tab); setError(""); }}
                  className={`rounded-md px-3 py-2 text-[12px] font-medium capitalize ${
                    mode === tab ? "bg-panel text-snow" : "text-fog hover:text-snow"
                  }`}
                >
                  {tab === "login" ? "Sign in" : "Create workspace"}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="mt-4 space-y-3">
              {mode === "signup" && (
                <>
                  <label className="block text-[11px] text-fog">
                    Your name
                    <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="input mt-1 w-full" />
                  </label>
                  <label className="block text-[11px] text-fog">
                    Workspace name
                    <input required autoComplete="organization" value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} className="input mt-1 w-full" />
                  </label>
                </>
              )}
              <label className="block text-[11px] text-fog">
                Email
                <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1 w-full" />
              </label>
              <label className="block text-[11px] text-fog">
                Password
                <input required type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 12 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} className="input mt-1 w-full" />
                {mode === "signup" && <span className="mt-1 block text-[10px]">Use at least 12 characters.</span>}
              </label>
              {error && <p role="alert" className="text-[11px] text-red-400">{error}</p>}
              <button disabled={submitting} className="btn-primary w-full justify-center disabled:opacity-60">
                {submitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create workspace"}
              </button>
            </form>
          </>
        )}
        {demoAllowed && (
          <div className="mt-6 border-t border-hairline pt-4">
            <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-fog">Demo role switcher</p>
            <div className="space-y-1.5">
              {demoUsers.filter((user) => user.role !== "SYSTEM").map((user) => (
                <button
                  key={user.id}
                  onClick={() => signIn(user.id).then(() => window.location.reload())}
                  className="flex w-full items-center justify-between rounded-lg border border-hairline bg-panel-2 px-3 py-2 text-[12px] text-fog hover:border-hairline-2 hover:text-snow"
                >
                  <span>{user.name}</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider">{user.role}</span>
                </button>
              ))}
              {loading && <div className="text-center font-mono text-[11px] text-fog">loading…</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
