/**
 * Codeess API Client
 *
 * All requests send credentials (cookies) automatically.
 * The backend uses an httponly `access_token` cookie for auth.
 * There is no need to manage tokens manually.
 */

import type {
  UserReadSchema,
  ProjectReadSchema,
  ModuleReadSchema,
  RunReadSchema,
  ASTProgram,
  ScheduledRunReadSchema,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  if (res.status === 401) {
    // Redirect to login if running in browser
    if (typeof window !== "undefined") {
      window.location.href = "/auth/login";
    }
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status}: ${body}`);
  }

  const text = await res.text();
  return text ? (JSON.parse(text) as T) : ({} as T);
}

// ─── Auth ──────────────────────────────────────────────────────────────────────

export async function login(identifier: string, password: string): Promise<void> {
  await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  });
}

export async function register(email: string, username: string, password: string): Promise<void> {
  await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, username }),
  });
}

export async function logout(): Promise<void> {
  await request("/auth/logout", { method: "POST" });
}

export async function getMe(): Promise<UserReadSchema> {
  return request("/auth/me");
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export async function getProjects(): Promise<ProjectReadSchema[]> {
  return request("/projects");
}

export async function getProject(projectId: string): Promise<ProjectReadSchema> {
  return request(`/projects/${projectId}`);
}

export async function createProject(data: {
  title: string;
  description?: string;
}): Promise<{ status: string; project: ProjectReadSchema }> {
  return request("/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  projectId: string,
  data: { title?: string; description?: string }
): Promise<{ status: string; project: ProjectReadSchema }> {
  return request(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  await request(`/projects/${projectId}`, { method: "DELETE" });
}

export async function createProjectFromTemplate(
  projectTitle: string,
  description: string,
  astJson: ASTProgram
): Promise<{ projectId: string; moduleId: string }> {
  const { project } = await createProject({ title: projectTitle, description });
  const { module: mod } = await createModule(project.id, { name: "main", ast_json: astJson });
  return { projectId: project.id, moduleId: mod.id };
}

// ─── Modules ──────────────────────────────────────────────────────────────────

export async function getModules(projectId: string): Promise<ModuleReadSchema[]> {
  return request(`/projects/${projectId}/modules`);
}

export async function getModule(
  projectId: string,
  moduleId: string
): Promise<ModuleReadSchema> {
  return request(`/projects/${projectId}/modules/${moduleId}`);
}

export async function createModule(
  projectId: string,
  data: { name: string; description?: string; ast_json?: ASTProgram }
): Promise<{ status: string; module: ModuleReadSchema }> {
  return request(`/projects/${projectId}/modules`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function patchModule(
  moduleId: string,
  data: { name?: string; description?: string; ast_json?: ASTProgram }
): Promise<{ status: string; module: ModuleReadSchema }> {
  return request(`/modules/${moduleId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteModule(moduleId: string): Promise<void> {
  await request(`/modules/${moduleId}`, { method: "DELETE" });
}

// ─── Runs ─────────────────────────────────────────────────────────────────────

export async function listRuns(moduleId: string): Promise<RunReadSchema[]> {
  return request(`/modules/${moduleId}/runs`);
}

export async function createRun(
  moduleId: string,
  input_json: Record<string, unknown> = {}
): Promise<{ status: string; run: RunReadSchema }> {
  return request(`/modules/${moduleId}/runs`, {
    method: "POST",
    body: JSON.stringify({ input_json }),
  });
}

export async function getRun(
  moduleId: string,
  runId: string
): Promise<RunReadSchema> {
  return request(`/modules/${moduleId}/runs/${runId}`);
}

/**
 * Polls GET /modules/{moduleId}/runs/{runId} every 600 ms until
 * the status transitions to "done" or "failed", or the timeout
 * (default 30 s) is reached.
 */
export async function pollRun(
  moduleId: string,
  runId: string,
  onUpdate?: (run: RunReadSchema) => void,
  timeoutMs = 30_000
): Promise<RunReadSchema> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const run = await getRun(moduleId, runId);
    onUpdate?.(run);
    if (run.status === "done" || run.status === "failed") return run;
    await new Promise((r) => setTimeout(r, 600));
  }
  throw new Error("Run timed out after 30 seconds");
}

// ─── Scheduled Runs ───────────────────────────────────────────────────────────

export async function getSchedules(moduleId: string): Promise<ScheduledRunReadSchema[]> {
  return request(`/schedules/module/${moduleId}`);
}

export async function createSchedule(data: {
  module_id: string;
  schedule_type: "hourly" | "daily" | "weekly";
  schedule_hour?: number;
  schedule_minute?: number;
  schedule_weekday?: number;
}): Promise<ScheduledRunReadSchema> {
  return request("/schedules", { method: "POST", body: JSON.stringify(data) });
}

export async function patchSchedule(
  scheduleId: string,
  data: { is_active?: boolean }
): Promise<ScheduledRunReadSchema> {
  return request(`/schedules/${scheduleId}`, { method: "PATCH", body: JSON.stringify(data) });
}

export async function deleteSchedule(scheduleId: string): Promise<void> {
  await request(`/schedules/${scheduleId}`, { method: "DELETE" });
}
