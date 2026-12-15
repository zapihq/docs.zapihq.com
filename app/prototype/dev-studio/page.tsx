import type { Metadata } from "next";

import { VariantB } from "./VariantB";

export const metadata: Metadata = {
  title: "Zapi Dev Studio — Prototype",
  description:
    "Throwaway prototype of Zapi Dev Studio, a test-mode playground for Ethiopian payment rails.",
  robots: { index: false, follow: false },
};

export default async function DevStudioPrototypePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const initialParams: Record<string, string> = {};
  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value === "string") initialParams[key] = value;
    else if (Array.isArray(value) && typeof value[0] === "string") {
      initialParams[key] = value[0];
    }
  }

  return <VariantB params={initialParams} />;
}
