import "server-only";

type Liveness = { status: "ok" };

function isLiveness(value: unknown): value is Liveness {
  return (
    typeof value === "object" &&
    value !== null &&
    "status" in value &&
    value.status === "ok" &&
    Object.keys(value).length === 1
  );
}

export async function isBackendLive(): Promise<boolean> {
  try {
    const origin = new URL(process.env.API_ORIGIN ?? "http://127.0.0.1:8004");
    if (
      !["http:", "https:"].includes(origin.protocol) ||
      origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash
    ) {
      return false;
    }

    const response = await fetch(new URL("/health/live", origin), {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(2500),
    });

    return response.status === 200 && isLiveness(await response.json());
  } catch {
    return false;
  }
}
