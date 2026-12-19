"use client";

import { useEffect, useState, useCallback } from "react";

const STATUSES = [
  { value: "present", label: "Present" },
  { value: "late", label: "Late" },
  { value: "absent", label: "Absent" },
];

function today() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export default function AttendancePage() {
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async (day) => {
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/attendance?date=${day}`);
      if (!res.ok) throw new Error("Failed to load attendance");
      const data = await res.json();
      setRows(data);
      setDraft(
        Object.fromEntries(data.map((row) => [row.id, row.status]))
      );
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(date);
  }, [date, load]);

  const counts = STATUSES.reduce((acc, { value }) => {
    acc[value] = rows.filter((row) => draft[row.id] === value).length;
    return acc;
  }, {});
  const unmarked = rows.filter((row) => !draft[row.id]).length;

  function setStatus(employeeId, status) {
    setNotice(null);
    setDraft((prev) => ({
      ...prev,
      [employeeId]: prev[employeeId] === status ? null : status,
    }));
  }

  function markAllPresent() {
    setNotice(null);
    setDraft(
      Object.fromEntries(rows.map((row) => [row.id, "present"]))
    );
  }

  async function save() {
    setSaving(true);
    setNotice(null);
    try {
      const entries = rows.map((row) => ({
        employeeId: row.id,
        status: draft[row.id] ?? null,
      }));
      const res = await fetch("/api/attendance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, entries }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to save attendance");
      }
      const data = await res.json();
      setRows(data);
      setDraft(Object.fromEntries(data.map((row) => [row.id, row.status])));
      setNotice({ type: "ok", text: "Attendance saved" });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Daily Attendance</h1>
          <p className="subtitle">Mark each employee and save the day.</p>
        </div>
        <div>
          <input
            type="date"
            aria-label="Attendance date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="card empty">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="card empty">
          <h2>No employees yet</h2>
          <p>Add your team first, then come back to mark attendance.</p>
          <a className="btn btn-primary" href="/employees" style={{ textDecoration: "none" }}>
            Add employees
          </a>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <button className="btn btn-ghost" onClick={markAllPresent}>
              Mark all present
            </button>
            <div className="stats">
              <span className="stat present">{counts.present} present</span>
              <span className="stat late">{counts.late} late</span>
              <span className="stat absent">{counts.absent} absent</span>
              {unmarked > 0 && (
                <span className="stat unmarked">{unmarked} unmarked</span>
              )}
            </div>
          </div>

          <div className="roster">
            {rows.map((row) => (
              <div className="roster-row" key={row.id}>
                <span className="roster-name">{row.name}</span>
                <div className="segmented" role="group" aria-label={`Status for ${row.name}`}>
                  {STATUSES.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      className={`${value} ${draft[row.id] === value ? "on" : ""}`}
                      aria-pressed={draft[row.id] === value}
                      onClick={() => setStatus(row.id, value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="footer-actions">
            {notice && (
              <span className={`notice ${notice.type === "error" ? "error" : ""}`}>
                {notice.text}
              </span>
            )}
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save attendance"}
            </button>
          </div>
        </>
      )}
    </>
  );
}
