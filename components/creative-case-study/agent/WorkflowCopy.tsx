"use client";

import { LocalEditor } from "./LocalEditor";
import { SkillDesk } from "./SkillDesk";
import { hasImages, type Market, type Mode, type Tab, type Patch } from "./catalog";
import lab from "./studio.module.css";
import { RegenerateDialog, estimate, type RetryTarget } from "../TurntableRegenerate";
import { MotionFiles, readMotion } from "../TurntableMotionFiles";
import { bindScenes } from "../TurntableLiveFields";
import { MotionList, applyMotionImageReview, useMotionImagePreparation, withMotions, motionUrl, recordMotion, type MotionControl, type MotionDraft } from "../TurntableMotion";
import { localCaseDraft } from "../TurntableLocalDraft";
import { paint } from "../TurntablePackageColors";
import Link from "next/link";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Artwork, defaultEdit, assetSource, assetUrl, concepts as brConcepts, preload, recordedConcept as brRecorded, splitAssets as brSplit } from "../TurntableWorkbenchAssets";
import type { Asset } from "../TurntableWorkbenchAssets";
import { getPreviewTranslations, TranslationStage, useTurntableTranslation } from "../TurntableStagePanels";
import { normalizedFile } from "../TurntableSceneEdit";
import type { LogoFiles, SceneEdit } from "../TurntableSceneEdit";
import { TurntableOverview } from "../TurntableOverview";
import { TurntableDelivery } from "../TurntableDelivery";
import { StageHeading, TurntableStageFrame } from "../TurntableStageFrame";
import { TurntableReviewPreview } from "../TurntableReviewPreview";
import type { PackageColor, PaletteChanges, ReviewScene } from "../TurntableReviewData";
import { defaultReviewEditor, ReviewProgress, TurntableReviewStage, useTurntableReview } from "../TurntableReviewStage";
import { extendedAssets as brExtended, ExtensionResults, getExtensionScenes, SplitResults } from "../TurntableGenerationPreview";
import type { ExtensionScene, ExtensionView } from "../TurntableGenerationPreview";
import { PhonePreview } from "../TurntablePhonePreview";
import { TurntableAssetIcon, TurntableGuideHand } from "../TurntableAssetIcon";
import { gameplays, groupsForMoment, promptConfigPath, type Gameplay } from "../TurntablePromptData";
import { countries } from "../TurntableSchema";
import type { Country } from "../TurntableSchema";
import { applyCountryOverrides, useCountryOverrides } from "../TurntableCountrySettings";
import { useTurntableSchema } from "../useTurntableSchema";
import { themeDirections } from "../TurntableThemeDirections";
import { colorChannels, safeImage } from "../TurntableTrials";
import { TurntablePromptPreview } from "../TurntablePromptPreview";
import promptStyles from "../TurntablePromptEditor.module.css";
import reviewStyles from "../TurntableReviewStage.module.css";
import styles from "../TurntableWorkbench.module.css";
import studio from "../TurntableStudio.module.css";

const colorHash = "#turntable-generated-colors";
const compactQuery = "(max-width: 58rem)";

const previewWork = {
  2: { title: "正在载入历史主视觉", duration: 950 },
  3: { title: "正在载入拆图结果", duration: 1150 },
  4: { title: "正在检查图片、颜色和动效", duration: 1450 },
} as const;
type GenerationResult = keyof typeof previewWork;
const rewardQuestion = "接下来选择激励物。可以使用这个国家的默认激励物，也可以上传替换图。";
const referenceQuestion = "激励物已选好。这次需要使用主视觉风格和 IP 参考图吗？";
const brReferences: Asset[] = [
  { id: "review-image-br-scan-ref-ruby", title: "巴西万圣节主题参考图", size: [2048, 1153] },
  { id: "halloween-reference-ip", title: "巴西万圣节 IP 参考图", size: [1254, 1254] },
];

const stages = [
  { label: "素材生成", step: 0 },
  { label: "多语言翻译", step: 5 },
  { label: "设计审核及改图", step: 6 },
  { label: "预览", step: 7 },
];

type Message =
  | { author: "assistant"; text: string; result?: GenerationResult; estimate?: string }
  | { author: "user"; text: string; references?: boolean };


const replayLabels = { 2: "重新载入主视觉", 3: "重新载入拆图", 4: "重新载入延展素材" };
const replayReplies = {
  2: "已重新载入历史主视觉方案。",
  3: "已重新载入此案例的拆图。",
  4: "已更新图片、颜色和动效的完成情况。可以在延展结果中查看。",
};
const setupHints = {
  direction:"选择一个主题方向", reward:"选择默认激励物或上传替换图", replaceReward:"上传激励物后确认",
  mode:"选择是否使用参考图", references:"风格和 IP 各选一张，可使用案例图或自己上传", ready:"核对配置后可继续体验存档案例",
};
type Setup = "direction" | "reward" | "replaceReward" | "mode" | "references" | "ready";


function subscribeToLayout(onChange: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

type WorkbenchProps = {
  embedded?: boolean;
  initialCountry?: string;
  initialGameplay?: Gameplay;
  initialStep?: "translation" | "review" | "preview" | "overview";
};

function exampleFor(country: Country, gameplay: Gameplay) {
  if (country==="JP") return gameplay==="scan_code_support" ? "日本能剧舞台，描边风格，新年" : "新年，描边风格，日本能剧舞台";
  return country==="BR" ? "巴西万圣节" : "万圣节";
}

// Independent workflow copy. It shares the case readers and presentational components only.
export function WorkflowCopy({ embedded = false, initialStep, country, setCountry, gameplay, setGameplay, theme, setTheme,
    market,screen,method,changeMethod,go,tool,brief,onProgress }: WorkbenchProps & {
  market:Market; screen:Tab; method:Mode; changeMethod:(method:Mode)=>void; go:(screen:Tab)=>void;
  tool:string; brief:string; onProgress:(started:boolean)=>void;
  theme:string; setTheme:(subject:string)=>void;
  country: Country;
  gameplay: Gameplay;
  setCountry: (value: Country) => void;
  setGameplay: (value: Gameplay) => void;
}) {
  const fromColors = useSyncExternalStore(subscribeToHash,
    () => window.location.hash === colorHash, () => false);
  const japan = country === "JP";
  const scan = gameplay === "scan_code_support";
  const caseId = japan ? (scan ? "jp-scan" : "jp-wheel") : "br";
  const hasCase = japan || country === "BR";
  const entry = !hasCase ? 0
    : initialStep === "preview" || initialStep === "overview" ? 7 : initialStep === "review" ? 6 : initialStep === "translation" ? 5 : fromColors ? 4 : 0;
  const { result: review, refresh: refreshReview } = useTurntableReview(hasCase, caseId);
  const project = japan ? (scan ? "日本扫码助力 · 新年能剧舞台" : "日本转盘 · 新年能剧舞台") : "巴西万圣节";
  const concepts = japan ? review?.data?.concepts ?? [] : brConcepts;
  const referenceImages = japan ? review?.data?.references ?? [] : brReferences;
  const splitAssets = japan ? review?.data?.split ?? [] : brSplit;
  const extendedAssets = japan ? review?.data?.groups.flatMap((group) => group.scenes.map((scene) => scene.preview)) ?? [] : brExtended;
  const generationAssets = { 2: concepts, 3: splitAssets, 4: extendedAssets };
  const recordedConcept = japan ? concepts.find(({ id }) => id === review?.data?.recordedId) ?? concepts.at(-1) : brRecorded;
  const selectedTitle = japan ? recordedConcept?.title : "方案 02";
  const [currentStep, setCurrentStep] = useState<number>();
  const index = currentStep ?? entry;
  const [patch,setPatch]=useState<Patch>();
  const [jump,setJump]=useState(0);
  const [revision,setRevision]=useState(0);
  const progressed=index>0 || !!patch;
  useEffect(()=>{onProgress(progressed);},[onProgress,progressed]);
  const [generationStep, setGenerationStep] = useState<number>();
  const [furthestStep, setFurthestStep] = useState<number>();
  const [setup, setSetup] = useState<Setup>("direction");
  const schema = useTurntableSchema(gameplay);
  const countryOverrides = useCountryOverrides(gameplay);
  const workflow = schema?.data && applyCountryOverrides(schema.data, countryOverrides);
  const countryLabel = countries[country];
  const countryAnchors = workflow?.anchors[country];
  function presetImage(kind: "home" | "coin" | "ip") {
    const source = kind === "home" ? workflow?.home[country] : countryAnchors?.[kind];
    const original = kind === "home" ? schema?.data?.home[country] : schema?.data?.anchors[country]?.[kind];
    return japan && source === original ? assetUrl(`review-image-${caseId}-${kind}`) : safeImage(source);
  }
  const defaultRewardImage = review?.data?.reward ? assetSource(review.data.reward) : presetImage("coin");
  const [visualConfigKey, setVisualConfigKey] = useState("");
  const [styleFile, setStyleFile] = useState<File>();
  const [ipFile, setIpFile] = useState<File>();
  const [rewardFile, setRewardFile] = useState<File>();
  const [messages, setMessages] = useState<Message[]>([]);
  const exampleTheme = exampleFor(country,gameplay);
  const historicalReplay = japan ? [exampleTheme, project, "新年", "日本能剧舞台", "能剧舞台"].includes(theme.trim())
    : country === "BR" && ["巴西万圣节", "万圣节"].includes(theme.trim());
  const [emblemGlint, setEmblemGlint] = useState(0);
  const [attached, setAttached] = useState<string[]>([]);
  const [candidate, setCandidate] = useState<Asset>();
  const adopted = !!candidate && candidate.id === recordedConcept?.id;
  const [selectedId, setSelectedId] = useState("");
  const [splitFocused, setSplitFocused] = useState(false);
  const [assetReplacements, setAssetReplacements] = useState<Record<string, { preview: string; file: File; size: Asset["size"] }>>({});
  const [draftStatus, setDraftStatus] = useState("");
  const [draftBusy, setDraftBusy] = useState(false);
  const [retryTarget,setRetryTarget] = useState<RetryTarget>();
  const [focusedMotion,setFocusedMotion] = useState<string>();
  const [motionTime,setMotionTime] = useState<string>();
  const [assetNotice, setAssetNotice] = useState("");
  const [assetUploading, setAssetUploading] = useState(false);
  const uploadSequence = useRef(0);
  const [extensionView, setExtensionView] = useState<ExtensionView>();
  const [extensionSceneId, setExtensionSceneId] = useState<string>();
  const [pending, setPending] = useState<{ step: GenerationResult; estimate: string }>();
  const [focusedColor, setFocusedColor] = useState<string>();
  const busy = pending !== undefined;
  const pendingWork = pending ? previewWork[pending.step] : undefined;
  const running = useRef(false);
  const [error, setError] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [stageTip, setStageTip] = useState<{ index: number; text: string }>();
  const [assetsOverride, setAssetsOverride] = useState<boolean>();
  const translation = useTurntableTranslation(index >= 5, caseId, project);
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, SceneEdit>>({});
  const [reviewAsset, setReviewAsset] = useState<Asset>();
  const [reviewEditor, setReviewEditor] = useState(defaultReviewEditor);
  const [overview,setOverview] = useState(hasCase && initialStep === "overview");
  const [playSequence, setPlaySequence] = useState(false);
  const [sequenceFinished, setSequenceFinished] = useState(false);
  const [logos, setLogos] = useState<LogoFiles>({});
  const [edits, setEdits] = useState<Record<string, SceneEdit>>({});
  const [promptOpen, setPromptOpen] = useState(false);
  const promptDialog = useRef<HTMLDialogElement>(null);
  const toolsToggle = useRef<HTMLElement>(null);
  const toolsMenu = useRef<HTMLDetailsElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const latestMessage = useRef<HTMLDivElement>(null);
  const resultAnchor = useRef<HTMLDivElement>(null);
  const recommendedCandidate = useRef<HTMLButtonElement>(null);
  const previousIndex = useRef(index);
  const pictureDialog = useRef<HTMLDialogElement>(null);
  const [openedImage, setOpenedImage] = useState<Asset>();
  const themeInput = useRef<HTMLInputElement>(null);
  const navToggle = useRef<HTMLButtonElement>(null);
  const assetsButton = useRef<HTMLButtonElement>(null);

  const compact = useSyncExternalStore(subscribeToLayout, () => window.matchMedia(compactQuery).matches, () => false);
  const availableStep = generationStep ?? (hasCase && (fromColors || entry >= 5) ? 4 : 0);
  const reachableStep = Math.max(availableStep, furthestStep ?? entry);
  const generation = index < 5;
  const assetsOpen = generation && (assetsOverride ?? (!compact && index >= 3));

  const [uploadingMotion, setUploadingMotion] = useState<string>();
  const [motionNotice, setMotionNotice] = useState<MotionControl["notice"]>();
  const [motionDraft, setMotionDraft] = useState<MotionDraft>({});
  const motionPreparation = useMotionImagePreparation(setMotionDraft);
  const [recording, setRecording] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const batch = useRef(0);
  const currentEdits = { ...edits, ...reviewDrafts };
  const reviewData = bindScenes(withMotions(review?.data, caseId === "jp-wheel", motionDraft), translation, currentEdits.palette?.paletteChanges ?? {}, currentEdits, logos);
  const imageReviews = applyMotionImageReview(reviewData, motionDraft);
  const previewScenes = reviewData?.groups.flatMap(({ scenes }) => scenes);
  const finalAssets = previewScenes?.map(({ preview }) => preview);
  const motionScenes = previewScenes?.filter(({ motion }) => !!motion && !motion.unavailable) ?? [];
  const motionItems = previewScenes?.filter(s=>!!s.motion) ?? [];
  const motionBusy = !!uploadingMotion || recording.length > 0;
  const motions: MotionControl = {
    uploading: uploadingMotion, notice: motionNotice, imageReviews,
    imageBusy: assetUploading,
    preparingImages: motionPreparation.preparing,
    openImage: setOpenedImage,
    replaceImage: uploadAsset,
    regenerateImage(asset) {
      setRetryTarget({ kind: "image", asset, apply: file => uploadAsset(asset, file) });
    },
    confirmImages(id) {
      const review = imageReviews.get(id);
      if (!review?.available || motionBusy) return;
      motionPreparation.prepare(id, review.signature);
      setMotionNotice(undefined);
    },
    async upload(scene,file) {
      const imageReview = imageReviews.get(scene.id);
      if (recording.length || uploadingMotion || !imageReview?.confirmed) return;
      const token = ++batch.current;
      const id = scene.id;
      setUploadingMotion(id);
      setMotionNotice(undefined);
      setAssetNotice("正在读取视频…");
      try {
        const video = await readMotion(file);
        if (token !== batch.current) return;
        setMotionDraft(prev=>({...prev,[id]:{...prev[id],video,name:file.name,videoImages:imageReview.signature,approved:false}}));
        setFailed(prev=>prev.filter(item=>item!==id));
        setMotionNotice({id,text:"视频已更新，请重新审核。"});
        setAssetNotice(scene.motion?.title+"已上传 · 待审核");
        if (index < 5) locateMotion(id);
      } catch(error) {
        if (token !== batch.current) return;
        const text = (error instanceof Error ? error.message : "读取失败")+"，原版本已保留。";
        setMotionNotice({id,text});
        setAssetNotice(text);
      } finally {
        if (token === batch.current) setUploadingMotion(undefined);
      }
    },
    estimate: motionTime ?? estimate("motion", scan, motionItems.length),
    regenerate(scene) {
      const imageReview = imageReviews.get(scene.id);
      if (motionBusy || !imageReview?.confirmed) return;
      const original = motionDraft[scene.id]?.video ? scene : review?.data?.groups.flatMap(g=>g.scenes).find(s=>s.id===scene.id);
      setRetryTarget({kind:"motion",scene,inputs:imageReview.inputs,version:motionDraft[scene.id]?.version ?? 0,edit:currentEdits[scene.preview.id],apply:(video:string,version:number)=>{
        setMotionNotice(undefined);
        setMotionDraft(prev=>({...prev,[scene.id]:{...prev[scene.id],video,version,videoImages:imageReview.signature,approved:false}}));
        setAssetNotice(scene.motion?.title + "已更新 · 待审核");
      }, original});
    },
    scenes: motionItems, draft: motionDraft, busy: uploadingMotion ? [uploadingMotion] : recording, failed,
    approve(id,approved) {
      if (!imageReviews.get(id)?.confirmed || motionItems.find(scene => scene.id === id)?.motion?.unavailable) return;
      setMotionNotice(undefined);
      setAssetNotice("");
      setMotionDraft(prev=>({...prev,[id]:{...prev[id],approved}}));
    },
    async generate(scenes) {
      if (motionBusy) return;
      scenes = scenes.filter(scene => imageReviews.get(scene.id)?.confirmed);
      if (!scenes.length) return;
      setMotionTime(estimate("motion", scan, scenes.length, (scenes.length%3-1)*.66));
      const token = ++batch.current;
      const ids = scenes.map(s=>s.id);
      setRecording(ids);
      setFailed(prev=>prev.filter(id=>!ids.includes(id)));
      await Promise.all(scenes.map(async scene=>{
        try {
          const imageReview = imageReviews.get(scene.id)!;
          const video = await recordMotion(scene, currentEdits[scene.preview.id], 0, imageReview.inputs);
          if (token === batch.current) setMotionDraft(prev=>({
            ...prev, [scene.id]: {...prev[scene.id],video,videoImages:imageReview.signature,approved:false},
          }));
        } catch {
          if (token === batch.current) setFailed(prev=>[...prev,scene.id]);
        } finally {
          if (token === batch.current) setRecording(prev=>prev.filter(id=>id!==scene.id));
        }
      }));
    },
  };
  const paletteChanges = currentEdits.palette?.paletteChanges ?? {};
  const fields = new Map<string, PackageColor>();
  for (const scene of previewScenes ?? []) {
    for (const field of scene.palette ?? []) if (!fields.has(field.key)) fields.set(field.key, field);
  }
  const reviewColors = review?.data?.colors.filter(({ key }) => {
    const field = fields.get(key);
    return key !== "NaviBar1IconImage" && !field?.readonly && field?.options?.length !== 1;
  }).map((color) => {
    if (!fields.has(color.key)) {
      const rgba = colorChannels(color.value ?? "");
      fields.set(color.key, { ...color, field: color.key, generated: true, opacity: rgba ? Math.round(rgba[3] / 2.55) : 100 });
    }
    const change = paletteChanges[color.key];
    if (!change) return color;
    const rgb = colorChannels(paint(change.value));
    const value = rgb && change.opacity !== undefined && change.opacity < 100
      ? `rgba(${rgb.slice(0, 3).join(", ")}, ${change.opacity / 100})` : change.value;
    return { ...color, value };
  });

  function changeExtensionColor(key: string, value?: PaletteChanges[string]) {
    setReviewDrafts((previous) => {
      const palette = previous.palette ?? edits.palette ?? defaultEdit;
      const changes = { ...(previous.palette ?? edits.palette)?.paletteChanges };
      if (value) changes[key] = value;
      else delete changes[key];
      return { ...previous, palette: { ...palette, paletteChanges: changes } };
    });
    setAssetNotice(value ? "颜色已更新 · 仅本轮保留" : "已恢复原色");
  }
  const generatedColorCount = reviewColors?.filter(({ value }) => value !== null).length;
  const previewAssets = finalAssets ?? [];
  function replaceAsset(asset: Asset): Asset {
    const override = previewScenes?.map((scene) => currentEdits[scene.preview.id]?.sources?.[asset.id])
      .find((source) => source?.replacement);
    if (override?.replacement && override.replacement !== assetReplacements[asset.id]?.preview) {
      return { ...asset, src: override.replacement };
    }
    const replacement = assetReplacements[asset.id];
    return replacement ? { ...asset, src: replacement.preview, size: replacement.size } : asset;
  }

  const splitMaterials = splitAssets.map(replaceAsset);
  const extensionScenes = (japan && !review?.data ? [] : getExtensionScenes(review?.data)).map((scene) => ({
    ...scene, assets: scene.assets.map(replaceAsset),
  }));
  const extensionMaterials = Array.from(new Map([...(japan ? [] : extendedAssets.map(replaceAsset)), ...extensionScenes.filter((scene) => !scene.baseOnly).flatMap(({ assets }) => assets)]
    .map((asset) => [asset.id, asset])).values());
  const currentAssets = index === 3 ? splitMaterials : index === 4 ? extensionMaterials : index === 7 ? previewAssets : [];
  const selectedAsset = currentAssets.find(({ id }) => id === selectedId) ?? currentAssets[0];
  const deliveryAsset = index === 2 ? candidate : index === 6 ? reviewAsset : selectedAsset;
  const previewScene = previewScenes?.find(({ preview }) => preview.id === selectedAsset?.id);
  const extraAssets = [...splitMaterials, ...extensionMaterials].filter((item) =>
    assetReplacements[item.id] && !previewScenes?.some((scene) => scene.images.some((image) => image.id === item.id)));
  const extraColors = reviewColors?.filter(({ key }) =>
    paletteChanges[key] && !previewScenes?.some((scene) => scene.palette?.some((field) => field.key === key)));
  const activeEdit = selectedAsset && (reviewDrafts[selectedAsset.id] ?? edits[selectedAsset.id]);
  const previewLanguage = translation.draft.targetLanguage;
  const previewTranslations = getPreviewTranslations(translation, previewLanguage);
  const activeStage = index < 5 ? 0 : index - 4;
  const promptGroups = groupsForMoment(index);
  const showPromptConfig = process.env.NODE_ENV === "development";
  const retryAssetStep = index === 3 ? 3 : availableStep >= 4 ? 4 : availableStep >= 3 ? 3 : undefined;
  const assetGroups = [
    ...(availableStep >= 3 ? [{ step: 3, label: "拆分素材", assets: splitMaterials }] : []),
    ...(availableStep >= 4 ? [{ step: 4, label: "场景延展", assets: extensionMaterials }] : []),
  ];

  useEffect(() => {
    workspace.current?.scrollTo(0, 0);
    canvas.current?.scrollTo(0, 0);
  }, [index]);

  useEffect(() => {
    if (!stageTip) return;
    const timeout = window.setTimeout(() => setStageTip(undefined), 4000);
    return () => window.clearTimeout(timeout);
  }, [stageTip]);

  useEffect(() => {
    const stageChanged = previousIndex.current !== index;
    previousIndex.current = index;
    if (index >= 5) return;
    const last = messages.at(-1);
    const latestIsResult = last?.author === "assistant" && last.result === index;
    const prioritizeResult = !pending && index >= 2 && stageChanged && !latestIsResult;
    const target = prioritizeResult ? resultAnchor.current : latestMessage.current;
    const view = canvas.current;
    if (!view) return;
    const bounds = view.getBoundingClientRect();
    if (target) view.scrollTop += target.getBoundingClientRect().top - bounds.top - 68;
    if (index === 2 && !adopted && !pending && recommendedCandidate.current) {
      const hand = recommendedCandidate.current.querySelector('[data-guide-placement="edge"]');
      const bottom = (hand ?? recommendedCandidate.current).getBoundingClientRect().bottom;
      const overflow = bottom + 8 - bounds.bottom;
      if (overflow > 0) view.scrollTop += overflow;
    }
  }, [index, messages, pending, adopted]);

  useEffect(() => {
    const dialog = pictureDialog.current;
    if (openedImage && dialog && !dialog.open) dialog.showModal();
  }, [openedImage]);

  useEffect(() => {
    const dialog = promptDialog.current;
    if (promptOpen && dialog && !dialog.open) dialog.showModal();
  }, [promptOpen]);

  useEffect(() => {
    function dismissOnOutsidePress(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      const menu = toolsMenu.current;
      if (menu?.open && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismissOnOutsidePress);
    return () => document.removeEventListener("pointerdown", dismissOnOutsidePress);
  }, []);

  function movePointerDots(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const element = event.currentTarget;
    const bounds = element.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    element.dataset.pointerActive = "";
    element.style.setProperty("--wake-x", `${x}px`);
    element.style.setProperty("--wake-y", `${y}px`);
    element.style.setProperty("--wake-shift-x", `${(x / bounds.width - .5) * 10}px`);
    element.style.setProperty("--wake-shift-y", `${(y / bounds.height - .5) * 10}px`);
  }

  function openMoment(step: number) {
    workspace.current?.removeAttribute("data-pointer-active");
    setOverview(false);
    setCurrentStep(step);
    setFurthestStep((current) => Math.max(current ?? entry, step));
    setStageTip(undefined);
    setAssetNotice("");
    setPlaySequence(false);
    setSequenceFinished(false);
    setSelectedId(step===7 ? reviewAsset?.id ?? "" : "");
    setSplitFocused(false);
    setExtensionSceneId(undefined);
    setExtensionView((view) => view === "color-location" ? "colors" : view);
    setFocusedColor(undefined);
    setAssetsOverride(undefined);
    setError("");
  }

  function moveGeneration(step: number) {
    setGenerationStep((current) => Math.max(current ?? (hasCase && fromColors ? 4 : 0), step));
    openMoment(step);
  }

  function reply(text: string, response?: string, references = false) {
    setMessages((current) => [
      ...current,
      { author: "user", text, references },
      ...(response ? [{ author: "assistant" as const, text: response }] : []),
    ]);
  }

  function startTheme(subject = theme.trim()) {
    if (!subject || (japan && !review?.data)) return;
    setTheme(subject);
    reply(subject, "先挑一个主题方向，再选激励物和参考图。");
    setSetup("direction");
    moveGeneration(1);
  }

  function selectReward(answer: string) {
    reply(answer, referenceQuestion);
    setSetup("mode");
  }

  function backSetup() {
    if (setup==="direction") {
      setMessages([]);
      openMoment(0);
      setGenerationStep(0);
      setFurthestStep(0);
      return;
    }
    const previous: Setup = setup==="ready" ? (visualConfigKey==="有参考图主视觉提示词"?"references":"mode")
      : setup==="references"?"mode":setup==="mode" && rewardFile?"replaceReward"
      : setup==="mode" || setup==="replaceReward"?"reward":"direction";
    if(previous!=="references"){setAttached([]);setIpFile(undefined);setStyleFile(undefined);}
    if(previous!=="mode" && previous!=="references") setRewardFile(undefined);
    setMessages(current=>current.slice(0,-2));
    setSetup(previous);
    setError("");
  }

  function finishSetup(withReferences: boolean) {
    const answer = withReferences ? "使用主视觉参考图" : "不使用主视觉参考图";
    if (withReferences && usesCaseReferences && !rewardFile) {
      reply(answer, undefined, true);
      generateConcepts(`查看${project}历史主视觉`);
      return;
    }
    setVisualConfigKey(withReferences ? "有参考图主视觉提示词" : "无参考图主视觉提示词");
    reply(answer, withReferences
      ? `${countryLabel}的有参考图配置已就绪。可核对已选图片和主视觉规则。`
      : `${countryLabel}的无参考图配置已就绪。沿用国家默认 IP，无需上传风格或 IP 参考图。`);
    setSetup("ready");
  }

  async function loadStep(step: GenerationResult, request: string, response: string, assets: Asset[]) {
    if (running.current) return;
    running.current = true;
    const timing = (step===2 ? "每批 3 张 · " : step===4 ? (scan ? "扫码延展 · " : "转盘延展 · ") : "拆图 · ") + "预计用时约 " + estimate(step,scan,1,((assets.length + messages.length + step) % 7 - 3)/4);
    setPending({ step, estimate:timing });
    if (step === 4 && index !== step) moveGeneration(step);
    setError("");
    reply(request);
    try {
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : previewWork[step].duration;
      await Promise.all([
        step === 4 ? refreshReview() : Promise.all(assets.map(preload)),
        new Promise<void>((resolve) => window.setTimeout(resolve, duration)),
      ]);
      setMessages((current) => [...current, { author: "assistant", text: response, result: step, estimate:timing }]);
      if (step !== 4 && index !== step) moveGeneration(step);
    } catch {
      if (index===1) setMessages(messages);
      setError(step === 4 ? "延展素材读取失败，请在生成素材栏重试。" : "素材载入失败，请再试一次。");
    } finally {
      running.current = false;
      setPending(undefined);
    }
  }

  function generateConcepts(answer: string) {
    void loadStep(2, answer, `已载入${project}历史主视觉。选用「${selectedTitle}」后可以继续拆图。`, concepts);
  }

  async function handleLocalDraft(save: boolean) {
    setDraftBusy(true);
    setDraftStatus("");
    try {
      const previous = await localCaseDraft("agent-demo/"+caseId);
      if (save) {
        if (previous && !window.confirm("覆盖这个案例已有的本机草稿？")) return;
        await localCaseDraft("agent-demo/"+caseId, {
          stage: index, motions: motionDraft, replacements: assetReplacements,
          edits: currentEdits, logos, translation: translation.changes, selectedId: index === 6 ? reviewAsset?.id ?? selectedId : selectedId,
        });
        setEdits(currentEdits);
        setDraftStatus("已另存到当前浏览器。刷新后可手动载入。");
      } else {
        if (!previous) { setDraftStatus("当前浏览器没有此案例的草稿。"); return; }
        if (index > 0 && !window.confirm("载入本机草稿将替换本轮修改，继续吗？")) return;
        if (!review?.data) await refreshReview();
        reset();
        setAssetReplacements(previous.replacements);
        setEdits(previous.edits);
        const share=previous.replacements[market==="jp-wheel" ? "review-image-jp-wheel-54" : market==="jp-scan" ? "review-image-jp-scan-26" : "review-image-shareimage"];
        if (share) setPatch({url:share.preview,steps:[]});
        setMotionDraft(previous.motions ?? {});
        setLogos(previous.logos);
        translation.update(previous.translation);
        setGenerationStep(Math.min(4, previous.stage));
        openMoment(previous.stage);
        setSelectedId(previous.selectedId);
        setDraftStatus("已载入 " + new Date(previous.timestamp).toLocaleString() + " 的本机草稿");
      }
    } catch {
      setDraftStatus("草稿操作失败，请检查浏览器存储空间和权限。");
    } finally {
      setDraftBusy(false);
    }
  }

  function reset() {
    setPatch(undefined);
    setRevision(value=>value+1);
    if(!embedded){
      const url=new URL(window.location.href);
      url.hash="";
      url.searchParams.delete("step");
      window.history.replaceState(window.history.state,"",url);
    }
    batch.current++;
    setRetryTarget(undefined);
    setMotionTime(undefined);
    setFocusedMotion(undefined);
    setUploadingMotion(undefined);
    setMotionNotice(undefined);
    setRecording([]);
    setFailed([]);
    motionPreparation.reset();
    setMotionDraft({});
    translation.update(undefined);
    setDraftStatus("");
    setTheme("");
    setSetup("direction");
    setMessages([]);
    setAttached([]);
    setRewardFile(undefined);
    setStyleFile(undefined);
    setIpFile(undefined);
    setVisualConfigKey("");
    setCandidate(undefined);
    setExtensionView(undefined);
    uploadSequence.current += 1;
    setAssetUploading(false);
    setAssetReplacements({});
    setAssetNotice("");
    setGenerationStep(0);
    openMoment(0);
    setFurthestStep(0);
    setReviewAsset(undefined);
    setReviewDrafts({});
    setEdits({});
    setLogos({});
    setReviewEditor(defaultReviewEditor);
  }

  function closeNavigation() {
    setNavOpen(false);
    if (toolsMenu.current) toolsMenu.current.open = false;
  }

  function scrollToResult(locateColor = false) {
    requestAnimationFrame(() => {
      const view = canvas.current;
      const result = locateColor
        ? resultAnchor.current?.querySelector("[data-color-preview]")
        : resultAnchor.current;
      if (view && result) view.scrollTop += result.getBoundingClientRect().top - view.getBoundingClientRect().top - 68;
    });
  }

  function replayResult(step: GenerationResult) {
    void loadStep(step, replayLabels[step], replayReplies[step], generationAssets[step]);
  }

  function selectCandidate() {
    reply(`我选主视觉${selectedTitle}`, "确认后可以查看这套方案的拆图。");
    setCandidate(recordedConcept);
  }

  function focusExtension(scene: ExtensionScene) {
    setSelectedId(scene.assets[0].id);
    setExtensionSceneId(scene.id);
    setExtensionView("focus");
    scrollToResult();
  }

  function locateColor(key: string) {
    if (index !== 4) openMoment(4);
    setFocusedColor(key);
    setExtensionView("color-location");
    scrollToResult(true);
    if (compact) {
      setAssetsOverride(false);
      requestAnimationFrame(() => assetsButton.current?.focus({ preventScroll: true }));
    }
  }

  function showAsset(step: number, asset: Asset) {
    if (index !== step) openMoment(step);
    setSelectedId(asset.id);
    if (step === 3) {
      setSplitFocused(true);
      scrollToResult();
    }
    if (step === 4) {
      const isInScene = (scene: ExtensionScene) => scene.assets.some(({ id }) => id === asset.id);
      const scene = extensionScenes.find((item) => item.id === extensionSceneId && isInScene(item)) ?? extensionScenes.find(isInScene);
      setExtensionSceneId(scene?.id);
      setExtensionView("focus");
      scrollToResult();
    }
    if (compact) {
      setAssetsOverride(false);
      requestAnimationFrame(() => assetsButton.current?.focus());
    }
  }

  function locateMotion(id:string) {
    if(index !== 4) openMoment(4);
    setExtensionView("motion");
    setFocusedMotion(id);
    scrollToResult();
    if(compact) setAssetsOverride(false);
  }

  function retryColor(key:string) {
    const field=fields.get(key);
    if (!field || field.readonly) return;
    setRetryTarget({kind:"color",field:{...field,...paletteChanges[key]},apply:change=>{
      changeExtensionColor(key,change);
      locateColor(key);
    }});
  }

  async function uploadAsset(asset: Asset, file: File) {
    const sequence = ++uploadSequence.current;
    setAssetUploading(true);
    setAssetNotice("");
    try {
      const preview = await normalizedFile(file);
      const image = new window.Image();
      image.src = preview;
      await image.decode();
      if (sequence !== uploadSequence.current) return false;
      setAssetReplacements((current) => ({ ...current, [asset.id]: { preview, file, size: [image.naturalWidth, image.naturalHeight] } }));
      setReviewDrafts((previous) => {
        const next = { ...previous };
        for (const scene of previewScenes ?? []) {
          if (!scene.images.some((image) => image.id === asset.id)) continue;
          const id = scene.preview.id;
          const current: SceneEdit = previous[id] ?? edits[id] ?? defaultEdit;
          next[id] = { ...current, sources: { ...current.sources, [asset.id]: {
            ...defaultEdit, ...current.sources?.[asset.id], replacement: preview,
          } } };
        }
        return next;
      });
      setAssetNotice(`${asset.title}已替换 · 仅本轮保留`);
      return true;
    } catch {
      if (sequence === uploadSequence.current) setAssetNotice("图片读取失败，请选择 20 MB 以内的 PNG、JPEG、WebP 或 SVG。");
      return false;
    } finally {
      if (sequence === uploadSequence.current) setAssetUploading(false);
    }
  }

  function downloadAsset(asset: Asset) {
    const replacement = assetReplacements[asset.id]?.preview === asset.src ? assetReplacements[asset.id] : undefined;
    const link = document.createElement("a");
    link.href = replacement ? URL.createObjectURL(replacement.file) : assetSource(asset);
    link.download = replacement?.file.name ?? `${asset.id}.webp`;
    link.click();
    if (replacement) window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const selectedRefs = referenceImages.map(({id},i)=>attached.includes(id) || !!(i===0 ? styleFile : ipFile));
  const nextReference = referenceImages.find((_,i)=>!selectedRefs[i]);
  const hasReferences = hasCase && referenceImages.length === 2;
  const usesCaseReferences = historicalReplay && hasReferences && !nextReference && !styleFile && !ipFile;
  const attachmentsReady = (hasReferences && !nextReference) || !!(styleFile && ipFile);
  let guideTarget: string | undefined;
  if (!busy && !openedImage && !promptOpen && index < 5) {
    if (index >= 2) guideTarget = index === 2 && !adopted ? "candidate" : "next-action";
    else if (index === 0) guideTarget = undefined;
    else if (setup === "references" && hasReferences) guideTarget = nextReference?.id ?? "send-references";
    else if (setup === "replaceReward" && rewardFile) guideTarget = "send-reward";
    else if (setup === "reward") guideTarget = "keep-reward";
  }
  const nextActionLabel = index === 2 && adopted ? `确认${selectedTitle}并拆图`
    : index === 3 ? "继续生成延展图"
    : index === 4 ? "暂存并进入多语言翻译"
    : undefined;

  function continueWorkflow() {
    if (busy) return;
    if (index === 2 && adopted) {
      void loadStep(3, `确定${selectedTitle}，并拆图`, "拆图已就绪，可以继续查看各场景的延展素材。", splitAssets);
    } else if (index === 3) {
      void loadStep(4, "继续生成延展图", "延展结果已更新。请先查看图片、颜色和动效的完成情况，再继续做多语言适配。", extendedAssets);
    } else if (index === 4 && review?.data) {
      setEdits(currentEdits);
      openMoment(5);
    }
  }

  const stepHint = index === 1
    ? setup === "ready" && !hasCase ? "当前国家仅支持查看配置" : setup === "references" && !hasReferences ? "请上传风格和 IP 参考图各一张" : setupHints[setup]
    : index === 2 ? adopted ? "主视觉已选用" : "仅存档方案有完整拆图，可放大查看其他方案"
    : index === 3 ? assetsOpen ? "可在右侧替换单张素材" : "展开素材栏可替换单张素材"
    : motionBusy ? "动效处理中" : "修改仅本轮保留";
  const setupReplyPosition = index === 1 && !busy
    ? messages.findLastIndex(({ author }) => author === "assistant")
    : -1;
  const activeResultPosition = messages.findLastIndex((message) => message.author === "assistant" && message.result === index);

  function renderNextAction() {
    if (busy || !nextActionLabel || (index === 4 && !review?.data)) return null;
    return (
      <button type="button" className={styles.primary} disabled={assetUploading || motionBusy} onClick={continueWorkflow}>
        {nextActionLabel}{guideTarget === "next-action" && <TurntableGuideHand />}
      </button>
    );
  }

  function renderSetupActions() {
    return (
      <div className={styles.inlineReplies} role="group" aria-label="回复当前问题">
        {setup === "direction" && <div className={styles.directionChoices} role="group" aria-label="主题方向">
          {(historicalReplay && review?.data?.directions || themeDirections(theme)).map(({ name, detail }) => (
            <button type="button" key={name} className={styles.utility} onClick={() => {
              reply(name, rewardQuestion);
              setSetup("reward");
            }}><strong>{name}</strong><span>{detail}</span></button>
          ))}
        </div>}
        {setup === "reward" && <>
          {defaultRewardImage && <Artwork asset={{ id: "country-reward", title: `${countryLabel}默认激励物`, size: [72, 72], src: defaultRewardImage }} />}
          <button type="button" className={styles.primary} onClick={() => selectReward(`使用${countryLabel}默认激励物`)}>
            使用默认激励物{guideTarget === "keep-reward" && <TurntableGuideHand />}
          </button>
          <button type="button" className={styles.utility} onClick={() => {
            reply("更换激励物", "请选择要使用的激励物图片。");
            setSetup("replaceReward");
          }}>更换激励物</button>
        </>}
        {setup === "replaceReward" && <>
          <label className={styles.rewardInput}>激励物图片<input type="file" accept="image/png,image/jpeg,image/webp"
            onChange={(event) => setRewardFile(event.target.files?.[0])} /></label>
          <button type="button" className={styles.primary} disabled={!rewardFile}
            onClick={() => rewardFile && selectReward(`选用激励物 ${rewardFile.name}`)}>确认激励物{guideTarget === "send-reward" && <TurntableGuideHand />}</button>
          <button type="button" className={styles.utility} onClick={() => { setRewardFile(undefined);setMessages(current=>current.slice(0,-2)); selectReward(`使用${countryLabel}默认激励物`); }}>使用默认激励物</button>
        </>}
        {setup === "mode" && <>
          <button type="button" className={styles.utility} onClick={() => {
            reply("有参考图", hasReferences ? "可以选用已保存的风格和 IP 参考图，也可以上传。" : "请上传用于主视觉的风格参考图和 IP 参考图。");
            setSetup("references");
          }}>有参考图</button>
          <button type="button" className={styles.utility} onClick={() => finishSetup(false)}>无参考图</button>
        </>}
        {setup === "references" && <>
          {hasReferences && <div className={styles.referenceChoices}>
            {referenceImages.map((asset,i) => (
              <button key={asset.id} type="button" className={styles.utility}
                aria-pressed={attached.includes(asset.id)} aria-label={asset.title} onClick={() => {
                  if(i===0 && styleFile){setStyleFile(undefined);}
                  if(i===1 && ipFile){setIpFile(undefined);}
                  setAttached(current=>current.includes(asset.id)?current.filter(id=>id!==asset.id):[...current,asset.id]);
                }}>
                <Artwork asset={asset} /><span>{asset.title}{attached.includes(asset.id) ? " ✓" : ""}</span>
                {guideTarget === asset.id && <TurntableGuideHand />}
              </button>
            ))}
          </div>}
          <label className={styles.refUpload}>上传风格参考图<input type="file" accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file=event.target.files?.[0];
              event.target.value="";
              if(file){setStyleFile(file);setAttached(prev=>prev.filter(id=>id!==referenceImages[0]?.id));}
            }} />{styleFile && <span>已选 · {styleFile.name}</span>}</label>
          <label className={styles.refUpload}>上传 IP 参考图<input type="file" accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file=event.target.files?.[0];
              event.target.value="";
              if(file){setIpFile(file);setAttached(prev=>prev.filter(id=>id!==referenceImages[1]?.id));}
            }} />{ipFile && <span>已选 · {ipFile.name}</span>}</label>
          <button type="button" className={styles.primary} disabled={!attachmentsReady}
            onClick={() => finishSetup(true)}>确认参考图{guideTarget === "send-references" && <TurntableGuideHand />}</button>
          {hasReferences && (styleFile || ipFile) && <button type="button" className={styles.utility}
            onClick={() => { setStyleFile(undefined); setIpFile(undefined); setAttached(referenceImages.map(a=>a.id)); }}>使用两张案例图</button>}
        </>}
        {setup === "ready" && <>
          <p className={styles.setupNote}>国家与玩法的基础素材</p>
          <div className={styles.countryReferences}>
            {[
              ["玩法主页", presetImage("home")],
              ["默认 IP", ipFile || attached.includes(referenceImages[1]?.id) ? undefined : presetImage("ip")],
              ["默认激励物", rewardFile ? undefined : defaultRewardImage],
            ].map(([label, url]) => {
              return url ? <figure key={label}>
                <Artwork asset={{ id: label ?? "", title: `${countryLabel}${label}`, size: [96, 96], src: url }} />
                <figcaption>{label}</figcaption>
              </figure> : null;
            })}
          </div>
          {rewardFile && <span>选用激励物：{rewardFile.name}</span>}
          {visualConfigKey==="有参考图主视觉提示词" && <span>主视觉参考图 · {styleFile?.name ?? referenceImages[0]?.title}、{ipFile?.name ?? referenceImages[1]?.title}</span>}
          {workflow
            ? <Link target="_blank" className={styles.utility} href={`${promptConfigPath}?gameplay=${gameplay}&group=visual&key=${encodeURIComponent(visualConfigKey)}&country=${country}`}>查看{countryLabel}主视觉配置</Link>
            : <span>{schema?.error ? "本地配置暂时无法读取。" : "正在读取国家配置…"}</span>}
          {hasCase ? <>
            <p className={styles.setupNote}>当前为本地体验。后续展示「{project}」已有素材，不会使用你的输入或上传图片重新生图。</p>
            <button className={styles.primary} onClick={()=>generateConcepts("继续体验存档案例")}>继续体验存档案例 →</button>
          </> : <p className={styles.setupNote}>{countryLabel}目前仅支持配置查看。选择日本或巴西可体验完整流程。</p>}
        </>}
      </div>
    );
  }

  function renderResult() {
    if (index < 2 || index >= 5) return null;
    return (
      <div ref={resultAnchor} className={styles.canvasContent} id={index === 4 ? "turntable-generated-colors" : undefined}>
        <div className={styles.resultTitleRow}>
          <StageHeading title={index === 2 ? "选择主视觉" : index === 3 ? "拆图结果" : "延展结果"} />
          {(index === 2 || index === 3 || index === 4) && (
            <RetryButton label={replayLabels[index]} disabled={busy} onClick={() => replayResult(index)} />
          )}
        </div>
        {index === 4 && <div className={styles.extensionProgress}>
          {activeResultPosition === -1 && !pending && <p className={styles.generationMeta}>{scan?"扫码延展":"转盘延展"} · 预计用时约 {estimate(4,scan)}</p>}
          <small>图片、颜色和动效会带入后续步骤，刷新后恢复原案例。</small>
          <ReviewProgress view={extensionView ?? (fromColors ? "colors" : "canvas")} motions={motions}
            onChange={(next) => { setFocusedColor(undefined); setExtensionView(next); scrollToResult(); }}
            data={reviewData ? { ...reviewData, colors: reviewColors ?? [] } : undefined} checking={pending?.step === 4} error={review?.error}
            replacements={(_, image) => !!assetReplacements[image.id]} />
        </div>}
        {index === 2 ? (
          <div className={styles.candidates} aria-label="主视觉候选">
            {Array.from({length:Math.ceil(concepts.length/3)},(_,batchIndex)=><div key={batchIndex} className={styles.conceptBatch}>
              {concepts.length>3 && <small>第 {batchIndex+1} 批 · {concepts.slice(batchIndex*3,batchIndex*3+3).length} 张</small>}
              {concepts.slice(batchIndex*3,batchIndex*3+3).map((asset) => (
              <div className={styles.candidate} key={asset.id}>
                <button type="button" className={styles.candidatePhone} aria-label={`放大查看${asset.title}`}
                  onClick={() => setOpenedImage(asset)}><PhonePreview asset={asset} /></button>
                <span className={styles.candidateLabel}>{asset.title}</span>
                {asset.id === recordedConcept?.id ? (adopted
                  ? <span className={styles.candidateStatus}>已选用</span>
                  : <button ref={recommendedCandidate} type="button" className={styles.utility} disabled={busy} onClick={selectCandidate}>
                    选用{selectedTitle}{guideTarget === "candidate" && <TurntableGuideHand placement="edge" />}
                  </button>) : <span className={styles.candidateStatus}>历史备选 · 可查看</span>}
              </div>
            ))}</div>)}
          </div>
        ) : selectedAsset && (index === 3 ? (
          <SplitResults assets={splitMaterials} selected={selectedAsset} onSelect={setOpenedImage}
            focused={splitFocused} onShowAll={() => setSplitFocused(false)} />
        ) : (
          (extensionView === "motion" ? <MotionList model={motions} selected={focusedMotion} /> : <ExtensionResults scenes={extensionScenes} view={extensionView ?? (fromColors ? "colors" : "canvas")}
            selected={selectedAsset} activeSceneId={extensionSceneId} colorState={{ country, gameplay, fields, changes: paletteChanges, update: changeExtensionColor, colors: reviewColors, error: review?.error, focusedKey: focusedColor }}
            onFocus={focusExtension} onLocateColor={locateColor} onView={(view) => { setFocusedColor(undefined); setExtensionView(view); scrollToResult(); }} onOpenImage={setOpenedImage} />)
        ))}
      </div>
    );
  }

  const delivery = <div className={lab.delivery}>
    {index===6 && <button className={lab.link} onClick={()=>go("edit")}>局部改分享图</button>}
    <TurntableDelivery copyModel={translation} highlightPublish={index===7 && overview} pendingMotions={motionItems.filter(scene=>!motionDraft[scene.id]?.approved).length} asset={overview ? undefined : deliveryAsset} edit={deliveryAsset && currentEdits[deliveryAsset.id]}
    data={reviewData} extraAssets={extraAssets} saved={currentEdits} translations={previewTranslations} logos={logos} /></div>;

  function inspect(id:string) {
    const item=previewScenes?.find(s=>s.id===id);
    if(!item)return;
    setJump(prev=>prev+1);
    setGenerationStep(4);
    openMoment(6);
    setSelectedId(item.preview.id);
    setReviewAsset(item.preview);
    setReviewEditor(prev=>({...prev,view:"split",mode:"image",sourceByScene:{...prev.sourceByScene,[id]:item.images[0]?.id??""}}));
    go("flow");
  }
  const share=previewScenes?.find(s=>s.id==="og")?.images[0];
  const shareAsset=share ? replaceAsset(share) : undefined;
  async function sendToReview(result:Patch) {
    if(!share || !reviewData)throw Error("素材尚未就绪，请重试");
    const blob=await (await fetch(result.url)).blob();
    const success=await uploadAsset(share,new File([blob],share.key+".png",{type:"image/png"}));
    if(!success)throw Error("写入副本失败，请重试");
    inspect("og");
  }
  return <>
    {hasImages(market) && <>
      <div hidden={screen!=="edit"} className={lab.page}>
        <LocalEditor key={revision} project={market} mode={method} setMode={changeMethod} current={patch}
          change={setPatch} sync={sendToReview} available={!!share} onTools={()=>go("tools")}/>
      </div>
      <div hidden={screen!=="tools"} className={lab.page}>
        {reviewData?<SkillDesk key={revision} project={market} data={reviewData} patch={patch} start={tool}
          palette={paletteChanges} changeColor={changeExtensionColor} inspect={inspect} saved={currentEdits}
          openEdit={()=>go("edit")} approved={motionDraft} share={shareAsset}/>:
          <div className={lab.loading}>{review?.error?<button onClick={()=>void refreshReview().catch(()=>{})}>读取失败，点击重试</button>:"正在读取案例…"}</div>}
      </div>
    </>}
    <div className={lab.workflow} hidden={screen!=="flow"}>
    <section className={`${styles.section} ${studio.theme}`} data-nav-open={navOpen} data-assets-open={assetsOpen} data-generation={generation} data-welcome={index < 2}
      aria-labelledby={"turntable-workbench-title-"+market}>
      {retryTarget && <RegenerateDialog target={retryTarget} close={()=>setRetryTarget(undefined)} />}
      <div className={styles.sidebar} id={"turntable-sidebar-"+market}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          if (toolsMenu.current?.open) {
            toolsMenu.current.open = false;
            toolsToggle.current?.focus();
            return;
          }
          if (!navOpen) return;
          closeNavigation();
          navToggle.current?.focus({ preventScroll: true });
        }}>
        <div className={styles.sideBrand}>
          <button ref={navToggle} type="button" className={styles.iconButton} aria-expanded={navOpen} aria-controls={"turntable-sidebar-"+market}
            aria-label={navOpen ? "收起导航" : "展开导航"}
            onClick={() => {
              if (navOpen) closeNavigation();
              else setNavOpen(true);
            }}>
            <span className={styles.sidebarIcon} aria-hidden="true" />
          </button>
          <strong className={`${styles.navText} ${styles.brandName}`} id={"turntable-workbench-title-"+market}>
            <span className={styles.brandMark} aria-hidden="true" />智能换肤平台
          </strong>
        </div>
        <button type="button" className={styles.startButton} aria-label="新对话" title="新对话" onClick={reset} disabled={busy}>
          <span aria-hidden="true">＋</span><span className={styles.navText}>新对话</span>
        </button>
        <nav className={styles.navigation} aria-label="工作台阶段">
          <ol className={styles.stages}>
            {stages.map(({ label, step }, stageIndex) => {
              const unavailable = step > reachableStep;
              const reason = !hasCase ? `${countryLabel}暂无历史回放。` : `请先完成${stages[stageIndex - 1]?.label ?? "当前步骤"}。`;
              return <li key={label} data-show-tip={stageTip?.index === stageIndex}>
                <button type="button" className={studio.control} aria-current={activeStage === stageIndex ? "step" : undefined}
                  aria-disabled={unavailable || busy || !!uploadingMotion || undefined} aria-label={label}
                  onClick={() => {
                    if (busy || unavailable || uploadingMotion) {
                      setStageTip({ index: stageIndex, text: busy || uploadingMotion ? "正在载入素材，请稍候。" : reason });
                      return;
                    }
                    if (activeStage !== stageIndex) openMoment(step === 0 ? availableStep : step);
                    else if (overview) setOverview(false);
                    else if (index>=2 && index<=4) scrollToResult();
                    else if (index===0) themeInput.current?.focus();
                    if (toolsMenu.current) toolsMenu.current.open = false;
                  }}>
                  <span className={styles.stageIcon} aria-hidden="true" /><span className={styles.navText}>{label}</span>
                </button>
                <span className={styles.stageTip} role={stageTip?.index === stageIndex ? "status" : undefined}>
                  {stageTip?.index === stageIndex ? stageTip.text : label}
                </span>
              </li>;
            })}
          </ol>
        </nav>
        <details className={styles.tools} data-dev={showPromptConfig && !embedded} ref={toolsMenu}>
          <summary ref={toolsToggle} aria-label="工作台选项" title="工作台选项">•••{navOpen && <span>工作台选项</span>}</summary>
          <div className={styles.menu}>
            {showPromptConfig && !embedded && hasCase && <>
              {index >= 4 && <button type="button" className={studio.control} disabled={busy || assetUploading || motionBusy || draftBusy}
                onClick={() => void handleLocalDraft(true)}>另存本机草稿</button>}
              <button type="button" className={studio.control} disabled={busy || assetUploading || motionBusy || draftBusy}
                onClick={() => void handleLocalDraft(false)}>载入本机草稿</button>
              {draftStatus && <p role="status" className={styles.draftStatus}>{draftStatus}</p>}
            </>}
            {showPromptConfig && country === "BR" && promptGroups.length > 0 && <button type="button" className={studio.control} onClick={() => {
              if (toolsMenu.current) toolsMenu.current.open = false;
              setPromptOpen(true);
            }}>本步 Prompt</button>}
            <button onClick={()=>{if(toolsMenu.current) toolsMenu.current.open=false;go("theme");}}>主题顾问</button>
            {!embedded && <Link href="/creative/reskin-agent-platform#turntable-workbench-title">返回作品集</Link>}
          </div>
        </details>
      </div>

      {showPromptConfig && <dialog ref={promptDialog} className={`${promptStyles.dialog} ${studio.theme}`}
        aria-labelledby="turntable-prompt-preview-title" onClose={() => {
          setPromptOpen(false);
          toolsToggle.current?.focus();
        }}>
        {promptOpen && <TurntablePromptPreview groups={promptGroups} onClose={() => promptDialog.current?.close()} />}
      </dialog>}

      <dialog ref={pictureDialog} className={styles.pictureDialog} aria-labelledby={"turntable-picture-title-"+market}
        onClose={() => setOpenedImage(undefined)} onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        {openedImage && <div className={styles.pictureInner}>
          <header><h2 id={"turntable-picture-title-"+market}>{openedImage.title}</h2>
            <button type="button" className={styles.iconButton} aria-label="关闭大图" onClick={() => pictureDialog.current?.close()}>×</button>
          </header>
          <Artwork asset={openedImage} />
        </div>}
      </dialog>

      <div ref={workspace} className={styles.workspace} data-generation={generation}
        onPointerMove={generation ? movePointerDots : undefined}
        onPointerLeave={(event) => event.currentTarget.removeAttribute("data-pointer-active")}>
        {generation && <div className={styles.pointerDots} aria-hidden="true" />}
        {generation ? (
          <section className={styles.conversation} aria-label="素材生成工作区">
            <div ref={canvas} className={styles.canvas}>
              {index === 0 && messages.length === 0 ? (
                <div className={styles.welcome}>
                  <button type="button" className={styles.emblem} aria-label="点亮首页图标"
                    onClick={() => setEmblemGlint((count) => count + 1)}>
                    <span className={styles.emblemArt} aria-hidden="true">
                      {emblemGlint > 0 && <span key={emblemGlint} className={styles.emblemGlint} />}
                    </span>
                  </button>
                  <h1>从一个主题开始</h1>
                  <button className={lab.link} onClick={()=>go("theme")}>查看{countryLabel}本地主题建议 →</button>
                  <div className={styles.casePicker}>
                    <div className={styles.caseSettings}>
                      <label className={styles.market}>
                        <span>国家</span>
                        <select value={country} onChange={(event) => setCountry(event.target.value as Country)}>
                          {Object.entries(countries).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                        </select>
                      </label>
                      <div className={styles.playSelector} role="group" aria-label="玩法">
                        <span>玩法</span>
                        {japan ? <div className={styles.countryChoices}>
                          {Object.entries(gameplays).map(([key, name]) => (
                            <button key={key} type="button" className={styles.utility} aria-pressed={gameplay === key}
                              onClick={() => setGameplay(key as Gameplay)}>{name}</button>
                          ))}
                        </div> : <div className={styles.fixedGameplay}>{gameplays[gameplay]}</div>}
                      </div>
                    </div>
                    {!hasCase && <p className={styles.setupNote}>{countryLabel}可体验主题配置，完整案例请选日本或巴西。
                      <Link className={styles.utility} target="_blank" href={promptConfigPath+"?country="+country+"&gameplay="+gameplay}>打开{countryLabel}配置 ↗</Link>
                    </p>}
                    {brief && <p className={lab.brief}>{brief}</p>}
                    <form className={styles.startTheme} onSubmit={(e)=>{e.preventDefault();startTheme();}}>
                      <label htmlFor={"turntable-theme-"+market}>活动主题</label>
                      <input ref={themeInput} id={"turntable-theme-"+market} autoComplete="off" value={theme} placeholder="输入活动主题"
                        onChange={e=>{setTheme(e.target.value);setError("");}} />
                      {hasCase && <button type="button" className={styles.exampleButton} onClick={()=>{setTheme(exampleTheme);themeInput.current?.focus();}}>
                        填入示例 · {exampleTheme}</button>}
                      {japan && review?.error ? <button type="button" className={styles.utility} onClick={()=>void refreshReview().catch(()=>{})}>重新读取</button>
                        : <button type="submit" className={styles.primary} disabled={!theme.trim() || (japan && !review?.data)}>
                          {japan && !review?.data ? "读取中…" : hasCase ? "生成主题方向 →" : "体验主题配置 →"}</button>}
                    </form>
                  </div>
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </div>
              ) : (
                <div className={styles.conversationFeed} role="log" aria-label="对话记录" aria-live="polite">
                  {messages.length > 0 && <p className={styles.botBubble}><span className={styles.brandMark} aria-hidden="true" />{countryLabel} · 这次想做什么主题？</p>}
                  {messages.map((message, position) => {
                    const last = position === messages.length - 1 && !pendingWork;
                    const result = message.author === "assistant" ? message.result : undefined;
                    return (
                      <div ref={last ? latestMessage : undefined} key={position}
                        className={message.author === "user" ? styles.userBubble : styles.assistantTurn}>
                        {message.author === "assistant" && message.estimate && (
                          <p className={styles.generationMeta}>{message.estimate}</p>
                        )}
                        <div className={styles.replyTextRow}>
                          <p>{message.text}</p>
                          {result !== undefined && position !== activeResultPosition && (
                            <RetryButton label={replayLabels[result]} disabled={busy} onClick={() => replayResult(result)} />
                          )}
                        </div>
                        {position === setupReplyPosition && renderSetupActions()}
                        {message.author === "user" && message.references && <div className={styles.sentReferences}>
                          {referenceImages.map((asset) => (
                            <button type="button" key={asset.id} aria-label={`放大查看${asset.title}`} onClick={() => setOpenedImage(asset)}><Artwork asset={asset} /></button>
                          ))}
                        </div>}
                        {result !== undefined && (position === activeResultPosition ? renderResult() : (
                          <div className={styles.historyImages}>
                            {generationAssets[result].slice(0, 3).map((asset) => (
                              <button type="button" key={asset.id} aria-label={`放大查看历史${asset.title}`} onClick={() => setOpenedImage(asset)}><Artwork asset={asset} /></button>
                            ))}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                  {activeResultPosition === -1 && renderResult()}
                  {pending && pendingWork && <div ref={latestMessage} className={`${styles.assistantTurn} ${styles.thinking}`} role="status">
                    <span className={styles.thinkingDots} aria-hidden="true"><i /><i /><i /></span>{pendingWork.title}<span className={styles.generationMeta}>{pending.estimate}</span>
                  </div>}
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </div>
              )}
            </div>

            {index > 0 && <footer className={styles.workflowFooter}>
              {index===1 && !busy && <button type="button" className={styles.utility} onClick={backSetup}>← {setup==="direction" ? "修改主题" : "上一步"}</button>}
              {index===4 && <button type="button" className={styles.utility} onClick={()=>go("tools")}>智能检查</button>}
              {index===4 && motionItems.length>0 && <button type="button" className={styles.utility} disabled={busy} onClick={()=>{
                setExtensionView(extensionView==="motion" ? "canvas" : "motion");
                setFocusedColor(undefined);
                scrollToResult();
              }}>{extensionView==="motion" ? "查看图片" : "查看动效 · "+motionItems.length}</button>}
              <span role="status">{pendingWork?.title ?? stepHint}</span>
              {renderNextAction()}
            </footer>}
          </section>
        ) : index === 5 ? (
          <TurntableStageFrame title="多语言翻译" detail={project} actions={delivery}>
            <TranslationStage model={translation} onNext={() => openMoment(6)} />
          </TurntableStageFrame>
        ) : index === 6 ? (
          <TurntableStageFrame title="设计审核及改图" detail={project} actions={delivery}>
            {reviewData ? <TurntableReviewStage copyModel={translation} key={jump} motions={motions} data={reviewData} editorState={reviewEditor} onEditorState={setReviewEditor} initialAssetId={selectedId || reviewAsset?.id || ""} onSelection={setReviewAsset} saved={edits} drafts={reviewDrafts} logos={logos}
              onLogoFile={(key, image) => setLogos((current) => ({ ...current, [key]: image }))}
              getCopy={(language, scene) => getPreviewTranslations(translation, language)[scene] ?? []}
              onDraft={(id, edit) => setReviewDrafts((current) => ({
                ...current, [id]: typeof edit === "function" ? edit(current[id]) : edit,
              }))}
              onSave={(id, edit) => setEdits((current) => ({ ...current, [id]: edit }))}
              onNext={(assetId) => { setEdits(currentEdits); openMoment(7); setSelectedId(assetId); }} />
              : <p className={reviewStyles.note} role="status">{review?.error ? <button type="button" className={styles.utility} onClick={()=>void refreshReview().catch(()=>{})}>审核素材读取失败，点击重试</button> : "正在载入审核场景…"}</p>}
          </TurntableStageFrame>
        ) : !selectedAsset ? (
          <div className={styles.welcome} role="status">
            {review?.error ? <button className={styles.utility} type="button" onClick={() => void refreshReview().catch(() => {})}>预览加载失败，点击重试</button> : "正在加载整页预览…"}
          </div>
        ) : (
          <TurntableStageFrame title={overview ? "全局预览" : "整页预览"} detail={project} actions={delivery}>
            {overview && reviewData ? <TurntableOverview data={reviewData} edits={currentEdits} logos={logos}
              back={()=>setOverview(false)}/> : <>
            <div className={studio.stageGrid}>
              <nav className={styles.previewPages} data-stage-pane="list" aria-label="预览页面">
                <h3>页面列表</h3>
                {motionScenes.length > 0 && <button type="button" className={studio.control} aria-pressed={playSequence}
                  onClick={() => {
                    if (playSequence) { setPlaySequence(false); return; }
                    setSelectedId(motionScenes[0].preview.id);
                    setSequenceFinished(false);
                    setPlaySequence(true);
                  }}>{playSequence ? "结束连续播放" : `连续播放动效 · ${motionScenes.length}`}</button>}
                {(japan && review?.data ? review.data.groups.map((group) => ({
                  title: group.title, pages: group.scenes.map((item) => item.preview),
                })) : [{ title: "", pages: previewAssets }]).map(({ title: groupName, pages }) => (
                  <div key={groupName}>
                    {groupName && <h4>{groupName}</h4>}
                    {pages.map(({ id, title }) => (
                  <button key={id} type="button" className={studio.control} aria-current={id === selectedAsset.id}
                    onClick={() => { setPlaySequence(false); setSequenceFinished(false); setSelectedId(id); }}>{title}
                    {motionScenes.some(({ preview }) => preview.id === id) && <small className={styles.motionLabel}>动效</small>}
                  </button>
                    ))}
                  </div>
                ))}
              </nav>
              <div className={styles.finalResult} data-stage-pane="main">
                <ResultPanel key={selectedAsset.id} selected={selectedAsset} scene={previewScene} edit={activeEdit} logos={logos}
                  playSequence={playSequence} stopSequence={() => setPlaySequence(false)} onMotionEnd={() => {
                    const position = motionScenes.findIndex(({ preview }) => preview.id === selectedAsset.id);
                    const next = motionScenes[position + 1];
                    if (next) setSelectedId(next.preview.id);
                    else { setPlaySequence(false); setSequenceFinished(true); }
                  }} />
              </div>
              <aside key={selectedAsset.id} className={styles.previewInspector} data-stage-pane="inspector" aria-label="预览信息">
                <h3>页面信息</h3>
                <dl><dt>页面</dt><dd>{selectedAsset.title}</dd><dt>画面尺寸</dt><dd>{selectedAsset.size.join(" × ")} px</dd>
                  <dt>改图状态</dt><dd>{reviewDrafts[selectedAsset.id] && reviewDrafts[selectedAsset.id] !== edits[selectedAsset.id]
                    ? "正在预览未保存的改图" : edits[selectedAsset.id] ? "已应用本地改图" : "使用素材包原图"}</dd>
                  <dt>动效</dt><dd>{previewScene?.motion ? previewScene.motion.unavailable ? "待生成，可返回设计审核补齐" : previewScene.motion.title + (motionDraft[previewScene.id]?.approved ? " · 已通过" : " · 待审核") : "此场景暂无动效"}</dd></dl>
                {previewScene && <PreviewChanges scene={previewScene} edit={activeEdit} changes={paletteChanges} />}
                {(!!extraAssets.length || !!extraColors?.length) && <div className={styles.changeList}>
                  <h4>其他暂存素材</h4>
                  {extraAssets.map((item) => <div key={item.id}><Artwork asset={item} />{item.title}</div>)}
                  {extraColors?.map((color) => <div key={color.key}>{color.label} · {color.value}</div>)}
                </div>}
                {!!previewTranslations[selectedAsset.id]?.length && <>
                  <h4>文案 · {previewLanguage}</h4>
                  <ul className={styles.previewCopy} lang={previewLanguage}>
                    {previewTranslations[selectedAsset.id].map((value) => <li key={value}>{value}</li>)}
                  </ul>
                </>}
              </aside>
            </div>
            <footer className={studio.stageFooter}>
              <button type="button" className={styles.utility} onClick={() => { openMoment(6); setSelectedId(selectedAsset.id); }}>返回设计审核</button>
              {sequenceFinished && <span role="status">已播放全部 {motionScenes.length} 段动效</span>}
              <button className={styles.primary} disabled={!reviewData} onClick={()=>{
                setPlaySequence(false);setSequenceFinished(false);setOverview(true);
              }}>全局预览 · {previewScenes?.length} 个场景</button>
            </footer></>}
          </TurntableStageFrame>
        )}
      </div>

      {generation && <>
      <div className={styles.assetRail} hidden={assetsOpen}>
        <button ref={assetsButton} type="button" className={styles.iconButton} aria-label="展开素材栏" title="展开素材栏"
          aria-controls={"turntable-assets-"+market} aria-expanded={false}
          onClick={() => setAssetsOverride(true)}>
          <span className={styles.folderIcon} aria-hidden="true" />
        </button>
      </div>
      <aside className={styles.assetsPane} id={"turntable-assets-"+market} aria-label="生成素材" hidden={!assetsOpen}>
        <header className={styles.assetsHeading}>
          <h2>生成素材</h2>
          {retryAssetStep && <button type="button" className={`${styles.utility} ${styles.assetRetry}`}
            title="重新载入整批历史素材，保留本轮修改"
            disabled={busy || assetUploading} onClick={() => replayResult(retryAssetStep)}>
            <TurntableAssetIcon name="replay" />
            {pending?.step === retryAssetStep ? "处理中…" : "重载整批"}
          </button>}
          <button type="button" className={styles.iconButton} aria-label="收起素材栏" onClick={() => {
            setAssetsOverride(false);
            requestAnimationFrame(() => assetsButton.current?.focus());
          }}>×</button>
        </header>
        {assetNotice && <p className={styles.assetNotice} role="status">{assetNotice}</p>}
        <div className={styles.assetGroups}>
          {assetGroups.length === 0 && <p className={styles.emptyAssets}>拆图完成后，素材会出现在这里。</p>}
          {assetGroups.map(({ step, label, assets }) => (
            <details key={step} className={styles.assetGroup} open={index === step && (step === 3 || ["focus","canvas"].includes(extensionView ?? (fromColors ? "colors":"canvas")))}>
              <summary><span className={styles.folderIcon} aria-hidden="true" />{label}<small>{assets.length}</small></summary>
              <ul>
                {assets.map((asset) => (
                  <li key={asset.id} className={styles.assetRow} data-selected={index === step && selectedAsset?.id === asset.id}>
                    <button type="button" className={styles.assetTitle} aria-label={asset.title} title={asset.title}
                      disabled={busy} onClick={() => showAsset(step, asset)}>
                      <Artwork asset={asset} /><span>{asset.title}</span>
                    </button>
                    <div className={styles.assetActions}>
                      <button type="button" title="查看" aria-label={`查看 ${asset.title}`} disabled={busy}
                        onClick={() => showAsset(step, asset)}><TurntableAssetIcon name="view" /></button>
                      <RetryButton label={"重新生成 " + asset.title} disabled={busy || assetUploading} onClick={()=>setRetryTarget({
                        kind:"image",asset,apply:async file=>{
                          const applied = await uploadAsset(asset,file);
                          if(applied) showAsset(step,asset);
                          return applied;
                        },
                      })} />
                      <label title="上传替换">
                        <TurntableAssetIcon name="upload" />
                        <input type="file" className={styles.srOnly} aria-label={`上传替换 ${asset.title}`}
                          accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={busy || assetUploading}
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            if (file) void uploadAsset(asset, file);
                          }} />
                      </label>
                      <button type="button" title="下载" aria-label={`下载 ${asset.title}`}
                        onClick={() => downloadAsset(asset)}><TurntableAssetIcon name="download" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          {availableStep >= 4 && <details className={styles.assetGroup}
            open={index === 4 && (extensionView === "colors" || extensionView === "color-location" || (!extensionView && fromColors))}>
            <summary><span className={styles.folderIcon} aria-hidden="true" />生成颜色<small>{reviewColors ? `${generatedColorCount}/${reviewColors.length}` : "—"}</small></summary>
            {reviewColors?.length ? <ul>
              {reviewColors.map(({ key, label, value }) => (
                <li key={key} className={styles.assetRow} data-selected={index === 4 && extensionView === "color-location" && focusedColor === key}>
                  <button type="button" className={styles.assetTitle} disabled={busy}
                    onClick={() => locateColor(key)}>
                    <span className={styles.assetSwatch} data-missing={!value} style={{ backgroundColor: paint(value) || undefined }} aria-hidden="true" />
                    <span className={styles.assetColorText}><strong>{label}</strong><code>{key}</code><small>{value ?? "待审核"}</small></span>
                  </button>
                  <div className={styles.assetActions}>
                    <button type="button" title={`定位 ${label}`} aria-label={`定位 ${key}`} disabled={busy}
                      onClick={() => locateColor(key)}><TurntableAssetIcon name="view" /></button>
                    <RetryButton label={"重新生成 " + key} disabled={busy || !!fields.get(key)?.readonly || fields.get(key)?.options?.length===1}
                      onClick={()=>retryColor(key)} />
                  </div>
                </li>
              ))}
            </ul> : <p className={styles.emptyAssets}>{review?.error ? "色值读取失败。" : reviewColors ? "暂无生成色值。" : "正在载入色值…"}</p>}
          </details>}
          {availableStep >= 4 && motionItems.length>0 && <details className={styles.assetGroup} open={index===4 && extensionView==="motion"}>
            <summary><span className={styles.folderIcon} aria-hidden="true" />动效素材<small>{motionScenes.length}/{motionItems.length}</small></summary>
            <ul>{motionItems.map(scene=>{
              const title=scene.motion!.title;
              const missing=scene.motion!.unavailable;
              return <li key={scene.id} className={styles.assetRow} data-selected={extensionView==="motion" && focusedMotion===scene.id}>
                <button className={styles.assetTitle} disabled={busy} onClick={()=>locateMotion(scene.id)}>
                  <Artwork asset={scene.preview}/><span className={styles.motionTitle}>{title}
                    <small>{uploadingMotion===scene.id?"读取中…":recording.includes(scene.id)?"生成中…":failed.includes(scene.id)?"生成失败":missing?"待生成":motionDraft[scene.id]?.approved?"已通过":"待审核"}</small>
                  </span>
                </button>
                <div className={styles.assetActions}>
                  <button title="查看动效" aria-label={"查看动效 "+title} disabled={busy} onClick={()=>locateMotion(scene.id)}><TurntableAssetIcon name="view"/></button>
                  <RetryButton label={(missing?"生成动效 ":"重新生成 ")+title} disabled={busy || motionBusy}
                    onClick={()=>{if(missing){locateMotion(scene.id);motions.generate([scene]);}else motions.regenerate(scene);}}/>
                  <MotionFiles compact scene={scene} model={motions}/>
                </div>
              </li>;
            })}</ul>
          </details>}
        </div>
      </aside>
      </>}
    </section>
    </div>
  </>;
}

function RetryButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return <button type="button" className={`${styles.iconButton} ${styles.retryButton}`} aria-label={label} title={label}
    disabled={disabled} onClick={onClick}><TurntableAssetIcon name="replay" /></button>;
}

function ResultPanel({ selected, scene, edit, logos, playSequence, stopSequence, onMotionEnd }: {
  selected: Asset;
  scene?: ReviewScene;
  edit?: SceneEdit;
  logos: LogoFiles;
  playSequence: boolean;
  stopSequence: () => void;
  onMotionEnd: () => void;
}) {
  const [zoom, setZoom] = useState(100);
  const [view, setView] = useState<"scene" | "motion">("scene");
  const [motionError, setMotionError] = useState(false);
  const motion = scene?.motion && !scene.motion.unavailable ? scene.motion : undefined;
  const showMotion = !!motion && (view === "motion" || playSequence);

  return (
    <section className={styles.resultPanel} aria-label={selected.title}>
      <div className={styles.resultPreviewHead}>
        <div><strong>{selected.title}</strong><small>{selected.size.join(" × ")} px</small></div>
        {motion && <div className={styles.zoomControls} role="group" aria-label="预览模式">
          <button type="button" className={styles.utility} aria-pressed={!showMotion}
            onClick={() => { stopSequence(); setView("scene"); }}>场景画面</button>
          {motion && <button type="button" className={styles.utility} aria-pressed={showMotion}
            onClick={() => { setMotionError(false); setView("motion"); }}>播放动效</button>}
        </div>}
        {!showMotion && <div className={styles.zoomControls} role="group" aria-label="预览缩放">
          <button type="button" className={studio.control} aria-label="缩小预览" disabled={zoom <= 75} onClick={() => setZoom(zoom - 25)}>−</button>
          <button type="button" className={studio.control} aria-label="恢复预览比例" disabled={zoom===100} onClick={() => setZoom(100)}>{zoom}%</button>
          <button type="button" className={studio.control} aria-label="放大预览" disabled={zoom >= 175} onClick={() => setZoom(zoom + 25)}>＋</button>
        </div>}
      </div>
      <div className={styles.previewSurface} role="region" aria-label={showMotion ? "动效预览" : "图片预览"}>
        {showMotion && motion ? <figure className={styles.finalMotion}>
          <video src={motionUrl(motion.file)} aria-label={motion.title}
            controls autoPlay muted playsInline preload="metadata" onEnded={playSequence ? onMotionEnd : undefined}
            onError={() => { setMotionError(true); stopSequence(); setView("motion"); }} />
          <figcaption>{motion.title}{motion.note && <p>{motion.note}</p>}</figcaption>
          {motionError && <p role="alert">动效载入失败。可切回场景画面后重试。</p>}
        </figure> : <div className={styles.previewImage} style={{ "--preview-scale": zoom / 100 } as CSSProperties}>
          <TurntableReviewPreview asset={selected} scene={scene} edit={edit} logos={logos} />
        </div>}
      </div>
    </section>
  );
}

function PreviewChanges({ scene, edit, changes }: { scene: ReviewScene; edit?: SceneEdit; changes: PaletteChanges }) {
  const images = scene.images.filter((image) => edit?.sources?.[image.id]?.replacement);
  const colors = scene.palette?.filter((field) => changes[field.key]) ?? [];
  if (!images.length && !colors.length) return null;
  return <div className={styles.changeList}>
    <h4>本轮修改</h4>
    <small>下列修改已暂存，整页截图保留原样。</small>
    {images.map((image) => <div key={image.id}>
      <Artwork asset={image} edit={edit?.sources?.[image.id]} />{image.title}
    </div>)}
    {colors.map(({ key, label }) => {
      const { value, opacity } = changes[key];
      return <div key={key}><span style={{ background: paint(value), opacity: (opacity ?? 100) / 100 }} />
        <div>{label}<code>{value}{opacity !== undefined ? " · " + opacity + "%" : ""}</code></div>
      </div>;
    })}
  </div>;
}
