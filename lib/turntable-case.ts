export function casePrefix(request: Request) {
  const value = new URL(request.url).searchParams.get("case");
  if (!value || value === "br") return "";
  if (["br-scan", "jp-wheel", "jp-scan", "us-wheel", "us-scan"].includes(value)) return value + "-";
  throw new Error("Unknown case");
}
