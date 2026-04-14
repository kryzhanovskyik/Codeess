import Link from "next/link";
import {
  Blocks,
  ArrowRight,
  Code2,
  Repeat2,
  GitBranch,
  FunctionSquare,
  Box,
  Terminal,
  Zap,
  Users,
  Lock,
  ChevronRight,
  Database,
  Calendar,
  LayoutTemplate,
} from "lucide-react";

const blockTypes = [
  {
    icon: Code2,
    label: "Variables",
    description: "Create and manage variables with type inference",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.08)",
    border: "rgba(245,158,11,0.25)",
  },
  {
    icon: Repeat2,
    label: "Loops",
    description: "For loops, while loops and list comprehensions",
    color: "#10b981",
    bg: "rgba(16,185,129,0.08)",
    border: "rgba(16,185,129,0.25)",
  },
  {
    icon: GitBranch,
    label: "Conditions",
    description: "If / elif / else branching logic",
    color: "#3b82f6",
    bg: "rgba(59,130,246,0.08)",
    border: "rgba(59,130,246,0.25)",
  },
  {
    icon: FunctionSquare,
    label: "Functions",
    description: "Define reusable functions with parameters",
    color: "#a855f7",
    bg: "rgba(168,85,247,0.08)",
    border: "rgba(168,85,247,0.25)",
  },
  {
    icon: Box,
    label: "Classes",
    description: "Object-oriented programming with classes",
    color: "#f43f5e",
    bg: "rgba(244,63,94,0.08)",
    border: "rgba(244,63,94,0.25)",
  },
  {
    icon: Terminal,
    label: "Output",
    description: "Print statements and output formatting",
    color: "#06b6d4",
    bg: "rgba(6,182,212,0.08)",
    border: "rgba(6,182,212,0.25)",
  },
  {
    icon: Database,
    label: "Data Blocks",
    description: "HTTP requests, JSON parsing and CSV reading — no code",
    color: "#0ea5e9",
    bg: "rgba(14,165,233,0.08)",
    border: "rgba(14,165,233,0.25)",
  },
  {
    icon: LayoutTemplate,
    label: "Import Module",
    description: "Import Python modules and use their functions in your pipeline",
    color: "#6366f1",
    bg: "rgba(99,102,241,0.08)",
    border: "rgba(99,102,241,0.25)",
  },
];

const features = [
  {
    icon: Zap,
    title: "No code required",
    description: "Build complete Python programs by connecting visual blocks — no syntax errors, no frustration.",
  },
  {
    icon: Database,
    title: "Data Automation",
    description: "Read CSVs, call REST APIs, parse JSON — automate real data pipelines without a single line of code.",
    color: "#0ea5e9",
  },
  {
    icon: Calendar,
    title: "Scheduled Runs",
    description: "Schedule any module to run hourly, daily, or weekly. Fully automated, no manual triggers needed.",
    color: "#22c55e",
  },
  {
    icon: Blocks,
    title: "Full Python support",
    description: "Coverage for all core Python constructs: variables, loops, conditions, functions, and OOP.",
  },
  {
    icon: Users,
    title: "Team collaboration",
    description: "Share projects with your team, work together on the same module in real time.",
  },
  {
    icon: Lock,
    title: "Secure execution",
    description: "Run your programs in an isolated sandbox — safe, fast, and scalable cloud execution.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg)", color: "var(--text)" }}>
      {/* Nav */}
      <nav
        className="flex items-center justify-between px-6 py-4 border-b"
        style={{ borderColor: "var(--border-subtle)", background: "rgba(14,14,16,0.8)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50 }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "var(--primary)" }}
          >
            <Blocks className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-semibold tracking-tight" style={{ color: "var(--text)" }}>
            Codeess
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/templates"
            className="hidden sm:block text-sm px-4 py-1.5 rounded-md transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            Templates
          </Link>
          <Link
            href="/projects"
            className="hidden sm:block text-sm px-4 py-1.5 rounded-md transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            Sign In
          </Link>
          <Link
            href="/projects"
            className="text-sm px-4 py-2 rounded-md font-medium transition-all btn-primary-glow"
            style={{ background: "var(--primary)", color: "#fff" }}
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-4 sm:px-6 pt-16 sm:pt-24 pb-16 sm:pb-20 text-center">
        <div
          className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full mb-6 sm:mb-8 font-medium"
          style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)", color: "var(--primary)" }}
        >
          <Zap className="w-3 h-3" />
          Automate your work. No code.
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-5 sm:mb-6 max-w-4xl leading-tight">
          Build Python automations
          <span className="block sm:inline"><> </><span className="gradient-text">by dragging blocks</span></span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl max-w-2xl mb-8 sm:mb-10 leading-relaxed" style={{ color: "var(--text-muted)" }}>
          Read CSVs, call APIs, send data — no syntax, no frustration.
          Run pipelines on a schedule or instantly.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <Link
            href="/projects"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-lg font-semibold text-white transition-all btn-primary-glow"
            style={{ background: "var(--primary)" }}
          >
            Start Building
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/templates"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-lg font-medium transition-colors"
            style={{ color: "var(--text-muted)", border: "1px solid var(--border)", background: "transparent" }}
          >
            <LayoutTemplate className="w-4 h-4" />
            Browse Templates
          </Link>
          <Link
            href="/projects"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-lg font-medium transition-colors"
            style={{ color: "var(--text-muted)", border: "1px solid var(--border)", background: "transparent" }}
          >
            View Projects
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Editor Preview */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-20 max-w-6xl mx-auto">
        <div
          className="rounded-2xl overflow-hidden border"
          style={{ border: "1px solid var(--border)", background: "var(--surface)" }}
        >
          {/* Fake window chrome */}
          <div
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{ borderColor: "var(--border-subtle)", background: "var(--surface-elevated)" }}
          >
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: "#ef4444" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#f59e0b" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#22c55e" }} />
            </div>
            <div
              className="text-xs px-3 py-1 rounded-md"
              style={{ background: "var(--surface)", color: "var(--text-muted)" }}
            >
              data_pipeline / fetch_and_process
            </div>
            <div className="flex items-center gap-2">
              <div
                className="text-xs px-2 py-1 rounded-md"
                style={{ background: "rgba(14,165,233,0.15)", color: "#0ea5e9", border: "1px solid rgba(14,165,233,0.3)" }}
              >
                ⏰ Daily 09:00
              </div>
              <div
                className="text-xs px-3 py-1 rounded-md font-medium"
                style={{ background: "var(--primary)", color: "#fff" }}
              >
                ▶ Run
              </div>
            </div>
          </div>

          {/* Fake canvas with blocks — desktop: absolute layout, mobile: stacked list */}
          {/* Desktop canvas */}
          <div className="hidden md:block canvas-grid" style={{ minHeight: "400px", position: "relative", padding: "2rem" }}>

            {/* Block 1 — Import */}
            <div
              className="absolute flex items-stretch rounded-lg overflow-hidden block-shadow"
              style={{ top: 30, left: 80, minWidth: 240 }}
            >
              <div className="w-1.5 rounded-l-lg" style={{ background: "#6366f1" }} />
              <div style={{ background: "var(--surface-elevated)", flex: 1 }}>
                <div className="flex items-center gap-2 px-3 py-2 text-xs border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <LayoutTemplate className="w-3.5 h-3.5" style={{ color: "#6366f1" }} />
                  <span style={{ color: "#6366f1" }} className="font-medium">Import Module</span>
                </div>
                <div className="px-3 py-2.5 font-mono text-sm" style={{ color: "var(--text)" }}>
                  <span style={{ color: "#3b82f6" }}>import </span>
                  <span style={{ color: "#6366f1" }}>json</span>
                </div>
              </div>
            </div>

            {/* Block 2 — HTTP GET */}
            <div
              className="absolute flex items-stretch rounded-lg overflow-hidden block-shadow"
              style={{ top: 30, left: 380, minWidth: 280 }}
            >
              <div className="w-1.5 rounded-l-lg" style={{ background: "#22c55e" }} />
              <div style={{ background: "var(--surface-elevated)", flex: 1 }}>
                <div className="flex items-center gap-2 px-3 py-2 text-xs border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <Database className="w-3.5 h-3.5" style={{ color: "#22c55e" }} />
                  <span style={{ color: "#22c55e" }} className="font-medium">HTTP GET</span>
                </div>
                <div className="px-3 py-2.5 font-mono text-sm" style={{ color: "var(--text)" }}>
                  <span style={{ color: "#0ea5e9" }}>url</span>
                  <span style={{ color: "var(--text-muted)" }}> = </span>
                  <span style={{ color: "#22c55e" }}>&quot;api.example.com&quot;</span>
                </div>
              </div>
            </div>

            {/* Block 3 — JSON Parse */}
            <div
              className="absolute flex items-stretch rounded-lg overflow-hidden block-shadow"
              style={{ top: 155, left: 180, minWidth: 270 }}
            >
              <div className="w-1.5 rounded-l-lg" style={{ background: "#0ea5e9" }} />
              <div style={{ background: "var(--surface-elevated)", flex: 1 }}>
                <div className="flex items-center gap-2 px-3 py-2 text-xs border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <Code2 className="w-3.5 h-3.5" style={{ color: "#0ea5e9" }} />
                  <span style={{ color: "#0ea5e9" }} className="font-medium">JSON Parse</span>
                </div>
                <div className="px-3 py-2.5 font-mono text-sm" style={{ color: "var(--text)" }}>
                  <span style={{ color: "#f59e0b" }}>data</span>
                  <span style={{ color: "var(--text-muted)" }}> = </span>
                  <span style={{ color: "#a855f7" }}>json.loads</span>
                  <span style={{ color: "var(--text)" }}>(raw)</span>
                </div>
              </div>
            </div>

            {/* Block 4 — For loop over results */}
            <div
              className="absolute flex items-stretch rounded-lg overflow-hidden block-shadow"
              style={{ top: 155, left: 510, minWidth: 260 }}
            >
              <div className="w-1.5 rounded-l-lg" style={{ background: "#10b981" }} />
              <div style={{ background: "var(--surface-elevated)", flex: 1 }}>
                <div className="flex items-center gap-2 px-3 py-2 text-xs border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <Repeat2 className="w-3.5 h-3.5" style={{ color: "#10b981" }} />
                  <span style={{ color: "#10b981" }} className="font-medium">For Each</span>
                </div>
                <div className="px-3 py-2.5 font-mono text-sm" style={{ color: "var(--text)" }}>
                  <span style={{ color: "#3b82f6" }}>for</span>
                  <span style={{ color: "#06b6d4" }}> item </span>
                  <span style={{ color: "#3b82f6" }}>in</span>
                  <span style={{ color: "#f59e0b" }}> data</span>
                </div>
              </div>
            </div>

            {/* Block 5 — Print output */}
            <div
              className="absolute flex items-stretch rounded-lg overflow-hidden block-shadow"
              style={{ top: 285, left: 310, minWidth: 250 }}
            >
              <div className="w-1.5 rounded-l-lg" style={{ background: "#06b6d4" }} />
              <div style={{ background: "var(--surface-elevated)", flex: 1 }}>
                <div className="flex items-center gap-2 px-3 py-2 text-xs border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <Terminal className="w-3.5 h-3.5" style={{ color: "#06b6d4" }} />
                  <span style={{ color: "#06b6d4" }} className="font-medium">Print</span>
                </div>
                <div className="px-3 py-2.5 font-mono text-sm" style={{ color: "var(--text)" }}>
                  <span style={{ color: "#a855f7" }}>print</span>
                  <span style={{ color: "var(--text)" }}>(</span>
                  <span style={{ color: "#f59e0b" }}>item</span>
                  <span style={{ color: "var(--text-muted)" }}>[</span>
                  <span style={{ color: "#22c55e" }}>&quot;name&quot;</span>
                  <span style={{ color: "var(--text-muted)" }}>]</span>
                  <span style={{ color: "var(--text)" }}>)</span>
                </div>
              </div>
            </div>

            {/* Connectors */}
            <svg
              className="absolute pointer-events-none"
              style={{ top: 0, left: 0, width: "100%", height: "100%" }}
            >
              {/* Import → JSON Parse */}
              <path
                d="M 320 68 C 360 68, 220 120, 180 155"
                fill="none"
                stroke="rgba(99,102,241,0.4)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              {/* HTTP GET → JSON Parse */}
              <path
                d="M 380 68 C 340 68, 340 120, 310 155"
                fill="none"
                stroke="rgba(34,197,94,0.4)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              {/* JSON Parse → For Each */}
              <path
                d="M 450 185 C 490 185, 490 185, 510 185"
                fill="none"
                stroke="rgba(14,165,233,0.4)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              {/* For Each → Print */}
              <path
                d="M 640 185 C 680 185, 450 260, 430 285"
                fill="none"
                stroke="rgba(16,185,129,0.4)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            </svg>
          </div>

          {/* Mobile pipeline — stacked blocks */}
          <div className="md:hidden canvas-grid p-4 flex flex-col gap-3">
            {[
              { color: "#6366f1", Icon: LayoutTemplate, label: "Import Module", code: <><span style={{color:"#3b82f6"}}>import </span><span style={{color:"#6366f1"}}>json</span></> },
              { color: "#22c55e", Icon: Database, label: "HTTP GET", code: <><span style={{color:"#0ea5e9"}}>url</span><span style={{color:"var(--text-muted)"}}> = </span><span style={{color:"#22c55e"}}>&quot;api.example.com&quot;</span></> },
              { color: "#0ea5e9", Icon: Code2, label: "JSON Parse", code: <><span style={{color:"#f59e0b"}}>data</span><span style={{color:"var(--text-muted)"}}> = </span><span style={{color:"#a855f7"}}>json.loads</span><span style={{color:"var(--text)"}}>(...)</span></> },
              { color: "#10b981", Icon: Repeat2, label: "For Each", code: <><span style={{color:"#3b82f6"}}>for</span><span style={{color:"#06b6d4"}}> item </span><span style={{color:"#3b82f6"}}>in</span><span style={{color:"#f59e0b"}}> data</span></> },
              { color: "#06b6d4", Icon: Terminal, label: "Print", code: <><span style={{color:"#a855f7"}}>print</span><span style={{color:"var(--text)"}}>( item[</span><span style={{color:"#22c55e"}}>&quot;name&quot;</span><span style={{color:"var(--text)"}}>] )</span></> },
            ].map(({ color, Icon, label, code }) => (
              <div key={label} className="flex items-stretch rounded-lg overflow-hidden block-shadow">
                <div className="w-1.5 rounded-l-lg shrink-0" style={{ background: color }} />
                <div className="flex items-center gap-3 px-3 py-2.5 flex-1" style={{ background: "var(--surface-elevated)" }}>
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                  <span className="text-xs font-medium w-24 shrink-0" style={{ color }}>{label}</span>
                  <span className="font-mono text-xs" style={{ color: "var(--text)" }}>{code}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Block types */}
      <section className="px-4 sm:px-6 py-16 sm:py-20 max-w-6xl mx-auto">
        <div className="text-center mb-10 sm:mb-14">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4">Every building block you need</h2>
          <p className="text-base sm:text-lg" style={{ color: "var(--text-muted)" }}>
            Eight block categories covering Python fundamentals, data automation, and external imports
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {blockTypes.map((block, i) => (
            <div
              key={block.label}
              className="p-5 rounded-xl border transition-all cursor-default fade-in-up"
              style={{
                background: block.bg,
                border: `1px solid ${block.border}`,
                animationDelay: `${(i * 0.07).toFixed(2)}s`,
              }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ background: `${block.color}20` }}
                >
                  <block.icon className="w-5 h-5" style={{ color: block.color }} />
                </div>
                <h3 className="font-semibold text-base">{block.label}</h3>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {block.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section
        className="px-4 sm:px-6 py-16 sm:py-20 border-t border-b"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4">Why Codeess?</h2>
            <p className="text-base sm:text-lg" style={{ color: "var(--text-muted)" }}>
              For learners, educators, and teams who automate real work
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((f) => (
              <div key={f.title} className="flex gap-4 p-6 rounded-xl" style={{ background: "var(--surface)", border: "1px solid var(--border-subtle)" }}>
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: f.color ? `${f.color}20` : "rgba(99,102,241,0.12)" }}
                >
                  <f.icon className="w-5 h-5" style={{ color: f.color ?? "var(--primary)" }} />
                </div>
                <div>
                  <h3 className="font-semibold mb-1.5">{f.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                    {f.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 sm:px-6 py-16 sm:py-24 text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-5 sm:mb-6">
          Ready to <span className="gradient-text">automate?</span>
        </h2>
        <p className="text-base sm:text-lg mb-8 sm:mb-10 max-w-xl mx-auto" style={{ color: "var(--text-muted)" }}>
          Start from a template or build from scratch. Your automation pipeline is three clicks away.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 justify-center">
          <Link
            href="/projects"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 rounded-xl font-semibold text-white text-lg transition-all btn-primary-glow"
            style={{ background: "var(--primary)" }}
          >
            Open Projects
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            href="/templates"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 rounded-xl font-semibold text-lg transition-all"
            style={{ border: "1px solid var(--border)", color: "var(--text-muted)" }}
          >
            <LayoutTemplate className="w-5 h-5" />
            Browse Templates
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="px-6 py-8 border-t text-center text-sm"
        style={{ borderColor: "var(--border-subtle)", color: "var(--text-dim)" }}
      >
        © 2026 Codeess. Visual Python Programming.
      </footer>
    </div>
  );
}
