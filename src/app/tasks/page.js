"use client";
import { useState, useEffect } from "react";
import { CheckSquare, Plus, Trash2, Check, FolderOpen } from "lucide-react";

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/tasks")
      .then(res => res.json())
      .then(data => {
        if (data.tasks) setTasks(data.tasks);
      })
      .catch(() => {});
  }, []);

  function addTask() {
    if (!input.trim()) return;
    fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: input.trim() })
    })
      .then(r => r.json())
      .then(d => {
        if (d.success) setTasks(prev => [...prev, d.task]);
      });
    setInput("");
  }

  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
    fetch("/api/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, updates: { done: !task.done } })
    });
  }

  function deleteTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id));
    fetch(`/api/tasks?id=${id}`, { method: "DELETE" });
  }

  async function exportToObsidian() {
    const today = new Date().toISOString().split("T")[0];
    const content = `# Tasks — ${today}\n\n${tasks.map(t => `- [${t.done ? "x" : " "}] ${t.text}`).join("\n")}\n\n*Exported by Baymax ❤️*`;
    await fetch("/api/obsidian", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: `01-Tasks/${today}-tasks.md`, content }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  const pending = tasks.filter(t => !t.done);
  const done = tasks.filter(t => t.done);

  return (
    <div style={{ maxWidth: "640px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
        <div style={{ width: 48, height: 48, borderRadius: "16px", background: "#ede9fe", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckSquare size={24} color="#7c3aed" />
        </div>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Tasks</h1>
          <p style={{ color: "var(--gray)", fontSize: "0.88rem" }}>{pending.length} task{pending.length !== 1 ? "s" : ""} remaining</p>
        </div>
        <button onClick={exportToObsidian} className="baymax-btn baymax-btn-ghost" style={{ marginLeft: "auto", gap: "0.5rem" }}>
          <FolderOpen size={16} />
          {saved ? "Saved ✓" : "Export to Obsidian"}
        </button>
      </div>

      {/* Input */}
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "2rem" }}>
        <input
          className="baymax-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTask()}
          placeholder="Add a new task..."
        />
        <button onClick={addTask} className="baymax-btn baymax-btn-primary" style={{ flexShrink: 0 }}>
          <Plus size={18} />
          Add
        </button>
      </div>

      {/* Task list */}
      {tasks.length === 0 && (
        <div style={{ textAlign: "center", padding: "3rem", color: "var(--gray)" }}>
          <span style={{ fontSize: "3rem" }}>📋</span>
          <p style={{ marginTop: "1rem", fontWeight: 600 }}>No tasks yet. You are doing very well!</p>
          <p style={{ fontSize: "0.85rem", marginTop: "0.25rem" }}>Add your first task above.</p>
        </div>
      )}

      {pending.map(task => (
        <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
      ))}

      {done.length > 0 && (
        <>
          <p style={{ fontSize: "0.82rem", color: "var(--gray)", fontWeight: 700, margin: "1.5rem 0 0.75rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Completed ({done.length})
          </p>
          {done.map(task => (
            <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
          ))}
        </>
      )}
    </div>
  );
}

function TaskItem({ task, onToggle, onDelete }) {
  return (
    <div className="animate-fade-in-up" style={{
      display: "flex", alignItems: "center", gap: "0.875rem",
      background: "var(--white)", borderRadius: "16px",
      padding: "0.875rem 1.1rem", marginBottom: "0.6rem",
      border: "1px solid var(--cream-dark)",
      boxShadow: "0 1px 8px rgba(0,0,0,0.04)",
      transition: "opacity 0.2s",
      opacity: task.done ? 0.6 : 1,
    }}>
      <button
        onClick={() => onToggle(task.id)}
        style={{
          width: 26, height: 26, borderRadius: "8px", flexShrink: 0,
          border: task.done ? "none" : "2px solid var(--cream-dark)",
          background: task.done ? "var(--red)" : "transparent",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.2s",
        }}
      >
        {task.done && <Check size={14} color="white" strokeWidth={3} />}
      </button>
      <span style={{
        flex: 1, fontSize: "0.95rem", fontWeight: 500,
        textDecoration: task.done ? "line-through" : "none",
        color: task.done ? "var(--gray)" : "var(--black)",
      }}>
        {task.text}
      </span>
      <span style={{ fontSize: "0.75rem", color: "var(--gray)" }}>{task.createdAt}</span>
      <button onClick={() => onDelete(task.id)} style={{
        background: "none", border: "none", cursor: "pointer",
        color: "var(--gray)", padding: "0.25rem", borderRadius: "8px",
        transition: "color 0.2s"
      }}
        onMouseEnter={(e) => e.currentTarget.style.color = "var(--red)"}
        onMouseLeave={(e) => e.currentTarget.style.color = "var(--gray)"}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
