"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reloads the page data every few seconds while Claude is still reviewing. */
export function Refresher({ active, every = 5000 }: { active: boolean; every?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), every);
    const stop = setTimeout(() => clearInterval(t), 5 * 60 * 1000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [active, every, router]);
  return null;
}
