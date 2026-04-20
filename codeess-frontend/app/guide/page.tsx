"use client";

import React, { useState } from "react";
import AppLayout from "@/app/components/UI/AppLayout";
import {
  BookOpen,
  Code2,
  Repeat2,
  GitBranch,
  FunctionSquare,
  Box,
  Terminal,
  MousePointerClick,
  ArrowRight,
  Play,
  Save,
  Layers,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Info,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Section {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
}

// ─── Sidebar sections ─────────────────────────────────────────────────────────

const SECTIONS: Section[] = [
  { id: "intro",      label: "Introduction",  icon: BookOpen,        color: "var(--primary)" },
  { id: "interface",  label: "Interface",     icon: Layers,          color: "var(--accent)" },
  { id: "variables",  label: "Variables",     icon: Code2,           color: "#f59e0b" },
  { id: "loops",      label: "Loops",         icon: Repeat2,         color: "#10b981" },
  { id: "conditions", label: "Conditions",    icon: GitBranch,       color: "#3b82f6" },
  { id: "functions",  label: "Functions",     icon: FunctionSquare,  color: "#a855f7" },
  { id: "classes",    label: "Classes",       icon: Box,             color: "#f43f5e" },
  { id: "output",     label: "Output",        icon: Terminal,        color: "#06b6d4" },
  { id: "workflow",   label: "Run & Save",    icon: Play,            color: "#22c55e" },
];

// ─── Small reusable parts ─────────────────────────────────────────────────────

function Chip({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
      style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}
    >
      {label}
    </span>
  );
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  return (
    <pre
      className="rounded-lg px-4 py-3 text-sm font-mono overflow-x-auto mt-2 mb-1"
      style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}
    >
      {children}
    </pre>
  );
}

function Note({ type = "info", children }: { type?: "info" | "tip" | "warn"; children: React.ReactNode }) {
  const cfg = {
    info: { icon: Info,         color: "var(--accent)",   bg: "rgba(6,182,212,0.07)",   label: "Note" },
    tip:  { icon: Lightbulb,    color: "#f59e0b",          bg: "rgba(245,158,11,0.07)", label: "Tip" },
    warn: { icon: AlertTriangle, color: "var(--error)",   bg: "rgba(239,68,68,0.07)",  label: "Warning" },
  }[type];
  const Icon = cfg.icon;
  return (
    <div
      className="flex gap-3 rounded-lg px-4 py-3 mt-3 mb-1 text-sm"
      style={{ background: cfg.bg, border: `1px solid ${cfg.color}40`, color: "var(--text-muted)" }}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" style={{ color: cfg.color }} />
      <div><span className="font-semibold" style={{ color: cfg.color }}>{cfg.label}: </span>{children}</div>
    </div>
  );
}

function MockBlock({
  label,
  code,
  color,
  indent = 0,
  children,
}: {
  label: string;
  code: string;
  color: string;
  indent?: number;
  children?: React.ReactNode;
}) {
  return (
    <div style={{ paddingLeft: indent * 16 }}>
      <div
        className="flex items-stretch rounded-lg overflow-hidden mb-1"
        style={{ background: `${color}10`, border: `1px solid ${color}30` }}
      >
        <div className="w-1 shrink-0" style={{ background: color }} />
        <div className="px-1.5 flex items-center opacity-30">
          <GripVertical className="w-3.5 h-3.5" style={{ color }} />
        </div>
        <div className="py-2 pr-3 flex-1">
          <div className="text-xs font-medium mb-0.5" style={{ color }}>{label}</div>
          <div className="font-mono text-sm" style={{ color: "var(--text)" }}>{code}</div>
        </div>
      </div>
      {children && (
        <div
          className="ml-4 pl-3 mb-1"
          style={{ borderLeft: `1px dashed ${color}40` }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="text-xl font-bold mb-4 mt-10 first:mt-0 pb-2"
      style={{ color: "var(--text)", borderBottom: "1px solid var(--border-subtle)" }}
    >
      {children}
    </h2>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-base font-semibold mt-6 mb-2" style={{ color: "var(--text)" }}>
      {children}
    </h3>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed mb-3" style={{ color: "var(--text-muted)" }}>{children}</p>;
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 mb-3">
      <div
        className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-bold mt-0.5"
        style={{ background: "var(--primary)", color: "#fff" }}
      >
        {n}
      </div>
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{children}</p>
    </div>
  );
}

// ─── Section content ──────────────────────────────────────────────────────────

function IntroSection() {
  return (
    <>
      <H2 id="intro">Introduction</H2>
      <P>
        <strong style={{ color: "var(--text)" }}>Codeess</strong> is a visual Python programming
        environment. Instead of typing code, you drag and drop <em>blocks</em> onto a canvas.
        Each block represents a real Python statement — the platform generates valid Python and runs
        it on the backend.
      </P>
      <P>
        No Python knowledge is required to get started, but understanding what each block does
        helps you build programs faster and avoid bugs.
      </P>
      <Note type="tip">
        Every block is interactive. Click any block to open its <strong>Properties panel</strong>
        on the right side where you can edit field values.
      </Note>

      <H3>Core concepts</H3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
        {[
          { title: "Projects", desc: "Top-level containers. Each project holds one or more modules.", icon: "📁" },
          { title: "Modules", desc: "A single runnable program. One module = one Python script.", icon: "📄" },
          { title: "Blocks",  desc: "Draggable units of code. Arrange them to build your program.", icon: "🧩" },
        ].map((c) => (
          <div
            key={c.title}
            className="rounded-xl p-4"
            style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
          >
            <div className="text-2xl mb-2">{c.icon}</div>
            <div className="font-semibold text-sm mb-1" style={{ color: "var(--text)" }}>{c.title}</div>
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>{c.desc}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function InterfaceSection() {
  return (
    <>
      <H2 id="interface">Interface Tour</H2>
      <P>The editor is divided into four zones:</P>

      <div className="space-y-3">
        {[
          {
            name: "Block Palette", pos: "Left panel",
            desc: "All available block types, grouped by category. Drag any block onto the canvas to add it to your program.",
            color: "var(--primary)",
          },
          {
            name: "Canvas", pos: "Center area",
            desc: "Your program as a vertical list of blocks. Blocks execute top-to-bottom. Nested blocks (inside loops, ifs, functions) appear indented.",
            color: "var(--accent)",
          },
          {
            name: "Properties Panel", pos: "Right panel",
            desc: "Appears when you click a block. Edit the block's fields such as variable name, condition, or value here.",
            color: "#a855f7",
          },
          {
            name: "Toolbar", pos: "Top bar",
            desc: 'Contains the Save button and Run button. Save persists your program; Run executes it and streams output below.',
            color: "#22c55e",
          },
        ].map((z) => (
          <div
            key={z.name}
            className="flex gap-4 rounded-xl p-4"
            style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
          >
            <div className="w-1 rounded-full shrink-0" style={{ background: z.color }} />
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-sm" style={{ color: "var(--text)" }}>{z.name}</span>
                <Chip label={z.pos} color={z.color} />
              </div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>{z.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <H3>Reordering blocks</H3>
      <P>
        Drag a block by its grip handle (the <GripVertical className="inline w-3.5 h-3.5 mx-0.5" style={{ color: "var(--text-muted)" }} /> icon on the left) to reorder it.
        A colored line appears to show where it will be dropped. Release the mouse to confirm.
      </P>
      <Note type="tip">
        Dropping onto the <strong>top half</strong> of a block places it <em>before</em> that block;
        dropping onto the <strong>bottom half</strong> places it <em>after</em>. For container blocks
        (loops, ifs, functions) the "after" indicator appears below all children.
      </Note>

      <H3>Container blocks</H3>
      <P>
        Blocks like <Chip label="For Loop" color="#10b981" />, <Chip label="If" color="#3b82f6" />,
        and <Chip label="Function" color="#a855f7" /> can contain nested child blocks.
        Drop blocks into the dashed indented zone beneath them. Use the <ChevronDown className="inline w-3.5 h-3.5 mx-0.5" /> collapse button
        to fold nested code out of view.
      </P>
    </>
  );
}

function VariablesSection() {
  return (
    <>
      <H2 id="variables">Variables</H2>
      <P>Variables store values that your program can read and change.</P>

      <H3>Assign Variable</H3>
      <P>Creates or overwrites a variable with a value.</P>
      <MockBlock label="Variable" code='greeting = "Hello, World!"' color="#f59e0b" />
      <CodeBlock>{"greeting = \"Hello, World!\""}</CodeBlock>
      <div className="text-xs space-y-1 mt-2" style={{ color: "var(--text-muted)" }}>
        <div><span className="font-mono" style={{ color: "#f59e0b" }}>name</span> — the variable name</div>
        <div><span className="font-mono" style={{ color: "#f59e0b" }}>value</span> — any Python expression: <code className="text-xs">42</code>, <code className="text-xs">"text"</code>, <code className="text-xs">x + 1</code>, <code className="text-xs">True</code></div>
      </div>

      <H3>Increment</H3>
      <P>Adds a constant to a numeric variable in-place.</P>
      <MockBlock label="Variable" code="score += 1" color="#f59e0b" />
      <CodeBlock>{"score += 1"}</CodeBlock>

      <H3>User Input</H3>
      <P>Pauses execution and waits for the user to type something, then stores the result.</P>
      <MockBlock label="Input" code='name = input("Enter your name: ")' color="#f59e0b" />
      <CodeBlock>{'name = input("Enter your name: ")'}</CodeBlock>
      <Note type="warn">
        User input always returns a string. Use <code className="text-xs">int(name)</code> or
        <code className="text-xs"> float(name)</code> in the value field of another block to convert it.
      </Note>
    </>
  );
}

function LoopsSection() {
  return (
    <>
      <H2 id="loops">Loops</H2>
      <P>Loops repeat a group of child blocks multiple times.</P>

      <H3>For (Range)</H3>
      <P>Runs child blocks a fixed number of times, counting from Start to End.</P>
      <MockBlock label="For Loop" code="for i in range(0, 5):" color="#10b981">
        <MockBlock label="Print (F-string)" code="print(f&quot;Step: {i}&quot;)" color="#06b6d4" indent={0} />
      </MockBlock>
      <CodeBlock>{"for i in range(0, 5):\n    print(f\"Step: {i}\")"}</CodeBlock>
      <div className="text-xs space-y-1 mt-2" style={{ color: "var(--text-muted)" }}>
        <div><span className="font-mono" style={{ color: "#10b981" }}>variable</span> — loop counter name (e.g. <code className="text-xs">i</code>)</div>
        <div><span className="font-mono" style={{ color: "#10b981" }}>start</span> — first value (inclusive)</div>
        <div><span className="font-mono" style={{ color: "#10b981" }}>end</span> — last value (exclusive) — e.g. <code className="text-xs">end=5</code> runs 0,1,2,3,4</div>
      </div>

      <H3>For (List)</H3>
      <P>Iterates over each item in a list or any iterable.</P>
      <MockBlock label="For Loop" code="for item in my_list:" color="#10b981">
        <MockBlock label="Print" code="print(item)" color="#06b6d4" indent={0} />
      </MockBlock>
      <CodeBlock>{"for item in my_list:\n    print(item)"}</CodeBlock>

      <H3>While Loop</H3>
      <P>Repeats child blocks as long as a condition is <code className="text-xs">True</code>.</P>
      <MockBlock label="While Loop" code="while count < 10:" color="#10b981">
        <MockBlock label="Variable" code="count += 1" color="#f59e0b" indent={0} />
      </MockBlock>
      <CodeBlock>{"while count < 10:\n    count += 1"}</CodeBlock>
      <Note type="warn">Always make sure the condition eventually becomes False, otherwise the program loops forever.</Note>

      <H3>Break & Continue</H3>
      <P>
        <strong style={{ color: "var(--text)" }}>Break</strong> — immediately exits the loop.{" "}
        <strong style={{ color: "var(--text)" }}>Continue</strong> — skips the rest of the current iteration and goes to the next one.
        Both must be placed inside a loop.
      </P>
    </>
  );
}

function ConditionsSection() {
  return (
    <>
      <H2 id="conditions">Conditions</H2>
      <P>Condition blocks execute their children only when a boolean expression is true.</P>

      <H3>If / Elif / Else</H3>
      <P>Classic branching logic. Drag an <Chip label="If" color="#3b82f6" />, then optionally add
        <Chip label="Elif" color="#3b82f6" /> and <Chip label="Else" color="#3b82f6" /> blocks directly after it.</P>
      <MockBlock label="If" code="if score >= 90:" color="#3b82f6">
        <MockBlock label="Print" code='print("A grade")' color="#06b6d4" indent={0} />
      </MockBlock>
      <MockBlock label="Elif" code="elif score >= 70:" color="#3b82f6">
        <MockBlock label="Print" code='print("B grade")' color="#06b6d4" indent={0} />
      </MockBlock>
      <MockBlock label="Else" code="else:" color="#3b82f6">
        <MockBlock label="Print" code='print("Below 70")' color="#06b6d4" indent={0} />
      </MockBlock>
      <CodeBlock>
        {"if score >= 90:\n    print(\"A grade\")\nelif score >= 70:\n    print(\"B grade\")\nelse:\n    print(\"Below 70\")"}
      </CodeBlock>
      <Note type="tip">
        Common comparison operators: <code className="text-xs">==</code> (equal), <code className="text-xs">!=</code> (not equal),
        <code className="text-xs"> &gt;</code>, <code className="text-xs">&lt;</code>, <code className="text-xs">&gt;=</code>,
        <code className="text-xs"> &lt;=</code>. Combine with <code className="text-xs">and</code> / <code className="text-xs">or</code>.
      </Note>
    </>
  );
}

function FunctionsSection() {
  return (
    <>
      <H2 id="functions">Functions</H2>
      <P>Functions are reusable named blocks of code you can call anywhere in the module.</P>

      <H3>Define Function</H3>
      <P>Creates a function. Add child blocks inside it — they run when the function is called.</P>
      <MockBlock label="Function" code="def greet(name):" color="#a855f7">
        <MockBlock label="Print (F-string)" code='print(f"Hello, {name}!")' color="#06b6d4" indent={0} />
      </MockBlock>
      <CodeBlock>{"def greet(name):\n    print(f\"Hello, {name}!\")"}</CodeBlock>
      <div className="text-xs space-y-1 mt-2" style={{ color: "var(--text-muted)" }}>
        <div><span className="font-mono" style={{ color: "#a855f7" }}>name</span> — function name</div>
        <div><span className="font-mono" style={{ color: "#a855f7" }}>params</span> — comma-separated parameter names (can be empty)</div>
      </div>

      <H3>Call Function</H3>
      <P>Executes a previously defined function with the supplied arguments.</P>
      <MockBlock label="Call" code='greet("Alice")' color="#a855f7" />
      <CodeBlock>{'greet("Alice")'}</CodeBlock>
      <div className="text-xs space-y-1 mt-2" style={{ color: "var(--text-muted)" }}>
        <div><span className="font-mono" style={{ color: "#a855f7" }}>name</span> — function to call</div>
        <div><span className="font-mono" style={{ color: "#a855f7" }}>args</span> — comma-separated argument values</div>
      </div>

      <H3>Return</H3>
      <P>Exits a function and optionally sends a value back to the caller. Must be inside a function.</P>
      <MockBlock label="Return" code="return total" color="#a855f7" />
      <CodeBlock>{"return total"}</CodeBlock>

      <H3>Call Method</H3>
      <P>Calls a method on an existing object (e.g. a class instance).</P>
      <MockBlock label="Call Method" code="obj.my_method(arg1)" color="#a855f7" />
      <CodeBlock>{"obj.my_method(arg1)"}</CodeBlock>
      <Note type="tip">
        The object must already exist as a variable (created by a <Chip label="Create Instance" color="#f43f5e" /> block or assigned elsewhere).
      </Note>
    </>
  );
}

function ClassesSection() {
  return (
    <>
      <H2 id="classes">Classes</H2>
      <P>Classes let you bundle data and behaviour together. A class is a blueprint; an instance is a concrete object created from it.</P>

      <H3>Class Definition</H3>
      <P>Defines a new class. Drop <Chip label="__init__" color="#f43f5e" /> and <Chip label="Method" color="#f43f5e" /> blocks inside it.</P>
      <MockBlock label="Class" code="class Dog:" color="#f43f5e">
        <MockBlock label="__init__" code="def __init__(self, name):" color="#f43f5e">
          <MockBlock label="Variable" code="self.name = name" color="#f59e0b" indent={0} />
        </MockBlock>
        <MockBlock label="Method" code="def speak(self):" color="#f43f5e">
          <MockBlock label="Print (F-string)" code='print(f"{self.name} says Woof!")' color="#06b6d4" indent={0} />
        </MockBlock>
      </MockBlock>
      <CodeBlock>{"class Dog:\n    def __init__(self, name):\n        self.name = name\n\n    def speak(self):\n        print(f\"{self.name} says Woof!\")"}</CodeBlock>

      <H3>__init__ (Constructor)</H3>
      <P>Runs automatically when an instance is created. Use it to set up the object's initial state.
         Always has <code className="text-xs">self</code> as the first parameter — add more parameters in the <em>params</em> field (e.g. <code className="text-xs">name, age</code>).</P>
      <Note type="tip">
        To store a value on the object, use an <Chip label="Assign Variable" color="#f59e0b" /> block with
        the name field set to <code className="text-xs">self.attribute_name</code>.
      </Note>

      <H3>Method</H3>
      <P>A function that belongs to the class. <code className="text-xs">self</code> is automatically the first parameter.
         Access instance attributes with <code className="text-xs">self.name</code> etc. inside the method body.</P>

      <H3>Create Instance</H3>
      <P>Creates a concrete object from a class and stores it in a variable.</P>
      <MockBlock label="Create Instance" code='rex = Dog("Rex")' color="#f43f5e" />
      <CodeBlock>{'rex = Dog("Rex")'}</CodeBlock>
      <div className="text-xs space-y-1 mt-2" style={{ color: "var(--text-muted)" }}>
        <div><span className="font-mono" style={{ color: "#f43f5e" }}>varName</span> — variable to store the instance</div>
        <div><span className="font-mono" style={{ color: "#f43f5e" }}>className</span> — the class to instantiate</div>
        <div><span className="font-mono" style={{ color: "#f43f5e" }}>args</span> — constructor arguments (comma-separated)</div>
      </div>
    </>
  );
}

function OutputSection() {
  return (
    <>
      <H2 id="output">Output</H2>
      <P>Output blocks send text to the run output panel at the bottom of the screen.</P>

      <H3>Print</H3>
      <P>Prints a fixed value or variable.</P>
      <MockBlock label="Print" code='print("Hello!")' color="#06b6d4" />
      <CodeBlock>{'print("Hello!")'}</CodeBlock>
      <P>The value can be a string literal, a variable name, or any expression: <code className="text-xs">x + 1</code>, <code className="text-xs">len(items)</code>, etc.</P>

      <H3>Print (F-string)</H3>
      <P>Prints a string that can embed variable values using curly braces <code className="text-xs">{"{ }"}</code>.</P>
      <MockBlock label="Print (F-string)" code='print(f"Score: {score}")' color="#06b6d4" />
      <CodeBlock>{'print(f"Score: {score}")'}</CodeBlock>
      <P>
        Write the template in the <em>value</em> field and put variable names inside <code className="text-xs">{ "{" }variable{ "}" }</code>.
        You can include multiple variables: <code className="text-xs">{"Hello, {name}! You have {count} messages."}</code>
      </P>
      <Note type="tip">
        To concatenate strings without f-string, use the <strong>Add</strong> expression in a plain
        <Chip label="Print" color="#06b6d4" /> block's value: <code className="text-xs">"Hello " + name</code>.
      </Note>

      <H3>Comment</H3>
      <P>Adds a Python comment line. Comments don't affect execution — they're notes for you.</P>
      <MockBlock label="Comment" code="# This is a comment" color="#6b7280" />
      <CodeBlock>{"# This is a comment"}</CodeBlock>
    </>
  );
}

function WorkflowSection() {
  return (
    <>
      <H2 id="workflow">Run & Save</H2>

      <H3>Saving your program</H3>
      <P>Click the <strong style={{ color: "var(--text)" }}>
        <Save className="inline w-3.5 h-3.5 mr-0.5" />Save
      </strong> button in the top-right toolbar. The current block layout is serialised and stored in the backend.</P>
      <Note type="warn">Navigating away without saving will discard unsaved changes.</Note>

      <H3>Running your program</H3>
      <Step n={1}>Click <strong style={{ color: "var(--text)" }}>
        <Play className="inline w-3.5 h-3.5 mr-0.5" />Run
      </strong>. The program is saved automatically, then sent to the backend for execution.</Step>
      <Step n={2}>A loading indicator appears while the program runs.</Step>
      <Step n={3}>Output is displayed in the panel below the canvas when execution finishes.</Step>
      <Note type="info">Programs run in a sandboxed Python environment. Network calls, file I/O, and system commands are not available.</Note>

      <H3>Putting it all together — a complete example</H3>
      <P>Here's how a small program looks assembled from blocks:</P>
      <MockBlock label="Variable" code='name = "Alice"' color="#f59e0b" />
      <MockBlock label="For Loop" code="for i in range(1, 4):" color="#10b981">
        <MockBlock label="If" code="if i == 2:" color="#3b82f6">
          <MockBlock label="Print (F-string)" code='print(f"Hi {name}, this is step {i}!")' color="#06b6d4" indent={0} />
        </MockBlock>
      </MockBlock>
      <MockBlock label="Print" code='"Done!"' color="#06b6d4" />
      <CodeBlock>{'name = "Alice"\nfor i in range(1, 4):\n    if i == 2:\n        print(f"Hi {name}, this is step {i}!")\nprint("Done!")'}</CodeBlock>

      <div className="mt-6 rounded-xl p-4" style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2 mb-3">
          <ArrowRight className="w-4 h-4" style={{ color: "var(--primary)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>Output</span>
        </div>
        <pre className="text-sm font-mono" style={{ color: "#22c55e" }}>{"Hi Alice, this is step 2!\nDone!"}</pre>
      </div>
    </>
  );
}

const SECTION_CONTENT: Record<string, () => React.ReactElement> = {
  intro:      IntroSection,
  interface:  InterfaceSection,
  variables:  VariablesSection,
  loops:      LoopsSection,
  conditions: ConditionsSection,
  functions:  FunctionsSection,
  classes:    ClassesSection,
  output:     OutputSection,
  workflow:   WorkflowSection,
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GuidePage() {
  const [active, setActive] = useState("intro");
  const Content = SECTION_CONTENT[active];;

  return (
    <AppLayout>
      <div className="flex min-h-screen" style={{ background: "var(--bg)" }}>
        {/* Left nav — hidden on mobile, shown sm+ */}
        <div
          className="hidden sm:flex w-52 shrink-0 sticky top-0 h-screen overflow-y-auto py-8 px-3 flex-col"
          style={{ background: "var(--surface)", borderRight: "1px solid var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2 px-2 mb-5">
            <BookOpen className="w-4 h-4" style={{ color: "var(--primary)" }} />
            <span className="text-sm font-bold" style={{ color: "var(--text)" }}>Guide</span>
          </div>
          <nav className="space-y-0.5">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const isActive = active === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setActive(s.id)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left transition-all"
                  style={{
                    background: isActive ? `${s.color}18` : "transparent",
                    color: isActive ? s.color : "var(--text-dim)",
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {s.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          {/* Mobile section picker */}
          <div
            className="sm:hidden sticky top-0 z-10 px-4 py-3 border-b"
            style={{ background: "var(--surface)", borderColor: "var(--border-subtle)" }}
          >
            <select
              value={active}
              onChange={(e) => setActive(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm outline-none"
              style={{
                background: "var(--surface-elevated)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
            >
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div className="max-w-2xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
            <Content />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
