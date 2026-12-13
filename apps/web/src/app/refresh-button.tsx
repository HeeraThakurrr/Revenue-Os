"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium shadow-xs transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-700 disabled:cursor-wait"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
      aria-label="Refresh status"
      aria-busy={pending}
    >
      <svg
        className={pending ? "line-icon motion-safe:animate-spin" : "line-icon"}
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
      >
        <path d="M20 11a8 8 0 1 0-2 6.5M20 5v6h-6" />
      </svg>
      Refresh
    </button>
  );
}
