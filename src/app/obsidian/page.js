"use client";
import { useState, useEffect } from "react";
import { FolderOpen, ChevronRight, File, Folder, ArrowLeft, Plus, Save } from "lucide-react";

export default function ObsidianPage() {
  const [path, setPath] = useState("");
  const [items, setItems] = useState([]);
  const [fileContent, setFileContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newContent, setNewContent] = useState("");
// saved state removed as it was unused

  async function browse(p) {
    setLoading(true);
    setFileContent(null);
    try {
      const res = await fetch(`/api/obsidian?path=${encodeURIComponent(p)}`);
      const data = await res.json();
      if (data.items) {
        setItems(data.items);
        setPath(p);
      } else if (data.content !== undefined) {
        setFileContent(data.content);
        setPath(p);
      }
    } catch { }
    setLoading(false);
  }

  useEffect(() => { 
    browse(""); 
  }, []);

  function goUp() {
    const parts = path.split("/").filter(Boolean);
    parts.pop();
    browse(parts.join("/"));
  }

  async function createNote() {
    if (!newName.trim()) return;
    const notePath = path ? `${path}/${newName}.md` : `${newName}.md`;
    await fetch("/api/obsidian", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: notePath, content: newContent || `# ${newName}\n\n*Created by Baymax ❤️*\n` }),
    });
    setCreating(false);
    setNewName("");
    setNewContent("");
    browse(path);
  }

  const breadcrumbs = path.split("/").filter(Boolean);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
        <div style={{ width: 48, height: 48, borderRadius: "16px", background: "#ede9fe", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <FolderOpen size={24} color="#7c3aed" />
        </div>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Obsidian Vault</h1>
          <p style={{ color: "var(--gray)", fontSize: "0.88rem" }}>C:\Users\hp\Documents\Nahom-Vault</p>
        </div>
      </div>

      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <button onClick={() => browse("")} style={{ background: "none", border: "none", fontFamily: "Nunito, sans-serif", fontWeight: 700, color: "var(--red)", cursor: "pointer", fontSize: "0.88rem" }}>
          Vault
        </button>
        {breadcrumbs.map((crumb, i) => (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
            <ChevronRight size={14} color="var(--gray)" />
            <button onClick={() => browse(breadcrumbs.slice(0, i + 1).join("/"))} style={{ background: "none", border: "none", fontFamily: "Nunito, sans-serif", fontWeight: 700, color: i === breadcrumbs.length - 1 ? "var(--black)" : "var(--red)", cursor: "pointer", fontSize: "0.88rem" }}>
              {crumb}
            </button>
          </span>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem" }}>
        {path && (
          <button onClick={goUp} className="baymax-btn baymax-btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.85rem" }}>
            <ArrowLeft size={15} /> Back
          </button>
        )}
        <button onClick={() => setCreating(true)} className="baymax-btn baymax-btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.85rem" }}>
          <Plus size={15} /> New Note
        </button>
      </div>

      {/* New note form */}
      {creating && (
        <div className="baymax-card animate-fade-in-up" style={{ marginBottom: "1.25rem" }}>
          <p style={{ fontWeight: 700, marginBottom: "0.75rem" }}>Create New Note</p>
          <input placeholder="Note name (without .md)" value={newName} onChange={(e) => setNewName(e.target.value)}
            className="baymax-input" style={{ marginBottom: "0.75rem", borderRadius: "12px" }} />
          <textarea placeholder="Content (optional)" value={newContent} onChange={(e) => setNewContent(e.target.value)}
            rows={3} style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "12px", border: "1.5px solid var(--cream-dark)", fontFamily: "Nunito, sans-serif", fontSize: "0.9rem", resize: "vertical", outline: "none", marginBottom: "0.75rem" }} />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button onClick={createNote} className="baymax-btn baymax-btn-primary" style={{ fontSize: "0.85rem" }}><Save size={14} /> Create</button>
            <button onClick={() => setCreating(false)} className="baymax-btn baymax-btn-ghost" style={{ fontSize: "0.85rem" }}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "var(--gray)" }}>
          <RefreshCw size={24} className="animate-spin-slow" style={{ margin: "0 auto 0.75rem" }} />
          <p>Loading vault...</p>
        </div>
      ) : fileContent !== null ? (
        <div className="baymax-card">
          <p style={{ fontWeight: 700, marginBottom: "0.75rem", fontSize: "0.88rem", color: "var(--gray)" }}>{path}</p>
          <div style={{ background: "var(--cream)", borderRadius: "16px", padding: "1.25rem", maxHeight: "60vh", overflowY: "auto" }}>
            <pre style={{ fontFamily: "monospace", fontSize: "0.87rem", lineHeight: 1.75, whiteSpace: "pre-wrap", color: "var(--black)" }}>
              {fileContent}
            </pre>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "0.75rem" }}>
          {items.map((item) => (
            <button key={item.path} onClick={() => browse(item.path)}
              style={{
                display: "flex", alignItems: "center", gap: "0.625rem",
                background: "var(--white)", borderRadius: "16px", padding: "0.875rem 1.1rem",
                border: "1px solid var(--cream-dark)", cursor: "pointer",
                fontFamily: "Nunito, sans-serif", fontSize: "0.88rem", fontWeight: 600,
                color: "var(--black)", textAlign: "left", transition: "all 0.2s",
                boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--red)"; e.currentTarget.style.color = "var(--red)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--cream-dark)"; e.currentTarget.style.color = "var(--black)"; }}
            >
              {item.isDir
                ? <Folder size={18} color="#7c3aed" fill="#ede9fe" />
                : <File size={18} color="var(--gray)" />}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RefreshCw({ size, className, style }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>;
}
