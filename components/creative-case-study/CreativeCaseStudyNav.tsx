"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { CaseBar } from "./CaseBar";

export function CreativeCaseStudyNav({ slug }: { slug: string }) {
  const pathname = usePathname();
  const [suffix, setSuffix] = useState("");
  useLayoutEffect(() => {
    const params = new URLSearchParams(location.search);
    const origin = params.get("from") === "about" ? params.get("case") : null;
    const query = new URLSearchParams();
    if (origin && /^[a-z0-9-]+$/.test(origin)) {
      query.set("from", "about");
      query.set("case", origin);
    }
    setSuffix(query.size ? `?${query}` : "");
  }, [pathname]);
  return <CaseBar key={pathname} slug={slug} suffix={suffix} />;
}
