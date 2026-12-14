"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle,
  CircleNotch,
  Key,
  MagnifyingGlass,
  Prohibit,
  ShieldCheck,
  Trash,
  Trophy,
  Users,
} from "@phosphor-icons/react/ssr";
import type { AdminProjectEntry, AdminStudentEntry } from "@/lib/queries";
import { Avatar } from "./avatar";
import { cn } from "@/lib/utils";

const LEVEL_TABS = [
  { key: "ALL", label: "All" },
  { key: "100", label: "100L" },
  { key: "200", label: "200L" },
  { key: "300", label: "300L" },
  { key: "400", label: "400L" },
  { key: "500", label: "500L" },
  { key: "NONE", label: "Unassigned" },
] as const;

export function AdminLandingPanel({
  adminId,
  adminName,
  cycleLabel,
  allProjects,
  allStudents,
}: {
  adminId: string;
  adminName: string;
  cycleLabel: string;
  allProjects: AdminProjectEntry[];
  allStudents: AdminStudentEntry[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"projects" | "students" | "cycle">("projects");
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [studentSearch, setStudentSearch] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const pendingProjects = useMemo(
    () => allProjects.filter((p) => !p.approved && !p.disqualified),
    [allProjects]
  );

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    return allProjects.filter((p) => {
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.builder.fullName.toLowerCase().includes(q) ||
        p.builder.matricNumber.toLowerCase().includes(q)
      );
    });
  }, [allProjects, projectSearch]);

  const levelCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: allStudents.length,
      "100": 0,
      "200": 0,
      "300": 0,
      "400": 0,
      "500": 0,
      NONE: 0,
    };
    for (const s of allStudents) {
      if (s.level && counts[s.level] !== undefined) counts[s.level] += 1;
      else counts.NONE += 1;
    }
    return counts;
  }, [allStudents]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (levelFilter === "NONE" && s.level) return false;
      if (levelFilter !== "ALL" && levelFilter !== "NONE" && s.level !== levelFilter) {
        return false;
      }
      if (q) {
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.matricNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allStudents, levelFilter, studentSearch]);

  async function patchProject(
    id: string,
    payload: { approved?: boolean; disqualified?: boolean }
  ) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Could not update project.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteProject(id: string, title: string) {
    if (!confirm(`Delete "${title}" permanently from the database?`)) return;
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Could not delete project.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateStudent(
    id: string,
    payload: { level?: string | null; isAdmin?: boolean; newPassword?: string }
  ) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/students/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Could not update student.");
        return;
      }
      setNotice("Student record updated.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteStudent(id: string, name: string) {
    if (!confirm(`Delete "${name}" and all their projects/votes permanently?`)) return;
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/students/${id}`, { method: "DELETE" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Could not delete student.");
        return;
      }
      setNotice(`Removed ${name}.`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function resetStudentPassword(id: string, name: string) {
    const newPassword = prompt(`Enter a new password (min 6 chars) for ${name}:`);
    if (!newPassword) return;
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    await updateStudent(id, { newPassword });
  }

  async function triggerRollover() {
    if (!confirm("Crown the #1 approved project and start the next weekly cycle?")) return;
    setBusyId("rollover");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/rollover", { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Could not roll over cycle.");
        return;
      }
      setNotice("Cycle rolled over successfully.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="border-b border-border bg-card/60 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="glass rounded-3xl border-amber-500/30 p-5 sm:p-7">
          {/* Admin Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <ShieldCheck className="h-5 w-5" weight="fill" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-400">
                  Admin Workspace · {adminName}
                </p>
                <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                  Database &amp; Chapter Control
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
              <span className="rounded-full border border-border bg-muted px-3 py-1">
                {pendingProjects.length} pending
              </span>
              <span className="rounded-full border border-border bg-muted px-3 py-1">
                {allProjects.length} projects
              </span>
              <span className="rounded-full border border-border bg-muted px-3 py-1">
                {allStudents.length} ASENgites
              </span>
            </div>
          </div>

          {/* Admin Section Tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("projects")}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                tab === "projects"
                  ? "liquid-btn"
                  : "border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              Projects &amp; Approvals ({pendingProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("students")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                tab === "students"
                  ? "liquid-btn"
                  : "border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              Registered ASENgites ({allStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("cycle")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                tab === "cycle"
                  ? "liquid-btn"
                  : "border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              <Trophy className="h-3.5 w-3.5" />
              Cycle &amp; Rollover
            </button>
          </div>

          {error && (
            <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-400">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-400">
              {notice}
            </p>
          )}

          {/* TAB 1: PROJECTS & APPROVALS */}
          {tab === "projects" && (
            <div className="mt-6 space-y-8">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Pending Approvals ({pendingProjects.length})
                </h3>
                {pendingProjects.length === 0 ? (
                  <p className="mt-3 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                    No pending submissions right now.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3">
                    {pendingProjects.map((p) => {
                      const busy = busyId === p.id;
                      return (
                        <div
                          key={p.id}
                          className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar
                              name={p.builder.fullName}
                              mediaId={p.builder.avatarMediaId}
                              className="h-10 w-10 shrink-0 text-xs"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/project/${p.slug}`}
                                className="inline-flex items-center gap-1 font-display text-sm font-bold hover:underline"
                              >
                                <span className="truncate">{p.title}</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                              </Link>
                              <p className="truncate text-xs text-muted-foreground">
                                {p.tagline}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-subtle">
                                {p.builder.fullName} · {p.builder.matricNumber}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => patchProject(p.id, { approved: true })}
                              className="liquid-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
                            >
                              {busy ? (
                                <CircleNotch className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle className="h-3.5 w-3.5 text-emerald-400" weight="fill" />
                              )}
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => deleteProject(p.id, p.title)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                            >
                              <Trash className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    All Projects in Database ({filteredProjects.length})
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
                    <input
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Filter projects..."
                      className="frost-pill !py-1.5 !pl-8 text-xs"
                    />
                  </div>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {filteredProjects.map((p) => {
                    const busy = busyId === p.id;
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/project/${p.slug}`}
                            className="block truncate font-display text-sm font-semibold hover:underline"
                          >
                            {p.title}
                          </Link>
                          <p className="truncate font-mono text-[11px] text-subtle">
                            {p.builder.fullName} · {p.voteCount} votes ·{" "}
                            {p.disqualified
                              ? "disqualified"
                              : p.approved
                                ? "approved"
                                : "pending"}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => patchProject(p.id, { approved: !p.approved })}
                            title={p.approved ? "Unapprove" : "Approve"}
                            className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] text-muted-foreground hover:text-foreground disabled:opacity-50"
                          >
                            {p.approved ? "Hide" : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              patchProject(p.id, { disqualified: !p.disqualified })
                            }
                            title={p.disqualified ? "Restore" : "Disqualify"}
                            className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-50"
                          >
                            <Prohibit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => deleteProject(p.id, p.title)}
                            aria-label={`Delete ${p.title}`}
                            className="rounded-full border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                          >
                            {busy ? (
                              <CircleNotch className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: REGISTERED ASENGITES LEVEL BY LEVEL */}
          {tab === "students" && (
            <div className="mt-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap gap-1.5">
                  {LEVEL_TABS.map((lt) => (
                    <button
                      key={lt.key}
                      type="button"
                      onClick={() => setLevelFilter(lt.key)}
                      className={cn(
                        "rounded-full border px-3 py-1 font-mono text-[11px] transition-colors",
                        levelFilter === lt.key
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {lt.label} ({levelCounts[lt.key] ?? 0})
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
                  <input
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search name or matric..."
                    className="frost-pill !py-1.5 !pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-2.5">
                {filteredStudents.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                    No registered ASENgites match this filter.
                  </p>
                ) : (
                  filteredStudents.map((s) => {
                    const busy = busyId === s.id;
                    const isSelf = s.id === adminId;
                    return (
                      <div
                        key={s.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-muted/30 p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            name={s.fullName}
                            mediaId={s.avatarMediaId}
                            className="h-9 w-9 shrink-0 text-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/builder/${s.matricNumber.replaceAll("/", "-")}`}
                                className="truncate font-display text-sm font-bold hover:underline"
                              >
                                {s.fullName}
                              </Link>
                              {s.isAdmin && (
                                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-400">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            <p className="truncate font-mono text-[11px] text-subtle">
                              {s.matricNumber} · {s.projectCount} builds · {s.voteCount} votes ·{" "}
                              {s.hasPassword ? "password set" : "no password"}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Level for ${s.fullName}`}
                            value={s.level ?? ""}
                            disabled={busy}
                            onChange={(e) =>
                              updateStudent(s.id, { level: e.target.value || null })
                            }
                            className="rounded-full border border-border bg-card px-3 py-1 font-mono text-[11px] text-foreground outline-none"
                          >
                            <option value="">No level</option>
                            <option value="100">100L</option>
                            <option value="200">200L</option>
                            <option value="300">300L</option>
                            <option value="400">400L</option>
                            <option value="500">500L</option>
                          </select>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => resetStudentPassword(s.id, s.fullName)}
                            title="Reset password"
                            className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-50"
                          >
                            <Key className="h-3 w-3" />
                            Reset PW
                          </button>

                          {!isSelf && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => deleteStudent(s.id, s.fullName)}
                              aria-label={`Delete ${s.fullName}`}
                              className="rounded-full border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                            >
                              {busy ? (
                                <CircleNotch className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CYCLE & ROLLOVER */}
          {tab === "cycle" && (
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-border bg-muted/30 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  Active Cycle
                </p>
                <p className="mt-1 font-display text-lg font-bold">{cycleLabel}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Rolling over locks this cycle, crowns the #1 approved project, and
                  opens next week.
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === "rollover"}
                onClick={triggerRollover}
                className="liquid-btn inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                {busyId === "rollover" ? (
                  <CircleNotch className="h-4 w-4 animate-spin" />
                ) : (
                  <Trophy className="h-4 w-4" />
                )}
                Roll over week
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
