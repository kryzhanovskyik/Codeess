import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen"
      style={{ background: "var(--bg)", color: "var(--text)" }}
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
        style={{ background: "var(--surface-elevated)" }}
      >
        <SearchX className="w-8 h-8" style={{ color: "var(--text-dim)" }} />
      </div>
      <h1 className="text-4xl font-bold mb-3">Page not found</h1>
      <p className="text-lg mb-8" style={{ color: "var(--text-muted)" }}>
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        href="/projects"
        className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all"
        style={{ background: "var(--primary)", color: "#fff" }}
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </Link>
    </div>
  );
}