import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { applyBrScanLayouts } from "@/lib/br-scan-review";
import { completeBrWheel } from "@/lib/br-wheel-completion";
import { organizeReviewScenes } from "@/lib/turntable-review-names";
import { applyBrWheelMarkedDesign } from "@/lib/br-wheel-marked-design";
import { applyBrWheelReview } from "@/lib/br-wheel-review";
import { jpWheelTaskCardColors, jpWheelTaskCardCopy } from "@/lib/jp-task-card";
import { applyJpScanReview } from "@/lib/jp-scan-review";
import { applyJpYearEndShare } from "@/lib/jp-year-end-share";
import { frame, applyLayout } from "@/components/creative-case-study/TurntableSceneLayout";
import { fieldMap } from "@/lib/turntable-fields";
import { casePrefix } from "@/lib/turntable-case";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";

export async function GET(request: Request) {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });

  try {
    const prefix = casePrefix(request);
    const directory = join(process.cwd(), ".turntable-preview");
    const data: ReviewPackage = JSON.parse(await readFile(join(directory, prefix + "review.json"), "utf8"));
    const map = await fieldMap(directory, prefix);
    if (prefix === "jp-scan-") {
      data.split = data.split?.map(asset => asset.id === "review-image-jp-scan-11"
        ? { ...asset, src: "/api/turntable-preview/review-image-jp-scan-ip-current.webp" } : asset);
    }
    if (prefix === "jp-wheel-") {
      const ipAssetId = "review-image-jp-wheel-ip-cat-stick";
      data.split = data.split?.map(asset => asset.id === "review-image-jp-wheel-31"
        ? { ...asset, size: [1254, 1254], src: `/api/turntable-preview/${ipAssetId}.webp` }
        : asset);
      const retired = new Set(["scanReward", "welcome", "prize"]);
      data.groups = data.groups.flatMap(group => {
        const scenes = group.scenes.filter(scene => !retired.has(scene.id));
        return scenes.length ? [{ ...group, scenes }] : [];
      });
      for (const scene of data.groups.flatMap(group => group.scenes)) {
        scene.images = scene.images.map(image => {
          if (image.key === "BannerAnim03Image") return { ...image, id: "review-image-jp-wheel-banner-03", size: [1200, 1440] };
          if (image.key === "IPImage") return { ...image, id: ipAssetId, size: [1254, 1254] };
          return image;
        });
      }
      const feed = data.groups.flatMap(group => group.scenes).find(scene => scene.id === "feed");
      if (feed) {
        feed.title = "内嵌式异形卡";
        feed.preview.title = feed.title;
        if (feed.motion) feed.motion.title = "内嵌式异形卡动效";
      }
    }

    if (!prefix && map?.extra?.length) {
      const guide = map.extra.find(s=>s.id==="guide");
      if(guide) data.groups.find(g=>g.id==="cold")?.scenes.push(guide);
      data.groups.splice(3,0,{id:"task",title:"任务页",scenes:map.extra.filter(s=>s.id!=="guide")});
    }
    const files = new Map<string, Promise<boolean>>();

    function exists(file: string, pattern: RegExp) {
      if (!pattern.test(file)) return Promise.resolve(false);
      const cached = files.get(file);
      if (cached) return cached;
      const check = stat(join(directory, file)).then((info) => info.isFile() && info.size > 0, () => false);
      files.set(file, check);
      return check;
    }

    await Promise.all(data.groups.flatMap(({ scenes }) => scenes.map(async (scene) => {
      scene.regions = map?.scenes[scene.id];
      await Promise.all(scene.images.map(async (image) => {
        if (!image.unavailable) image.unavailable = !await exists(`${image.id}.webp`, /^review-image-[a-z0-9-]+\.webp$/);
      }));
      if (scene.motion && !scene.motion.unavailable) {
        scene.motion.unavailable = !await exists(scene.motion.file, /^review-motion-[a-z0-9-]+\.mp4$/);
      }
    })));

    const scan=prefix.includes("scan");
    const base=scan?"us-scan-":"us-wheel-";
    const template:ReviewPackage = prefix===base ? data : await readFile(join(directory,base+"review.json"),"utf8").then(s=>JSON.parse(s)).catch(()=>data);
    const usMap=prefix===base ? map : await fieldMap(directory,base);
    applyLayout(data,template,prefix.startsWith("us")?"us":prefix.startsWith("jp")?"jp":"br",scan,usMap?.scenes??{});
    if (!prefix) {
      const [reference, referenceMap] = await Promise.all([
        readFile(join(directory, "jp-wheel-review.json"), "utf8").then(s => JSON.parse(s) as ReviewPackage).catch(() => undefined),
        fieldMap(directory, "jp-wheel-"),
      ]);
      if (reference) {
        for (const scene of reference.groups.flatMap(group => group.scenes)) {
          scene.regions = referenceMap?.scenes[scene.id];
        }
        applyLayout(reference, template, "jp", false, usMap?.scenes ?? {});
        await applyJpYearEndShare(reference, false, id => exists(id + ".webp", /^review-(?:page|image)-[a-z0-9-]+\.webp$/));
      }
      await applyBrWheelReview(data, file => exists(file, /^review-image-[a-z0-9-]+\.webp$/), reference);
      await applyBrWheelMarkedDesign(data, file => exists(file, /^review-(?:page|image)-[a-z0-9-]+\.webp$/));
      await completeBrWheel(data, file => exists(file, /^review-image-[a-z0-9-]+\.webp$/));
      const motionFiles = [
        ["main", "br-spin-wheel-ip"],
        ["cold3", "br-cold3-current"],
        ["feed", "br-feed-current"],
      ] as const;
      const scenes = data.groups.flatMap(group => group.scenes);
      for (const [sceneId, name] of motionFiles) {
        const scene = scenes.find(item => item.id === sceneId);
        const file = "review-motion-" + name + "-overlay.webm";
        const archive = "review-motion-" + name + ".zip";
        if (scene?.motion && await exists(file, /^review-motion-[a-z0-9-]+\.webm$/)
            && await exists(archive, /^review-motion-[a-z0-9-]+\.zip$/)) {
          scene.motion = { ...scene.motion, file, archive, unavailable: false, note: "" };
        }
      }
      const gift = scenes.find(scene => scene.id === "gift");
      const giftFile = "review-motion-br-gift-current-overlay.webm";
      if (gift?.motion && await exists(giftFile, /^review-motion-[a-z0-9-]+\.webm$/)) {
        gift.motion = { ...gift.motion, file: giftFile, unavailable: false };
      }
      const reflow = scenes.find(scene => scene.id === "reflow");
      const v5 = "review-motion-br-reflow-v5-current";
      if (reflow?.motion && await exists(v5 + ".mp4", /^review-motion-[a-z0-9-]+\.mp4$/)
          && await exists(v5 + "-overlay.webm", /^review-motion-[a-z0-9-]+\.webm$/)) {
        reflow.motion = { ...reflow.motion, file: v5 + ".mp4", unavailable: false, note: "" };
      }
    }
    if (prefix === "jp-wheel-") {
      const removedColors = new Set([
        "BannerCardTextColor", "cardBgColor", "cardBtnBgColor", "cardBtnTextColor",
        "cardRewardColorr", "cardRewardColor", "themeMode", "textHighLightColor", "buttonBgColor",
        "buttonTextColor", "buttonSubBgColor", "buttonSubTextColor", "buttonFixBgColor",
        "TributeComponentThemeMode", "MainActivityColor", "MainButtonTextColor", "ReflowBigCardColorScheme",
      ]);
      data.colors = data.colors.filter(color => !removedColors.has(color.key));
      for (const scene of data.groups.flatMap(group => group.scenes)) {
        scene.colors = scene.colors.filter(key => !removedColors.has(key));
        scene.palette = scene.palette?.filter(color => !removedColors.has(color.key));
        scene.images = scene.images.filter(image => image.key !== "BannerCardImage");
      }
      for (const scene of data.groups.flatMap(group => group.scenes)) {
        const motion = scene.motion;
        if (!motion) continue;
        if (/^cold[123]$/.test(scene.id)) {
          const base = `review-motion-jp-wheel-${scene.id}-replacement`;
          const file = base + "-overlay.webm";
          const archive = base + ".zip";
          if (await exists(file, /^review-motion-[a-z0-9-]+\.webm$/) &&
              await exists(archive, /^review-motion-[a-z0-9-]+\.zip$/)) {
            scene.motion = { ...motion, file, archive, unavailable: false, note: "" };
          }
        } else if (scene.id === "reflow") {
          const file = "review-motion-jp-wheel-reflow-replacement.mp4";
          if (await exists(file, /^review-motion-[a-z0-9-]+\.mp4$/)) {
            scene.motion = { ...motion, file, unavailable: false };
          }
        }
      }
      const gift = data.groups.flatMap(group => group.scenes).find(scene => scene.id === "gift");
      const giftFile = "review-motion-jp-wheel-gift-opening.webm";
      if (gift && await exists(giftFile, /^review-motion-[a-z0-9-]+\.webm$/)) {
        gift.motion = { title: "礼盒打开动效", note: "GiftOpeningAnimation", file: giftFile };
      }
      const feed = data.groups.flatMap(group => group.scenes).find(scene => scene.id === "feed");
      const motionFile = "review-motion-jp-wheel-embedded-feed.mp4";
      if (feed?.motion && await exists(motionFile, /^review-motion-[a-z0-9-]+\.mp4$/)) {
        feed.motion = { ...feed.motion, file: motionFile, unavailable: false };
      }
    }
    if (prefix === "jp-wheel-" || prefix === "jp-scan-") {
      await applyJpYearEndShare(data, scan, id => exists(id + ".webp", /^review-(?:page|image)-[a-z0-9-]+\.webp$/));
      if (scan) await applyJpScanReview(data, id => exists(id + ".webp", /^review-(?:page|image)-[a-z0-9-]+\.webp$/));
      const assets: [string, string, string, number, number, number, number][] = [
        ["scan-taskcard", "TaskCardImage", "扫码 · 任务入口配图", 264, 382.4, 110, 166],
        ["scan-highreach", "HighReachCardBannerImg", "扫码 · 纵向任务配图", 36, 629, 88, 112],
        ["wheel-taskcard", "TaskCardImage", "转盘 · 任务入口配图", 264, 382.4, 110, 166],
        ["wheel-highreach", "HighReachCardBannerImg", "转盘 · 纵向任务配图", 36, 773, 88, 112],
        ["wheel-subcontent", "subContentImage", "转盘 · 下挂横幅", 36, 1150, 316, 88],
      ];
      const images = await Promise.all(assets.map(async ([name, key, title, x, y, w, h]) => {
        const id = "review-image-jp-newyear-task-" + name;
        const current = name === "scan-taskcard" && await exists(id + "-current.webp", /^review-image-[a-z0-9-]+\.webp$/);
        return { id, key, title, size: (current ? [880, 1328] : [w * 4, h * 4]) as [number, number],
          src: current ? `/api/turntable-preview/${id}-current.webp` : undefined,
          slot: [x/3.9, y/13.02, w/3.9, h/13.02] as [number, number, number, number],
          placement: "instance" as const,
          unavailable: !current && !await exists(id + ".webp", /^review-image-[a-z0-9-]+\.webp$/) };
      }));
      const group = data.groups.find(group => group.scenes.some(scene => scene.id === "taskMulti"));
      const vertical = group?.scenes.find(scene => scene.id === "taskVertical");
      const newPage = scan ? "review-page-jp-eoy-scan-newyear-task" : "review-page-jp-eoy-wheel-newyear-task";
      const useNewPage = await exists(newPage + ".webp", /^review-page-[a-z0-9-]+\.webp$/);
      const taskBox = (x: number, y: number, w: number, h: number) => {
        const box = frame(x, y, w, h);
        box[1] *= 844 / 1302;
        box[3] *= 844 / 1302;
        return box;
      };
      if (prefix === "jp-wheel-" && group) {
        const retired = new Set(useNewPage ? ["taskVertical", "taskEntry"] : ["taskMulti", "taskVertical", "taskEntry"]);
        group.scenes = group.scenes.filter(scene => !retired.has(scene.id));
      }
      if (scan && useNewPage && group) {
        group.scenes = group.scenes.filter(scene => scene.id !== "taskVertical");
      }
      const multi = group?.scenes.find(scene => scene.id === "taskMulti");
      const multiPreview = scan ? "review-page-jp-eoy-scan-task-multi" : "review-page-jp-eoy-wheel-task-multi";
      if (multi && useNewPage && await exists(multiPreview + ".webp", /^review-page-[a-z0-9-]+\.webp$/)) {
        multi.title = "多卡样式";
        multi.figmaNode = scan ? "225:131704" : "231:106167";
        multi.preview = { id: multiPreview, title: multi.title, size: [716, 332] };
        multi.images = images.filter(image => image.key === "TaskCardImage" && image.id.includes(scan ? "-scan-" : "-wheel-"));
        const keys = [
          ["cardBgColor", taskBox(16,382,358,166)],
          ["cardRewardColor", taskBox(32,462,170,22)],
          ["cardBtnBgColor", taskBox(32,500,168,32)],
          ["cardBtnTextColor", taskBox(80,503,72,26)],
        ] as const;
        multi.regions = keys.map(([bg, box]) => ({ bg, box, base: "transparent" }));
        if (scan) {
          const defaults: Record<string, string> = {
            cardBgColor: "#efb01d", cardRewardColor: "#d82e34", cardBtnTextColor: "#b7820d",
          };
          for (const color of [...(multi.palette ?? []), ...data.colors]) {
            if (defaults[color.key]) color.value = defaults[color.key];
          }
        } else {
          multi.colors = jpWheelTaskCardColors.map(color => color.key);
          multi.palette = jpWheelTaskCardColors.map(color => ({ ...color, field: color.key, opacity: 100 }));
          data.colors.push(...jpWheelTaskCardColors.map(color => ({ ...color, mode: "Figma 参考", prompt: null })));
          const boxes = [taskBox(32,416,226,42), taskBox(32,462,170,22), taskBox(32,500,168,32)];
          multi.regions.push(...jpWheelTaskCardCopy.fields.map((field, index) => ({
            field: field.key, label: field.label, copy: field.text,
            index: jpWheelTaskCardCopy.id + "/" + index, box: boxes[index], base: "transparent",
          })));
        }
      }
      const progressY = scan ? 731 : 875;
      group?.scenes.unshift({
        id: "jpNewYearTask", title: "新年任务页 · 整页预览", market: "jp", scan,
        figmaNode: scan || !useNewPage ? "225:104747" : "231:101564",
        images: images.filter(image => image.id.includes(scan ? "-task-scan-" : "-task-wheel-") && (!multi || image.key !== "TaskCardImage")),
        contextImages: [...multi?.images.filter(image => image.key === "TaskCardImage") ?? [],
          ...images.filter(image => image.id.includes(scan ? "-task-wheel-" : "-task-scan-"))],
        colors: useNewPage ? vertical?.colors ?? [] : [],
        palette: useNewPage ? vertical?.palette : undefined,
        regions: useNewPage ? [
          { box: taskBox(136,progressY,39,6), bg: "ProgressBarFinishColor", base: "transparent" },
          { box: taskBox(175,progressY,40,6), bg: "ProgressBarFinishEndColor", base: "transparent" },
          { box: taskBox(215,progressY,45,6), bg: "ProgressBarUnfinishColor", base: "transparent" },
        ] : undefined,
        motion: null,
        preview: { id: useNewPage ? newPage : "review-image-jp-newyear-task-header",
          title: "新年任务页 · 整页预览", size: [390, 1302] },
      });
    }
    let japanese: ReviewPackage | undefined;
    if (!prefix || prefix === "br-scan-") {
      const referencePrefix = scan ? "jp-scan-" : "jp-wheel-";
      const [reference, referenceFields] = await Promise.all([
        readFile(join(directory, referencePrefix + "review.json"), "utf8")
          .then(content => JSON.parse(content) as ReviewPackage).catch(() => undefined),
        fieldMap(directory, referencePrefix),
      ]);
      japanese = reference;
      for (const scene of japanese?.groups.flatMap(group => group.scenes) ?? []) {
        scene.regions = referenceFields?.scenes[scene.id];
      }
    }
    if (!scan) {
      const retiredShareColors = new Set(["ShareImageTitleColor", "ShareImageTextColor"]);
      data.colors = data.colors.filter(color => !retiredShareColors.has(color.key));
      for (const scene of data.groups.flatMap(group => group.scenes)) {
        scene.colors = scene.colors.filter(key => !retiredShareColors.has(key));
        scene.palette = scene.palette?.filter(color => !retiredShareColors.has(color.key));
        scene.regions = scene.regions?.filter(region => !retiredShareColors.has(region.ink ?? "") &&
          !retiredShareColors.has(region.bg ?? ""));
        if (prefix === "jp-wheel-" && scene.id !== "main") {
          scene.images = scene.images.filter(image => image.key !== "FingerImage");
        }
      }
    }
    const removedReflowColor = "ReflowBigCardColorScheme";
    data.colors = data.colors.filter(color => color.key !== removedReflowColor);
    for (const scene of data.groups.flatMap(group => group.scenes)) {
      scene.colors = scene.colors.filter(key => key !== removedReflowColor);
      scene.palette = scene.palette?.filter(color => color.key !== removedReflowColor);
      for (const region of scene.regions ?? []) {
        if (region.bg === removedReflowColor) region.bg = undefined;
      }
    }
    if (!prefix || prefix === "br-scan-") {
      const group = data.groups.find(item => item.scenes.some(scene => scene.id === "reflow"));
      if (group && !group.scenes.some(scene => scene.id === "expired")) {
        group.scenes.push({
          id: "expired", title: "V5 · 已过期", market: "br", scan,
          preview: { id: `review-page-br-${scan ? "scan-" : ""}expired`, title: "V5 · 已过期", size: [390,844] },
          images: [], colors: [], motion: null,
        });
      }
    }
    if (prefix === "br-scan-") {
      if (japanese) {
        applyLayout(japanese, template, "jp", true, usMap?.scenes ?? {});
        const hasImage = (id: string) => exists(id + ".webp", /^review-(?:page|image)-[a-z0-9-]+\.webp$/);
        await applyJpYearEndShare(japanese, true, hasImage);
        await applyJpScanReview(japanese, hasImage);
      }
      applyBrScanLayouts(data, japanese);
      const feedFile = "review-motion-br-scan-feed-current-overlay.webm";
      const feedArchive = "review-motion-br-scan-feed-current.zip";
      const reflowFile = "review-motion-br-scan-reflow-current.mp4";
      const [hasFeed, hasArchive, hasReflow] = await Promise.all([
        exists(feedFile, /^review-motion-[a-z0-9-]+\.webm$/),
        exists(feedArchive, /^review-motion-[a-z0-9-]+\.zip$/),
        exists(reflowFile, /^review-motion-[a-z0-9-]+\.mp4$/),
      ]);
      for (const scene of data.groups.flatMap(group => group.scenes)) {
        if (scene.id === "feed" && hasFeed && hasArchive) {
          scene.motion = { title: "沉浸式异形卡动效", file: feedFile, archive: feedArchive, note: "" };
        }
        if (scene.id === "reflow" && hasReflow) {
          scene.motion = { title: "V5 · 进行中动效", file: reflowFile, note: "" };
        }
      }
    }
    organizeReviewScenes(data, japanese);
    const shareTitle = "SharePanelTitleColor";
    const titleTone = prefix.startsWith("jp") ? "黑色" : "白色";
    for (const color of data.colors) if (color.key === shareTitle) color.value = titleTone;
    for (const scene of data.groups.flatMap(group => group.scenes)) {
      for (const color of scene.palette ?? []) {
        if (color.key === shareTitle) Object.assign(color, { value: titleTone, options: ["黑色", "白色"], opacity: undefined });
      }
    }
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "本地审核素材读取失败" }, { status: 503 });
  }
}
