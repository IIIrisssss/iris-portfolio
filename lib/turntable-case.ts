export function casePrefix(request: Request) {
  const value = new URL(request.url).searchParams.get("case");
  if (!value || value === "br") return "";
  if (value === "jp-wheel" || value === "jp-scan") return value + "-";
  throw new Error("Unknown case");
}
