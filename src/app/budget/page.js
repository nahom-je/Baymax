"use client";
import { useState, useEffect } from "react";
import { DollarSign, Plus, TrendingUp, TrendingDown, Trash2 } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from "recharts";

const COLORS = ["#CA1F26", "#7c3aed", "#f59e0b", "#22c55e", "#3b82f6", "#ec4899"];

const CATEGORIES = ["Food", "Transport", "Utilities", "Entertainment", "Health", "Education", "Other"];

export default function BudgetPage() {
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({ type: "expense", amount: "", category: "Food", note: "" });

  useEffect(() => {
    fetch("/api/budget")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setEntries(d); })
      .catch(() => {});
  }, []);

  async function addEntry() {
    if (!form.amount || isNaN(form.amount)) return;
    const newEntry = {
      id: Date.now(),
      type: form.type,
      amount: parseFloat(form.amount),
      category: form.category,
      note: form.note,
      date: new Date().toLocaleDateString("en-ET"),
    };
    setEntries(prev => [...prev, newEntry]);
    setForm(prev => ({ ...prev, amount: "", note: "" }));
    
    await fetch("/api/budget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newEntry)
    });
  }

  async function deleteEntry(id) {
    setEntries(prev => prev.filter(e => e.id !== id));
    await fetch(`/api/budget?id=${id}`, { method: "DELETE" });
  }

  const income = entries.filter(e => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const expenses = entries.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0);
  const balance = income - expenses;

  // Pie chart data
  const catMap = {};
  entries.filter(e => e.type === "expense").forEach(e => {
    catMap[e.category] = (catMap[e.category] || 0) + e.amount;
  });
  const pieData = Object.entries(catMap).map(([name, value]) => ({ name, value }));

  // Bar chart: last 7 days
  const barData = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString("en-ET", { weekday: "short" });
    const dayEntries = entries.filter(e => e.date === d.toLocaleDateString("en-ET"));
    return {
      day: label,
      income: dayEntries.filter(e => e.type === "income").reduce((s, e) => s + e.amount, 0),
      expenses: dayEntries.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0),
    };
  });

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
        <div style={{ width: 48, height: 48, borderRadius: "16px", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <DollarSign size={24} color="#16a34a" />
        </div>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Budget</h1>
          <p style={{ color: "var(--gray)", fontSize: "0.88rem" }}>Personal finance tracker — ETB</p>
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", marginBottom: "2rem" }}>
        {[
          { label: "Income", value: income, icon: TrendingUp, color: "#16a34a", bg: "#dcfce7" },
          { label: "Expenses", value: expenses, icon: TrendingDown, color: "var(--red)", bg: "#fef2f2" },
          { label: "Balance", value: balance, icon: DollarSign, color: balance >= 0 ? "#16a34a" : "var(--red)", bg: balance >= 0 ? "#dcfce7" : "#fef2f2" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="baymax-card" style={{ textAlign: "center" }}>
            <div style={{ width: 44, height: 44, borderRadius: "14px", background: bg, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 0.75rem" }}>
              <Icon size={20} color={color} />
            </div>
            <p style={{ fontSize: "1.6rem", fontWeight: 800, color }}>{value.toLocaleString()} <span style={{ fontSize: "0.85rem" }}>ETB</span></p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)", fontWeight: 600 }}>{label}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: "1.5rem" }}>
        {/* Left: Add entry + list */}
        <div>
          <h2 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: "1rem" }}>Add Transaction</h2>
          <div className="baymax-card" style={{ marginBottom: "1.5rem" }}>
            {/* Type toggle */}
            <div style={{ display: "flex", background: "var(--cream)", borderRadius: "12px", padding: "4px", marginBottom: "1rem" }}>
              {["expense", "income"].map(t => (
                <button key={t} onClick={() => setForm(p => ({ ...p, type: t }))} style={{
                  flex: 1, padding: "0.5rem", borderRadius: "9px", border: "none",
                  background: form.type === t ? "var(--white)" : "transparent",
                  fontFamily: "Nunito, sans-serif", fontWeight: 700, fontSize: "0.87rem",
                  cursor: "pointer", color: form.type === t ? "var(--black)" : "var(--gray)",
                  boxShadow: form.type === t ? "var(--shadow-card)" : "none",
                  transition: "all 0.2s",
                  textTransform: "capitalize"
                }}>{t}</button>
              ))}
            </div>

            <input type="number" placeholder="Amount (ETB)" value={form.amount}
              onChange={(e) => setForm(p => ({ ...p, amount: e.target.value }))}
              className="baymax-input" style={{ marginBottom: "0.75rem", borderRadius: "12px" }}
            />

            <select value={form.category} onChange={(e) => setForm(p => ({ ...p, category: e.target.value }))}
              style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "12px", border: "1.5px solid var(--cream-dark)", fontFamily: "Nunito, sans-serif", fontSize: "0.92rem", marginBottom: "0.75rem", background: "var(--white)", color: "var(--black)", outline: "none" }}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>

            <input placeholder="Note (optional)" value={form.note}
              onChange={(e) => setForm(p => ({ ...p, note: e.target.value }))}
              className="baymax-input" style={{ marginBottom: "1rem", borderRadius: "12px" }}
            />

            <button onClick={addEntry} className="baymax-btn baymax-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
              <Plus size={16} /> Add Transaction
            </button>
          </div>

          {/* Recent entries */}
          <div style={{ maxHeight: "320px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {[...entries].reverse().map(e => (
              <div key={e.id} style={{
                background: "var(--white)", borderRadius: "12px", padding: "0.75rem 1rem",
                border: "1px solid var(--cream-dark)", display: "flex", alignItems: "center", gap: "0.75rem"
              }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: e.type === "income" ? "#22c55e" : "var(--red)" }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "0.88rem", fontWeight: 600 }}>{e.category}{e.note ? ` — ${e.note}` : ""}</p>
                  <p style={{ fontSize: "0.73rem", color: "var(--gray)" }}>{e.date}</p>
                </div>
                <p style={{ fontWeight: 800, fontSize: "0.95rem", color: e.type === "income" ? "#16a34a" : "var(--red)" }}>
                  {e.type === "income" ? "+" : "-"}{e.amount.toLocaleString()} ETB
                </p>
                <button onClick={() => deleteEntry(e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--gray)" }}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Charts */}
        <div>
          <h2 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: "1rem" }}>Spending by Category</h2>
          {pieData.length > 0 ? (
            <div className="baymax-card" style={{ marginBottom: "1.5rem" }}>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${v.toLocaleString()} ETB`} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
                {pieData.map((d, i) => (
                  <div key={d.name} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.75rem" }}>
                    <div style={{ width: 10, height: 10, borderRadius: "3px", background: COLORS[i % COLORS.length] }} />
                    <span>{d.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="baymax-card" style={{ textAlign: "center", padding: "2.5rem", marginBottom: "1.5rem", color: "var(--gray)" }}>
              <p style={{ fontSize: "2rem" }}>📊</p>
              <p>No expenses yet.</p>
            </div>
          )}

          <h2 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: "1rem" }}>Last 7 Days</h2>
          <div className="baymax-card">
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={barData} barSize={10}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--gray)" }} />
                <YAxis hide />
                <Tooltip formatter={(v) => `${v.toLocaleString()} ETB`} />
                <Bar dataKey="income" fill="#22c55e" radius={[6,6,0,0]} />
                <Bar dataKey="expenses" fill="var(--red)" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
