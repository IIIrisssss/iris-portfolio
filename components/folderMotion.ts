import type { FolderData } from "@/lib/data";
import { boardSets } from "@/lib/creativeCaseStudies/boardSets";

// The first and last frames already belong to each case. Reuse their exact
// URLs, so the motion layer and the case share one resource.
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
const playKey = (path: string) => "iris:played:" + path;

function hasPlayed(path: string) {
  try { return sessionStorage.getItem(playKey(path)) === "1"; }
  catch { return false; }
}

export function markPlayed() {
  try { sessionStorage.setItem(playKey(location.pathname), "1"); }
  catch { /* Private browsing may disable storage. */ }
}

export function introMode() {
  if (opening?.path === location.pathname) return opening.repeat ? "still" : "hold";
  return hasPlayed(location.pathname) ? "still" : "play";
}

function posterFor(project: FolderData, repeat: boolean) {
  if (project.id === "project-06") {
    return "/creative/project-06/hero/v7" + (innerWidth <= 680 ? "-small" : "") + ".webp?v=4";
  }
  if (project.id === "manekineko-meme") return "/creative/manekineko-meme/workbench-emblem.svg";
  const base = "/creative/" + (project.boardSet ?? project.id);
  if (!repeat) return base + "/intro-start.webp";
  if (project.boardSet) return base + "/frame-" + boardSets[project.boardSet][0].frame + ".jpg";
  return base + "/hero.webp";
}

export function canWarmFolder() {
  return typeof window !== "undefined" && window === window.top && !saveData();
}

let warmed: HTMLImageElement | undefined;
export function warmFolder(project: FolderData, decode: boolean) {
  if (reduce() || saveData() || opening || hasPlayed("/creative/" + project.slug)) return;
  const image = new Image();
  image.fetchPriority = "low";
  image.src = posterFor(project, false);
  if (decode) {
    warmed = image;
    void image.decode().catch(() => {});
  }
}

const heroSelector = ".creative-case-study__hero, [data-frame], #material-hero, .creative-case-study article > div:first-child";
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}
function pocketOf(link: Element) {
  const box = (link.querySelector(".portfolio-folder-front-glass") ?? link).getBoundingClientRect();
  return { x: box.left + box.width * .52, lip: box.top, width: box.width * .78 };
}
type Pocket = ReturnType<typeof pocketOf>;

// The first part of the lift is independent of the destination. As soon as
// Next mounts the case, retarget the same animation to its measured hero.
function liftFrames(from: Pocket, to: DOMRect) {
  const dir = from.x > innerWidth * .55 ? -1 : 1;
  const h = from.width * to.height / to.width;
  const lift = Math.max(28, Math.min(from.lip - 6, h * .84));
  return Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const rise = 1 - (1 - t) ** 3.6;
    const travel = smooth(t, .12, 1);
    const width = mix(from.width * (1 + rise * .11), to.width, travel);
    const scale = width / to.width;
    const x = mix(from.x + dir * 8 * rise, to.x + to.width / 2, travel) - width / 2;
    const y = mix(from.lip - .05 * h - lift * rise, to.y, travel);
    const angle = mix(dir * 3, -dir * 4.2, rise) * (1 - travel);
    const radius = (1 - smooth(t, .60, 1)) * 12 / scale;
    return {
      transform: `translate3d(${x}px,${y}px,0) scale(${scale}) rotate(${angle}deg)`,
      clipPath: `inset(0 0 ${94 * (1 - smooth(t, 0, .36))}% round ${radius}px)`,
      opacity: smooth(t, 0, .065),
    };
  });
}

// Match the first frame before the destination CSS arrives. A slow route
// should never stretch a portrait cover or snap the paper to a new size.
const heroRatio: Record<string, number> = {
  "worldcup-campaign": 3840 / 3674,
  "spring-dango-points": 3840 / 2912,
  "new-year-osechi": 3840 / 2560,
  "mava-social-media": 3832 / 2488,
  "early-creations": 2800 / 2591,
};
function estimatedCover({ id }: FolderData) {
  const w = innerWidth;
  const bar = w <= 1400 ? 50 : 0;
  const gutter = Math.max(16, w * .03);
  let width = w < 768 ? w - 2 * gutter : Math.min(1200, w * .72);
  let top = bar;
  let height = width / (heroRatio[id] ?? 16 / 9);
  if (id === "project-06" || id === "manekineko-meme") {
    width = Math.min(1088, w - 2 * Math.min(88, Math.max(16, w * .06)), w > 1400 ? width : w);
    const compact = id === "project-06" && w <= 1400;
    top += compact ? Math.max(24, Math.min(w * .026, 36)) :
      w < 768 ? 24 : Math.max(64, Math.min(w * .06, 88));
    height = id === "project-06" ? width * (w <= 680 ? .75 : .375) : Math.max(144, Math.min(w * .18, 224));
  }
  return new DOMRect((w - width) / 2, top, width, height);
}

let source: { path: string; scroll: number; keyboard: boolean } | undefined;
let opening: { path: string; repeat: boolean; arrive: (hero: Element) => void; cancel: () => void } | undefined;

export function liftFolder(link: HTMLElement, project: FolderData) {
  const path = "/creative/" + project.slug;
  source = { path, scroll: scrollY, keyboard: link.matches(":focus-visible") };
  if (reduce() || saveData() || window !== window.top) return;
  opening?.cancel();
  const from = pocketOf(link);
  from.lip = Math.max(24, Math.min(innerHeight - 8, from.lip));
  const grid = link.closest<HTMLElement>(".portfolio-folders-section");
  const gridTop = grid?.getBoundingClientRect().top;
  const repeat = hasPlayed(path);
  const duration = repeat ? 440 : 640;
  const layer = document.createElement("div");
  layer.className = "folder-flight";
  layer.setAttribute("aria-hidden", "true");
  const paper = document.createElement("div");
  paper.className = "folder-flight__paper";
  paper.dataset.project = project.id;
  if (project.id !== "manekineko-meme") paper.style.backgroundColor = project.frontColor || "#eee";
  const url = posterFor(project, repeat);
  const img = warmed?.getAttribute("src") === url ? warmed : new Image();
  warmed = undefined;
  img.alt = "";
  img.fetchPriority = "high";
  if (!img.getAttribute("src")) img.src = url;
  paper.append(img);
  layer.append(paper);
  document.body.append(layer);

  function measure(box: DOMRect) {
    paper.style.width = box.width + "px";
    paper.style.height = box.height + "px";
    return liftFrames(from, box);
  }
  const target = estimatedCover(project);
  const animation = paper.animate(measure(target), { duration, fill: "both" });
  const started = performance.now();
  // A cold connection can still be fetching page code at the old timeout.
  // Keep the sheet over the grid while Next reports a pending navigation.
  let timeout = window.setTimeout(checkPending, 4500);
  function checkPending() {
    if (link.isConnected && link.querySelector(".folder-progress") && performance.now() - started < 20000) {
      timeout = window.setTimeout(checkPending, 1000);
    } else cancel();
  }
  window.addEventListener("popstate", cancel, { once: true });
  const slow = window.setTimeout(() => layer.classList.add("is-loading"), 850);
  function cancel() {
    clearTimeout(timeout);
    clearTimeout(slow);
    window.removeEventListener("popstate", cancel);
    layer.remove();
    if (opening?.cancel !== cancel) return;
    opening = undefined;
    document.dispatchEvent(new Event("iris:land"));
  }

  function arrive(hero: Element) {
    clearTimeout(timeout);
    clearTimeout(slow);
    layer.classList.remove("is-loading");
    // Layout effects precede Next's normal scroll reset. Measure from the
    // document top, never from the previous grid's scroll offset.
    window.scrollTo({ top: 0, behavior: "instant" });
    layer.classList.add("has-case");
    const box = hero.getBoundingClientRect();
    if (!box.width || !box.height) return cancel();
    (animation.effect as KeyframeEffect).setKeyframes(measure(box));
    // If Next committed before the outgoing grid finished fading, keep just
    // its inert visual for the remaining frames. No second page or iframe.
    const elapsed = performance.now() - started;
    const remaining = duration * .55 - elapsed;
    if (grid && gridTop !== undefined && remaining > 20) {
      const copy = grid.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
      copy.removeAttribute("id");
      copy.style.cssText = `position:absolute;left:0;right:0;top:${gridTop}px`;
      layer.prepend(copy);
      const fade = copy.animate([{ opacity: 1 - smooth(elapsed, 40, 340) }, { opacity: 0 }], {
        duration: remaining, fill: "both",
      });
      fade.onfinish = () => copy.remove();
    }
    const end = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: Math.max(0, duration - 100 - (performance.now() - started)), duration: 110, fill: "both",
    });
    end.onfinish = cancel;
  }
  opening = { path, repeat, arrive, cancel };
}

export function mountCase() {
  if (source?.path !== location.pathname) source = undefined;
  if (opening && opening.path === location.pathname) {
    const hero = document.querySelector(heroSelector);
    if (hero) opening.arrive(hero);
    else opening.cancel();
  }
}

export function canReturn() { return source?.path === location.pathname; }

let restored: (() => void) | undefined;

// Use the current viewport for the return, even if the reader scrolled well
// past the cover. Browsers without View Transitions use ordinary Next back.
export function onCasePop() {
  if (location.pathname === "/" && !restored) returnToGrid();
}

export function returnToGrid(navigate?: () => void) {
  const home = source;
  if (restored) return;
  if (!home || opening || reduce() || !document.startViewTransition) {
    navigate?.();
    opening?.cancel();
    return;
  }
  const hero = document.querySelector(heroSelector)?.getBoundingClientRect();
  if (!hero?.width) return navigate?.();
  const w = innerWidth, h = innerHeight;
  const top = hero.top < -5 ? h * .06 : Math.max(0, hero.top);
  const height = hero.top < -5 ? Math.min(h * .86, hero.width * .71) : Math.min(hero.bottom, h) - top;
  const cx = hero.left + hero.width / 2, cy = top + height / 2;
  const root = document.documentElement;
  root.classList.add("folder-return");
  const ready = new Promise<void>(resolve => { restored = resolve; });
  const timeout = window.setTimeout(() => restored?.(), 500);
  const transition = document.startViewTransition(() => {
    navigate?.();
    return ready;
  });
  transition.ready.then(() => {
    const link = document.querySelector(`.portfolio-folder-button[href="${home.path}"]`);
    if (!link) return;
    const pocket = pocketOf(link);
    const size = pocket.width * .94 / hero.width;
    const clearance = Math.min(height * size + 20, Math.max(32, pocket.lip - 48));
    const bend = Math.min(38, w * .045);
    const dir = pocket.x > w * .55 ? 1 : -1;
    const frames = Array.from({ length: 57 }, (_, i) => {
      const t = i / 56;
      const u = Math.min(1, t / .70);
      const scale = mix(1, size, 1 - (1 - u) ** 3 * (1 + 2 * u));
      const travel = smooth(t, 0, .70);
      const arc = Math.sin(travel * Math.PI);
      const x = mix(cx, pocket.x, travel) - dir * bend * .58 * arc;
      const y = mix(cy, pocket.lip - clearance + height * size / 2, travel)
        - bend * arc + (clearance + 3) * smooth(t, .50, .94);
      const angle = dir * 4.5 * Math.sin(Math.PI * smooth(t, 0, .68));
      const crop = smooth(t, 0, .205);
      const cut = Math.max(0, (y + height * scale / 2 - pocket.lip) / scale) * smooth(t, .42, .60);
      const radius = crop * 12 / scale;
      const bottom = radius * (1 - smooth(cut, 0, radius + 1));
      const inset = [top * crop, (w - hero.right) * crop, (h - top - height) * crop + cut, hero.left * crop];
      return {
        transformOrigin: cx + "px " + cy + "px",
        transform: `translate3d(${x - cx}px,${y - cy}px,0) rotate(${angle}deg) scale(${scale})`,
        clipPath: `inset(${inset.join("px ")}px round ${radius}px ${radius}px ${bottom}px ${bottom}px)`,
      };
    });
    root.animate(frames, { duration: 610, pseudoElement: "::view-transition-old(root)" });
  }).catch(() => transition.skipTransition());
  void transition.finished.finally(() => {
    clearTimeout(timeout);
    restored = undefined;
    root.classList.remove("folder-return");
  });
}

export function mountFolders() {
  opening?.cancel();
  if (!source) return;
  const { path, scroll, keyboard } = source;
  source = undefined;
  window.scrollTo({ top: scroll, behavior: "instant" });
  const link = document.querySelector<HTMLElement>(`.portfolio-folder-button[href="${path}"]`);
  if (keyboard) link?.focus({ preventScroll: true });
  // View Transitions pause animation frames until the update promise
  // resolves. Restore after Next's hash handling without waiting for paint.
  window.setTimeout(() => {
    if (location.pathname !== "/") return;
    if (link && link.isConnected) {
      window.scrollTo({ top: scroll, behavior: "instant" });
      const rect = link.getBoundingClientRect();
      if (rect.bottom < 32 || rect.top > innerHeight - 32) link.scrollIntoView({ block: "center", behavior: "instant" });
    }
    restored?.();
  }, 0);
}
