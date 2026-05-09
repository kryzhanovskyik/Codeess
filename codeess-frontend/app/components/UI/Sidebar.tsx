"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Blocks,
  FolderOpen,
  LayoutDashboard,
  Settings,
  HelpCircle,
  User,
} from "lucide-react";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/projects" },
  { icon: FolderOpen, label: "Projects", href: "/projects" },
];

const bottomItems = [
  { icon: HelpCircle, label: "Guide", href: "/guide" },
  { icon: Settings, label: "Settings", href: "#" },
  { icon: User, label: "Sign In", href: "/auth/login" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="fixed left-0 top-0 h-full flex flex-col items-center py-4 z-40"
      style={{
        width: "var(--sidebar-width)",
        background: "var(--surface)",
        borderRight: "1px solid var(--border-subtle)",
      }}
      suppressHydrationWarning
    >
      {/* Logo */}
      <Link
        href="/"
        className="w-10 h-10 rounded-xl flex items-center justify-center mb-6 transition-all"
        style={{ background: "var(--primary)" }}
        title="Codeess Home"
        suppressHydrationWarning
      >
        <Blocks className="w-5 h-5 text-white" suppressHydrationWarning />
      </Link>

      {/* Divider */}
      <div className="w-8 h-px mb-4" style={{ background: "var(--border-subtle)" }} suppressHydrationWarning />

      {/* Nav items */}
      <nav className="flex flex-col items-center gap-1 flex-1">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              title={item.label}
              className="w-10 h-10 rounded-lg flex items-center justify-center transition-all group relative"
              style={{
                background: active ? "rgba(99,102,241,0.15)" : "transparent",
                color: active ? "var(--primary)" : "var(--text-dim)",
              }}
              suppressHydrationWarning
            >
              <item.icon className="w-5 h-5" suppressHydrationWarning />
              {/* Tooltip */}
              <span
                className="absolute left-14 text-xs px-2 py-1 rounded-md pointer-events-none whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity"
                style={{
                  background: "var(--surface-elevated)",
                  color: "var(--text)",
                  border: "1px solid var(--border)",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                  zIndex: 100,
                }}
                suppressHydrationWarning
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom items */}
      <div className="flex flex-col items-center gap-1">
        {bottomItems.map((item) => {
          const active = item.href !== "#" && pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              title={item.label}
              className="w-10 h-10 rounded-lg flex items-center justify-center transition-all group relative"
              style={{
                background: active ? "rgba(99,102,241,0.15)" : "transparent",
                color: active ? "var(--primary)" : "var(--text-dim)",
              }}
              suppressHydrationWarning
            >
              <item.icon className="w-5 h-5" suppressHydrationWarning />
              <span
                className="absolute left-14 text-xs px-2 py-1 rounded-md pointer-events-none whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity"
                style={{
                  background: "var(--surface-elevated)",
                  color: "var(--text)",
                  border: "1px solid var(--border)",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                  zIndex: 100,
                }}
                suppressHydrationWarning
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
