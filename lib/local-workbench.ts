import { headers } from "next/headers";

// The Mac preview binds to loopback and opts in at startup. Regular production
// deployments must not serve the local archive, configuration or prompts.
export async function canUseLocalWorkbench() {
  if (process.env.NODE_ENV === "development") return true;
  const host = (await headers()).get("host") ?? "";
  return process.env.IRIS_LOCAL_WORKBENCH === "1" &&
    /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host);
}
