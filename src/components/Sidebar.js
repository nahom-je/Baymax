"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  MessageCircle, LayoutDashboard, CheckSquare, Heart,
  DollarSign, PenLine, FolderOpen, Settings,
  Moon, Sun, Mic
} from "lucide-react";

const navItems = [
  { href: "/chat", icon: MessageCircle, label: "Chat" },
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/tasks", icon: CheckSquare, label: "Tasks" },
  { href: "/budget", icon: DollarSign, label: "Budget" },
  { href: "/content", icon: PenLine, label: "Content" },
  { href: "/obsidian", icon: FolderOpen, label: "Obsidian" },
  { href: "/voice", icon: Mic, label: "Voice Mode" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    if (document.documentElement.classList.contains("dark")) {
      setTheme("dark");
    }
  }, []);

  const toggleTheme = () => {
    const isDark = theme === "dark";
    if (isDark) {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
      setTheme("light");
    } else {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
      setTheme("dark");
    }
  };

  return (
    <aside className="sidebar">
      {/* Baymax Avatar */}
      <div className="animate-float" style={{ marginBottom: "1rem" }}>
        <BaymaxIcon />
      </div>

      <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", flex: 1 }}>
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className={`sidebar-item ${pathname.startsWith(href) ? "active" : ""}`}
            title={label}
          >
            <Icon size={20} />
          </Link>
        ))}
      </div>

      <button
        onClick={toggleTheme}
        className="sidebar-item"
        style={{ background: "transparent", border: "none", marginTop: "auto", marginBottom: "0.5rem" }}
        title="Toggle Theme"
      >
        {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
      </button>

      {/* Bottom red heart */}
      <div style={{ color: "var(--red)" }} className="animate-pulse-heart">
        <Heart size={18} fill="currentColor" />
      </div>
    </aside>
  );
}

function BaymaxIcon() {
  return (
    <div style={{
      width: 44, height: 44, borderRadius: "50%",
      background: "var(--white)", border: "2px solid var(--cream-dark)",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", gap: 3,
      boxShadow: "0 2px 12px rgba(0,0,0,0.1)",
      overflow: "hidden", position: "relative"
    }}>
      {/* Eyes */}
      <div style={{ display: "flex", gap: 7, marginTop: 6 }}>
        <div className="animate-blink" style={{
          width: 7, height: 7, borderRadius: "50%", background: "var(--black)"
        }} />
        <div className="animate-blink" style={{
          width: 7, height: 7, borderRadius: "50%", background: "var(--black)",
          animationDelay: "0.1s"
        }} />
      </div>
      {/* Red arc smile */}
      <div style={{
        width: 18, height: 8,
        borderBottom: "2.5px solid #CA1F26",
        borderLeft: "2px solid #CA1F26",
        borderRight: "2px solid #CA1F26",
        borderRadius: "0 0 12px 12px",
        marginTop: 1,
      }} />
    </div>
  );
}
