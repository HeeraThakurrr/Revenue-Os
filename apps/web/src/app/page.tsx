import { connection } from "next/server";
import { isBackendLive } from "../lib/health";
import { RefreshButton } from "./refresh-button";

function ServiceCard({
  name,
  framework,
  available,
  children,
}: {
  name: string;
  framework: string;
  available: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs min-[360px]:gap-3 min-[360px]:p-5 lg:gap-4 lg:p-7">
      <span className="service-icon" aria-hidden="true">{children}</span>
      <div>
        <h3 className="font-semibold tracking-tight min-[360px]:text-lg">{name}</h3>
        <p className="text-sm text-stone-600">{framework}</p>
      </div>
      <span className={`status ml-auto ${available ? "online" : "unavailable"}`}>
        {available ? "Online" : "Unavailable"}
      </span>
    </li>
  );
}

export default async function Home() {
  await connection();
  const live = await isBackendLive();
  const checkedAt = new Date();
  const date = checkedAt.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="mx-auto w-[90%] max-w-5xl">
      <header className="flex h-20 items-center justify-between sm:h-24">
        <div className="flex items-center gap-2.5 text-[1.375rem] font-bold tracking-[-0.055em] sm:text-2xl">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          RevenueOS
        </div>
        <div className="flex items-center gap-2 text-sm text-stone-600">
          <svg className="line-icon" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7.5 3v4m9-4v4M3 10h18" />
          </svg>
          <time dateTime={checkedAt.toISOString().slice(0, 10)}>{date}</time>
        </div>
      </header>
      <main className="pb-12">
        <div className="welcome">
          <h1 className="font-semibold tracking-[-0.06em]">
            Welcome to<br />RevenueOS<span className="text-orange-600">.</span>
          </h1>
        </div>
        <section aria-labelledby="status" className="mt-9 sm:mt-12">
          <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
            <div>
              <h2 id="status" className="text-2xl font-semibold tracking-[-0.04em] sm:text-[1.75rem]">
                System status
              </h2>
              <p className="mt-1.5 text-xs text-stone-600 min-[360px]:text-sm">
                Last checked{" "}
                <time className="tabular-nums" dateTime={checkedAt.toISOString()}>
                  {checkedAt.toISOString().slice(11, 19)} UTC
                </time>
              </p>
            </div>
            <RefreshButton />
          </div>
          <div aria-live="polite" aria-atomic="true">
            <ul className="grid gap-4 md:grid-cols-2 md:gap-5">
              <ServiceCard name="Frontend" framework="Next.js" available>
                <svg className="line-icon" width="24" height="24" viewBox="0 0 24 24">
                  <rect x="2" y="3" width="20" height="14" rx="2.5" />
                  <path d="M12 17v4m-4 0h8" />
                </svg>
              </ServiceCard>
              <ServiceCard name="Backend API" framework="FastAPI" available={live}>
                <svg className="line-icon" width="24" height="24" viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="7" rx="2" />
                  <rect x="3" y="14" width="18" height="7" rx="2" />
                  <path d="M7 6.5h.25M7 17.5h.25" strokeWidth="2.5" />
                </svg>
              </ServiceCard>
            </ul>
            {!live && (
              <p className="mt-4 text-sm text-red-800">
                The backend didn’t respond as expected. Refresh to check again.
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
