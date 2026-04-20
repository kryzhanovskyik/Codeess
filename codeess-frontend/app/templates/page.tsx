"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Blocks, Search } from "lucide-react";
import { TEMPLATES, templateToAST, type Template } from "@/app/lib/templates";
import { createProjectFromTemplate } from "@/app/lib/api";
import TemplateCard from "@/app/components/UI/TemplateCard";

const CATEGORIES = ["All", "Beginner", "Data", "Automation"];

export default function TemplatesPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = TEMPLATES.filter((t) => {
    const matchSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchCat =
      activeCategory === "All" ||
      t.category === activeCategory.toLowerCase() ||
      t.difficulty === activeCategory.toLowerCase();
    return matchSearch && matchCat;
  });

  const handleUse = async (template: Template) => {
    setLoadingId(template.id);
    setError(null);
    try {
      const ast = templateToAST(template);
      const { projectId, moduleId } = await createProjectFromTemplate(
        template.title,
        template.description,
        ast
      );
      router.push(`/projects/${projectId}/modules/${moduleId}`);
    } catch {
      setError("Could not create project. Are you logged in?");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)", color: "var(--text)" }}>
      {/* Nav */}
      <nav
        className="flex items-center justify-between px-6 py-4 border-b sticky top-0 z-10"
        style={{
          borderColor: "var(--border-subtle)",
          background: "rgba(14,14,16,0.85)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "var(--primary)" }}
            >
              <Blocks className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-base font-semibold" style={{ color: "var(--text)" }}>
              Codeess
            </span>
          </Link>
          <span style={{ color: "var(--text-dim)" }}>/</span>
          <span className="text-sm" style={{ color: "var(--text-muted)" }}>
            Templates
          </span>
        </div>
        <Link
          href="/projects"
          className="text-sm px-4 py-1.5 rounded-md transition-colors"
          style={{ color: "var(--text-muted)" }}
        >
          My Projects
        </Link>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold mb-3">Start from a template</h1>
          <p className="text-base" style={{ color: "var(--text-muted)" }}>
            Pick a ready-made program, click Use Template, and you&apos;re in the editor instantly.
          </p>
        </div>

        {error && (
          <div
            className="mb-6 px-4 py-3 rounded-lg text-sm"
            style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e", border: "1px solid rgba(244,63,94,0.2)" }}
          >
            {error}
          </div>
        )}

        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
              style={{ color: "var(--text-dim)" }}
            />
            <input
              type="text"
              placeholder="Search templates…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm outline-none"
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className="px-3 py-2 rounded-lg text-sm transition-all"
                style={{
                  background: activeCategory === cat ? "var(--primary)" : "var(--surface)",
                  border: activeCategory === cat ? "1px solid transparent" : "1px solid var(--border)",
                  color: activeCategory === cat ? "#fff" : "var(--text-muted)",
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <p className="text-center text-sm" style={{ color: "var(--text-dim)" }}>
            No templates match your search.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((t) => (
              <TemplateCard
                key={t.id}
                template={t}
                onUse={handleUse}
                loading={loadingId === t.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
