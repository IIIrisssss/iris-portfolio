import type { Country } from "./TurntableSchema";
import type { Gameplay } from "./TurntablePromptData";

// One case identity for URLs, local drafts, image sets and translation catalogs.
export function supportsScan(country: Country) {
  return country === "JP" || country === "US" || country === "BR";
}

export function exampleFor(country: Country, gameplay: Gameplay) {
  if (country === "US") return "美国圣诞节";
  if (country === "JP") return gameplay === "scan_code_support" ? "日本能剧舞台，描边风格，新年" : "新年，描边风格，日本能剧舞台";
  return country === "BR" ? "巴西万圣节" : "万圣节";
}

export function workbenchCase(country: Country, gameplay: Gameplay, theme: string) {
  const scan = supportsScan(country) && gameplay === "scan_code_support";
  const packaged = country === "JP" || country === "US" || scan;
  const caseId = packaged ? country.toLowerCase() + (scan ? "-scan" : "-wheel") : "br";
  const project = country === "US" ? (scan ? "美国扫码助力" : "美国转盘") + " · 圣诞节"
    : country === "JP" ? (scan ? "日本扫码助力" : "日本转盘") + " · 新年能剧舞台"
    : scan ? "巴西扫码助力 · 万圣节" : "巴西万圣节";
  const exampleTheme = exampleFor(country, gameplay);
  const historicalReplay = country === "US" ? /圣诞|冬日假期|christmas/i.test(theme)
    : country === "JP" ? [exampleTheme, project, "新年", "日本能剧舞台", "能剧舞台"].includes(theme.trim())
    : country === "BR" && [project, "巴西万圣节", "万圣节"].includes(theme.trim());
  return { scan, packaged, caseId, project, exampleTheme, historicalReplay, hasCase: packaged || country === "BR" };
}
