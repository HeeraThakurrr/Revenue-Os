import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const origin = "http://127.0.0.1:8104";

async function checkStatus(page: Page, status: "Online" | "Unavailable") {
  await expect(page.getByRole("heading", { name: /Welcome to RevenueOS/ })).toBeVisible();
  const cards = page.getByRole("listitem");
  await expect(cards.filter({ hasText: "Frontend" })).toContainText("Online");
  await expect(cards.filter({ hasText: "Backend API" })).toContainText(status);
  await expect(page.getByText(/Refresh to check again/)).toBeVisible({
    visible: status === "Unavailable",
  });
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
  expect(await page.content()).not.toContain(origin);
}

test("shows real FastAPI liveness and refreshes after shutdown", async ({ page, request }) => {
  const executable = process.platform === "win32" ? "Scripts/python.exe" : "bin/python";
  const python = resolve("../../backend/.venv", executable);
  expect(existsSync(python), "Run uv sync --locked in backend/ first").toBe(true);
  const browserOrigins = new Set<string>();
  page.on("request", (req) => browserOrigins.add(new URL(req.url()).origin));
  const backend = spawn(python, [
    "-m", "uvicorn", "revenueos.main:app", "--host", "127.0.0.1", "--port", "8104",
  ], { cwd: "../../backend", stdio: "inherit" });
  const exited = once(backend, "exit");

  try {
    await expect.poll(async () => {
      const response = await request.get(origin + "/health/live").catch(() => null);
      return response?.status();
    }).toBe(200);
    expect(backend.exitCode).toBeNull();
    const response = await page.goto("/");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await checkStatus(page, "Online");
  } finally {
    backend.kill();
    await exited;
  }

  await page.getByRole("button", { name: "Refresh status" }).click();
  await checkStatus(page, "Unavailable");
  expect([...browserOrigins]).toEqual([new URL(page.url()).origin]);
});

const failures = [
  { label: "non-200 success", code: 201, body: '{"status":"ok"}' },
  { label: "server error", code: 503, body: '{"status":"ok"}' },
  { label: "redirect", code: 302, body: "" },
  { label: "malformed JSON", code: 200, body: "private-diagnostic" },
  { label: "wrong status", code: 200, body: '{"status":"private-diagnostic"}' },
  { label: "extra field", code: 200, body: '{"status":"ok","info":"private-diagnostic"}' },
  { label: "stalled body", code: 200, body: null },
];

for (const { label, code, body } of failures) {
  test(`reports unavailable for ${label} without exposing details`, async ({ page }) => {
    const calls: string[] = [];
    const server = createServer((req, res) => {
      calls.push(`${req.method} ${req.url}`);
      if (code === 302) res.setHeader("Location", "/private-diagnostic");
      res.writeHead(code, { "Content-Type": "application/json" });
      if (body === null) res.flushHeaders();
      else res.end(body);
    });
    server.listen(8104, "127.0.0.1");
    await once(server, "listening");
    try {
      const response = await page.goto("/?api_origin=http://127.0.0.1:9999", { timeout: 8000 });
      expect(response?.status()).toBe(200);
      await checkStatus(page, "Unavailable");
      expect(calls).toEqual(["GET /health/live"]);
      expect(await page.content()).not.toContain("private-diagnostic");
    } finally {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    }
  });
}
