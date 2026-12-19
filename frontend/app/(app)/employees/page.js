"use client";

import { useEffect, useState } from "react";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/employees");
      if (!res.ok) throw new Error("Failed to load employees");
      setEmployees(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addEmployee(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to add employee");
      }
      const created = await res.json();
      setEmployees((prev) => [...prev, created]);
      setName("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeEmployee(employee) {
    if (!window.confirm(`Remove ${employee.name}?`)) return;
    setError(null);
    try {
      const res = await fetch(`/api/employees/${employee.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove employee");
      setEmployees((prev) => prev.filter((item) => item.id !== employee.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Employees</h1>
          <p className="subtitle">Manage who appears on the daily roster.</p>
        </div>
      </div>

      <form className="add-form" onSubmit={addEmployee}>
        <input
          type="text"
          placeholder="Employee name"
          aria-label="Employee name"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !name.trim()}>
          Add
        </button>
      </form>

      {error && (
        <p className="notice error" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </p>
      )}

      {loading ? (
        <div className="card empty">Loading…</div>
      ) : employees.length === 0 ? (
        <div className="card empty">
          <h2>No employees yet</h2>
          <p>Add your first team member using the form above.</p>
        </div>
      ) : (
        <ul className="employee-list">
          {employees.map((employee) => (
            <li key={employee.id}>
              <span className="employee-name">
                <span className="avatar" aria-hidden="true">
                  {employee.name.slice(0, 1).toUpperCase()}
                </span>
                {employee.name}
              </span>
              <button
                className="btn btn-danger"
                onClick={() => removeEmployee(employee)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
