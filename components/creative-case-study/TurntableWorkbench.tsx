"use client";

import { TurntableFieldKey } from "./TurntableFieldKey";
import { replayLocationPulse } from "./TurntableReviewPreview";

import { TurntableModeSwitch } from "./TurntableModeSwitch";
import { exampleFor, supportsScan, workbenchCase } from "./TurntableCases";

import { RegenerateDialog, estimate, type RetryTarget } from "./TurntableRegenerate";
import { MotionFiles, readMotion } from "./TurntableMotionFiles";
import { MotionList, applyMotionImageReview, useMotionImagePreparation, withMotions, motionPreviewUrl, recordMotion, type MotionControl, type MotionDraft } from "./TurntableMotion";
import { localCaseDraft } from "./TurntableLocalDraft";
import { paint } from "./TurntablePackageColors";
import Link from "next/link";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Artwork, defaultEdit, assetSource, assetUrl, concepts as brConcepts, preload, recordedConcept as brRecorded, splitAssets as brSplit } from "./TurntableWorkbenchAssets";
import type { Asset } from "./TurntableWorkbenchAssets";
import { stateGroup } from "./TurntableSceneLayout";
import { bindScenes } from "./TurntableLiveFields";
import { getPreviewTranslations, useTurntableTranslation } from "./TurntableStagePanels";
import { normalizedFile } from "./TurntableSceneEdit";
import type { LogoFiles, SceneEdit } from "./TurntableSceneEdit";
import { TurntableOverview } from "./TurntableOverview";
import { TurntableDelivery } from "./TurntableDelivery";
import { StageHeading, TurntableStageFrame } from "./TurntableStageFrame";
import { updatePalette, updateSceneDraft, type PackageColor, type PaletteChanges, type ReviewScene } from "./TurntableReviewData";
import { defaultReviewEditor, ReviewProgress, TurntableReviewStage, useTurntableReview } from "./TurntableReviewStage";
import { extendedAssets as brExtended, ExtensionResults, getExtensionScenes, SplitResults } from "./TurntableGenerationPreview";
import type { ExtensionScene, ExtensionView } from "./TurntableGenerationPreview";
import { ScanSharePreview, PhonePreview } from "./TurntablePhonePreview";
import { TurntableAssetIcon, TurntableGuideHand } from "./TurntableAssetIcon";
import { gameplays, groupsForMoment, promptConfigPath, type Gameplay } from "./TurntablePromptData";
import { countries } from "./TurntableSchema";
import type { Country } from "./TurntableSchema";
import { applyCountryOverrides, useCountryOverrides } from "./TurntableCountrySettings";
import { useTurntableSchema } from "./useTurntableSchema";
import { themeDirections } from "./TurntableThemeDirections";
import type { EntryGuide } from "./TurntableAssetIcon";
import { TurntableDirectionChoices } from "./TurntableDirectionChoices";
import { MimiIcon } from "./MimiIcon";
import { colorChannels, safeImage } from "./TurntableTrials";
import { TurntablePromptPreview } from "./TurntablePromptPreview";
import promptStyles from "./TurntablePromptEditor.module.css";
import reviewStyles from "./TurntableReviewStage.module.css";
import styles from "./TurntableWorkbench.module.css";
import studio from "./TurntableStudio.module.css";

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
  2: "存档主视觉已重新载入。",
  3: "拆图已重新载入。",
  4: "延展进度已更新。",
};
const setupHints = {
  direction:"选择一个主题方向", reward:"选择默认激励物或上传替换图", replaceReward:"上传激励物后确认",
  mode:"选择是否使用参考图", references:"风格、IP 各选一张", ready:"请核对配置",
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


function Mimi() {
  return <iframe
    title="Mimi，点击互动"
    src="/mimi.html?embed=1"
    tabIndex={0}
    style={{
      border: 0, display: "block", flexShrink: 0,
      width: "clamp(150px, 27vh, 240px)",
      height: "clamp(122px, 22vh, 196px)",
    }}
  />;
}

function MimiTime({ children }: { children: ReactNode }) {
  return <span className={`${styles.generationMeta} ${styles.mimiTime}`}>
    <MimiIcon variant="time" />{children}
  </span>;
}

export function TurntableWorkbench(props: WorkbenchProps) {
  const [country, setCountry] = useState<Country>(() =>
    (Object.keys(countries).find((code) => code === props.initialCountry && code !== "US") as Country | undefined) ?? "BR");
  const [gameplay, setGameplay] = useState<Gameplay>(supportsScan(country) && props.initialGameplay ? props.initialGameplay : "turn_table");
  const [theme, setTheme] = useState("");
  const [entryGuide, setEntryGuide] = useState<EntryGuide>("country");
  const [initialStep,setInitialStep] = useState(props.initialStep);
  function changeCase(next: Country, choice: Gameplay) {
    if (next === "US") return;
    if (theme === exampleFor(country,gameplay)) setTheme(exampleFor(next,choice));
    setInitialStep(undefined);
    setCountry(next);
    setGameplay(choice);
    if (!props.embedded) {
      const url = new URL(window.location.href);
      url.searchParams.delete("step");
      url.hash="";
      url.searchParams.set("country", next);
      url.searchParams.set("gameplay", choice);
      window.history.replaceState(window.history.state, "", url);
    }
  }
  return <CaseWorkbench key={country + gameplay} {...props} initialStep={initialStep} theme={theme} setTheme={setTheme} country={country} gameplay={gameplay} entryGuide={entryGuide} setEntryGuide={setEntryGuide}
    setCountry={(next) => changeCase(next, supportsScan(next) ? gameplay : "turn_table")}
    setGameplay={(choice) => changeCase(country, choice)} />;
}

function playPrimaryFeedback(event: ReactMouseEvent<HTMLElement>) {
  if (!(event.target instanceof Element) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const button = event.target.closest<HTMLButtonElement>(`button.${studio.filled}:enabled`);
  if (!button) return;
  const bounds = button.getBoundingClientRect();
  const x = event.detail && bounds.width ? (event.clientX - bounds.left) / bounds.width : .5;
  const y = event.detail && bounds.height ? (event.clientY - bounds.top) / bounds.height : .5;
  button.style.setProperty("--press-x", Math.min(1, Math.max(0, x)) * 100 + "%");
  button.style.setProperty("--press-y", Math.min(1, Math.max(0, y)) * 100 + "%");
  if (button.hasAttribute("data-press-light")) {
    button.removeAttribute("data-press-light");
    void button.offsetWidth;
  }
  button.setAttribute("data-press-light", "");
}

function CaseWorkbench({ embedded = false, initialStep, country, setCountry, gameplay, setGameplay, theme, setTheme, entryGuide, setEntryGuide }: WorkbenchProps & {
  theme:string; setTheme:(subject:string)=>void;
  country: Country;
  gameplay: Gameplay;
  setCountry: (value: Country) => void;
  setGameplay: (value: Gameplay) => void;
  entryGuide: EntryGuide;
  setEntryGuide: (value: EntryGuide) => void;
}) {
  const fromColors = useSyncExternalStore(subscribeToHash,
    () => window.location.hash === colorHash, () => false);
  const { packaged, scan, caseId, project, hasCase, exampleTheme, historicalReplay } = workbenchCase(country, gameplay, theme);
  const entry = !hasCase ? 0
    : initialStep === "preview" || initialStep === "overview" ? 7 : (initialStep === "review" || initialStep === "translation") ? 6 : fromColors ? 4 : 0;
  const { result: review, refresh: refreshReview } = useTurntableReview(packaged || entry >= 4, caseId);
  const concepts = packaged ? review?.data?.concepts ?? [] : brConcepts;
  const referenceImages = packaged ? review?.data?.references ?? [] : brReferences;
  const splitAssets = packaged ? review?.data?.split ?? [] : brSplit;
  const extendedAssets = packaged ? review?.data?.groups.flatMap((group) => group.scenes.map((scene) => scene.preview)) ?? [] : brExtended;
  const generationAssets = { 2: concepts, 3: splitAssets, 4: extendedAssets };
  const recordedConcept = packaged ? concepts.find(({ id }) => id === review?.data?.recordedId) ?? concepts.at(-1) : brRecorded;
  const [currentStep, setCurrentStep] = useState<number>();
  const index = currentStep ?? entry;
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
    return packaged && source === original ? assetUrl(`review-image-${caseId}-${kind}`) : safeImage(source);
  }
  const defaultRewardImage = review?.data?.reward ? assetSource(review.data.reward) : presetImage("coin");
  const [visualConfigKey, setVisualConfigKey] = useState("");
  const [styleFile, setStyleFile] = useState<File>();
  const [ipFile, setIpFile] = useState<File>();
  const [rewardFile, setRewardFile] = useState<File>();
  const [messages, setMessages] = useState<Message[]>([]);

  const [attached, setAttached] = useState<string[]>([]);
  const [candidate, setCandidate] = useState<Asset>();
  const adopted = !!candidate && candidate.id === recordedConcept?.id;
  const selectedTitle = packaged ? (candidate ?? recordedConcept)?.title : "方案 02";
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
  const translation = useTurntableTranslation(hasCase, caseId, project);
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, SceneEdit>>({});
  const [reviewAsset, setReviewAsset] = useState<Asset>();
  const [reviewEditor, setReviewEditor] = useState(defaultReviewEditor);
  const [logos, setLogos] = useState<LogoFiles>({});
  const [edits, setEdits] = useState<Record<string, SceneEdit>>({});
  const [promptOpen, setPromptOpen] = useState(false);
  const promptDialog = useRef<HTMLDialogElement>(null);
  const toolsToggle = useRef<HTMLElement>(null);
  const toolsMenu = useRef<HTMLDetailsElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const assetScroller = useRef<HTMLDivElement>(null);
  const colorScroll = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (colorScroll.current === undefined || !assetScroller.current) return;
    assetScroller.current.scrollTop = colorScroll.current;
    colorScroll.current = undefined;
  });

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
  const currentEdits = useMemo(() => ({ ...edits, ...reviewDrafts }), [edits, reviewDrafts]);
  const { draft: translationDraft, catalog: translationCatalog } = translation;
  const reviewData = useMemo(() => bindScenes(
    withMotions(review?.data, packaged && !scan, motionDraft),
    { draft: translationDraft, catalog: translationCatalog },
    currentEdits.palette?.paletteChanges ?? {}, currentEdits, logos,
  ), [review?.data, packaged, scan, motionDraft, translationDraft, translationCatalog, currentEdits, logos]);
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
      updatePalette(changes, key, value, country === "BR" && gameplay === "scan_code_support");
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
  const extensionScenes = (packaged && !review?.data ? [] : getExtensionScenes(reviewData)).map((scene) => ({
    ...scene, assets: scene.assets.filter(asset => !scene.review?.images.some(image => image.id === asset.id && image.key === "NaviBar1IconImage")).map(replaceAsset),
  }));
  const extensionMaterials = Array.from(new Map([...extensionScenes.filter((scene) => !scene.baseOnly).flatMap(({ assets }) => assets)]
    .map((asset) => [asset.id, asset])).values());
  const currentAssets = index === 3 ? splitMaterials : index === 4 ? extensionMaterials : index === 7 ? previewAssets : [];
  const selectedAsset = currentAssets.find(({ id }) => id === selectedId) ?? currentAssets[0];
  const deliveryAsset = index === 2 ? candidate : index === 6 ? reviewAsset : selectedAsset;
  const extraAssets = [...splitMaterials, ...extensionMaterials].filter((item) =>
    assetReplacements[item.id] && !previewScenes?.some((scene) => scene.images.some((image) => image.id === item.id)));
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
    if (step === 5) step = 6;
    workspace.current?.removeAttribute("data-pointer-active");
    setCurrentStep(step);
    setFurthestStep((current) => Math.max(current ?? entry, step));
    setStageTip(undefined);
    setAssetNotice("");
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
    if (!subject || (packaged && !review?.data)) return;
    setTheme(subject);
    reply(subject, "选择标有「可体验」的主题方向，再选激励物和参考图。");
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
    const timing = (step===2 ? (assets.length===1 ? "存档 1 张 · " : "每批 3 张 · ") : step===4 ? (scan ? "扫码延展 · " : "转盘延展 · ") : "拆图 · ") + "预计 " + estimate(step,scan,1,((assets.length + messages.length + step) % 7 - 3)/4);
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
    void loadStep(2, answer, `${project} · 选用「${selectedTitle}」继续拆图。`, concepts);
  }

  async function handleLocalDraft(save: boolean) {
    setDraftBusy(true);
    setDraftStatus("");
    try {
      const previous = await localCaseDraft(caseId);
      if (save) {
        if (previous && !window.confirm("覆盖这个案例已有的本机草稿？")) return;
        await localCaseDraft(caseId, {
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

  function startOver() {
    const hasWork = theme.trim() || messages.length || rewardFile || styleFile || ipFile || attached.length
      || translation.changes || Object.keys(currentEdits).length || Object.keys(assetReplacements).length
      || Object.keys(motionDraft).length || Object.keys(logos).length;
    if (hasWork && !window.confirm("新对话会清空当前案例的本轮修改，已另存的本机草稿会保留。确定继续吗？")) return;
    reset();
  }

  function reset() {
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
    setEntryGuide("country");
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

  function scrollToResult(locateColor = false, motionId?: string) {
    requestAnimationFrame(() => {
      const view = canvas.current;
      const motionCard = motionId && workspace.current?.querySelector(`[data-motion-card="${CSS.escape(motionId)}"]`);
      const result = motionCard || (locateColor
        ? resultAnchor.current?.querySelector("[data-color-preview]")
        : resultAnchor.current);
      if (view && result) view.scrollTop += result.getBoundingClientRect().top - view.getBoundingClientRect().top - 68;
    });
  }

  function replayResult(step: GenerationResult) {
    void loadStep(step, replayLabels[step], replayReplies[step], generationAssets[step]);
  }

  function selectCandidate() {
    if (busy || !recordedConcept) return;
    const asset = recordedConcept;
    reply(`我选主视觉${asset.title}`, "确认后可以查看这套方案的拆图。");
    setCandidate(asset);
  }

  function focusExtension(scene: ExtensionScene, asset = scene.assets[0]) {
    setSelectedId(asset?.id ?? scene.preview.id);
    setExtensionSceneId(scene.id);
    setExtensionView("focus");
    scrollToResult();
  }

  function locateColor(key: string) {
    if (index === 4 && assetScroller.current) colorScroll.current = assetScroller.current.scrollTop;
    if (index !== 4) openMoment(4);
    setFocusedColor(key);
    setExtensionView("color-location");
    scrollToResult(true);
    requestAnimationFrame(() => replayLocationPulse(workspace.current));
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
    scrollToResult(false, id);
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
          const image=scene.images.find(i=>i.id===asset.id);
          if (!image && scene.preview.id !== asset.id) continue;
          const id = scene.preview.id;
          const current: SceneEdit = previous[id] ?? edits[id] ?? defaultEdit;
          if (!image) {
            next[id] = { ...current, replacement: preview, showLayers: false };
            continue;
          }
          next[id] = { ...current, showLayers:true, states:{...current.states,[stateGroup(scene.id,image.key)]:asset.id}, sources: { ...current.sources, [asset.id]: {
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
    else if (setup === "mode") guideTarget = hasReferences ? "with-reference" : "no-reference";
    else if (setup === "ready" && hasCase) guideTarget = "start-case";
    else if (setup === "references" && hasReferences) guideTarget = nextReference?.id ?? "send-references";
    else if (setup === "replaceReward" && rewardFile) guideTarget = "send-reward";
    else if (setup === "reward") guideTarget = "keep-reward";
  }
  const hasExtensionResult = availableStep >= 4 && !!review?.data;
  const nextActionLabel = index === 2 && adopted ? `确认${selectedTitle}并拆图`
    : index === 3 ? hasExtensionResult ? "查看延展结果" : "继续生成延展图"
    : index === 4 ? "暂存并进入设计审核"
    : undefined;

  function continueWorkflow() {
    if (busy) return;
    if (index === 2 && adopted) {
      void loadStep(3, `确定${selectedTitle}，并拆图`, "拆图已完成。", splitAssets);
    } else if (index === 3) {
      if (hasExtensionResult) openMoment(4);
      else void loadStep(4, "已发起延展生成", "延展已完成。", extendedAssets);
    } else if (index === 4 && review?.data) {
      setEdits(currentEdits);
      openMoment(6);
    }
  }

  const stepHint = index === 1
    ? setup === "ready" && !hasCase ? "当前国家仅支持查看配置" : setup === "references" && !hasReferences ? "请上传风格和 IP 参考图各一张" : setupHints[setup]
    : index === 2 ? adopted ? "主视觉已选用" : concepts.length===1 ? "选用存档主视觉后继续拆图" : "其他方案仅供预览"
    : index === 3 ? assetsOpen ? "右侧可替换素材" : "展开素材栏可替换素材"
    : motionBusy ? "动效处理中" : "仅本轮保留，刷新后恢复原案例";
  const setupReplyPosition = index === 1 && !busy
    ? messages.findLastIndex(({ author }) => author === "assistant")
    : -1;
  const activeResultPosition = messages.findLastIndex((message) => message.author === "assistant" && message.result === index);

  function renderNextAction() {
    if (busy || !nextActionLabel || (index === 4 && !review?.data)) return null;
    return (
      <button type="button" className={styles.primary} disabled={assetUploading || motionBusy} onClick={continueWorkflow}>
        {nextActionLabel}<TurntableAssetIcon name="forward" />
        {guideTarget === "next-action" && <TurntableGuideHand />}
      </button>
    );
  }

  function renderSetupActions() {
    return (
      <div className={styles.inlineReplies} role="group" aria-label="回复当前问题">
        {setup === "direction" && <TurntableDirectionChoices directions={(historicalReplay && review?.data?.directions) || themeDirections(theme)} onSelect={name => {
          reply(name, rewardQuestion);
          setSetup("reward");
        }} />}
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
          }}>有参考图{guideTarget === "with-reference" && <TurntableGuideHand />}</button>
          <button type="button" className={styles.utility} onClick={() => finishSetup(false)}>无参考图{guideTarget === "no-reference" && <TurntableGuideHand />}</button>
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
          {showPromptConfig && (workflow
            ? <Link target="_blank" className={styles.utility} href={`${promptConfigPath}?gameplay=${gameplay}&group=visual&key=${encodeURIComponent(visualConfigKey)}&country=${country}`}>查看{countryLabel}主视觉配置</Link>
            : <span>{schema?.error ? "本地配置暂时无法读取。" : "正在读取国家配置…"}</span>)}
          {hasCase ? <>
            <p className={styles.setupNote}>本地演示使用「{project}」存档，不会根据输入或上传图片重新生成。</p>
            <button className={styles.primary} onClick={()=>generateConcepts("继续体验存档案例")}>继续体验存档案例 →{guideTarget === "start-case" && <TurntableGuideHand />}</button>
          </> : <p className={styles.setupNote}>{countryLabel}目前仅支持配置查看。选择美国、日本或巴西可体验完整流程。</p>}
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
          {activeResultPosition === -1 && !pending && <MimiTime>{scan?"扫码延展":"转盘延展"} · 预计 {estimate(4,scan)}</MimiTime>}
          <ReviewProgress view={extensionView ?? (fromColors && !reviewData?.colorsPending ? "colors" : "canvas")} motions={motions}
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
                  onClick={() => setOpenedImage(asset)}>{scan && (country === "JP" || country === "BR") ? <ScanSharePreview country={country} asset={asset} /> : <PhonePreview asset={asset} />}</button>
                <span className={styles.candidateLabel}>{asset.title}</span>
                {asset.id === recordedConcept?.id ? (candidate?.id === asset.id
                  ? <span className={styles.candidateStatus}>已选用</span>
                  : <button ref={recommendedCandidate} type="button" className={styles.utility} disabled={busy} onClick={selectCandidate}>
                    选用{asset.title}{guideTarget === "candidate" && <TurntableGuideHand placement="edge" />}
                  </button>) : <span className={styles.candidateStatus}>仅预览</span>}
              </div>
            ))}</div>)}
          </div>
        ) : selectedAsset && (index === 3 ? (
          <SplitResults assets={splitMaterials} selected={selectedAsset} onSelect={setOpenedImage}
            focused={splitFocused} onShowAll={() => setSplitFocused(false)} />
        ) : (
          (extensionView === "motion" ? <MotionList model={motions} selected={focusedMotion} /> : <ExtensionResults scenes={extensionScenes} view={extensionView ?? (fromColors && !reviewData?.colorsPending ? "colors" : "canvas")}
            selected={selectedAsset} activeSceneId={extensionSceneId} colorState={{ country, gameplay, fields, changes: paletteChanges, update: changeExtensionColor, colors: reviewColors, error: review?.error, focusedKey: focusedColor }}
            onFocus={focusExtension} onLocateColor={locateColor} onView={(view) => { setFocusedColor(undefined); setExtensionView(view); scrollToResult(); }} onOpenImage={setOpenedImage} />)
        ))}
      </div>
    );
  }

  const delivery = <TurntableDelivery locale={previewLanguage} highlightPublish={index===7} pendingMotions={motionItems.filter(scene => scene.motion?.unavailable || !imageReviews.get(scene.id)?.confirmed || !motionDraft[scene.id]?.approved).length} asset={index === 7 ? undefined : deliveryAsset} edit={deliveryAsset && currentEdits[deliveryAsset.id]}
    data={reviewData} extraAssets={extraAssets} saved={currentEdits} translations={previewTranslations} copyModel={translation} logos={logos} />;

  return (
    <section className={`${styles.section} ${studio.theme}`} data-nav-open={navOpen} data-assets-open={assetsOpen} data-generation={generation} data-welcome={index < 2}
      aria-labelledby="turntable-workbench-title" onClickCapture={playPrimaryFeedback}>
      {retryTarget && <RegenerateDialog target={retryTarget} close={()=>setRetryTarget(undefined)} />}
      <div className={styles.sidebar} id="turntable-sidebar"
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
          <button ref={navToggle} type="button" className={styles.iconButton} aria-expanded={navOpen} aria-controls="turntable-sidebar"
            aria-label={navOpen ? "收起导航" : "展开导航"}
            onClick={() => {
              if (navOpen) closeNavigation();
              else setNavOpen(true);
            }}>
            <span className={styles.sidebarIcon} aria-hidden="true" />
          </button>
          <strong className={`${styles.navText} ${styles.brandName}`} id="turntable-workbench-title">
            <span className={styles.brandMark} aria-hidden="true" />智能换肤平台
          </strong>
        </div>
        <button type="button" className={styles.startButton} aria-label="新对话" title="新对话" onClick={startOver} disabled={busy || assetUploading || motionBusy || draftBusy}>
          <span aria-hidden="true">＋</span><span className={styles.navText}>新对话</span>
        </button>
        <nav className={styles.navigation} aria-label="工作台阶段">
          <ol className={styles.stages}>
            {stages.map(({ label, step }, stageIndex) => {
              const privateStage = step === 5;
              const unavailable = privateStage || step > reachableStep;
              const reason = privateStage ? "支持多语言翻译，作品集仅展示功能入口。" : !hasCase ? `${countryLabel}暂无历史回放。` : `请先完成${stages[stageIndex === 2 ? 0 : stageIndex - 1]?.label ?? "当前步骤"}。`;
              return <li key={label} data-show-tip={stageTip?.index === stageIndex}>
                <button type="button" className={studio.control} aria-current={activeStage === stageIndex ? "step" : undefined}
                  aria-disabled={unavailable || busy || !!uploadingMotion || undefined} aria-label={label}
                  title={privateStage ? reason : undefined} data-portfolio-preview-only={privateStage || undefined}
                  onClick={() => {
                    if (busy || unavailable || uploadingMotion) {
                      setStageTip({ index: stageIndex, text: busy || uploadingMotion ? "正在载入素材，请稍候。" : reason });
                      return;
                    }
                    if (activeStage !== stageIndex) openMoment(step === 0 ? availableStep : step);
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
          <summary ref={toolsToggle} aria-label="工作台选项" title="工作台选项"><TurntableAssetIcon name="more" />{navOpen && <span>工作台选项</span>}</summary>
          <div className={styles.menu}>
            {showPromptConfig && !embedded && hasCase && <>
              {index >= 4 && <button type="button" className={studio.control} disabled={busy || assetUploading || motionBusy || draftBusy}
                onClick={() => void handleLocalDraft(true)}>另存本机草稿</button>}
              <button type="button" className={studio.control} disabled={busy || assetUploading || motionBusy || draftBusy}
                onClick={() => void handleLocalDraft(false)}>载入本机草稿</button>
              {draftStatus && <p role="status" className={styles.draftStatus}>{draftStatus}</p>}
            </>}
            {showPromptConfig && caseId === "br" && promptGroups.length > 0 && <button type="button" className={studio.control} onClick={() => {
              if (toolsMenu.current) toolsMenu.current.open = false;
              setPromptOpen(true);
            }}>本步 Prompt</button>}
            {showPromptConfig && <Link href={`${promptConfigPath}?country=${country}&gameplay=${gameplay}`} target="_blank">Prompt 配置</Link>}
            {!embedded && <Link prefetch={false} href="/creative/manekineko-meme#turntable-workbench-title">返回作品集</Link>}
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

      <dialog ref={pictureDialog} className={styles.pictureDialog} aria-labelledby="turntable-picture-title"
        onClose={() => setOpenedImage(undefined)} onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        {openedImage && <div className={styles.pictureInner}>
          <header><h2 id="turntable-picture-title">{openedImage.title}</h2>
            <button type="button" className={styles.iconButton} aria-label="关闭大图" onClick={() => pictureDialog.current?.close()}><TurntableAssetIcon name="close" /></button>
          </header>
          {scan && (country === "JP" || country === "BR") && concepts.some(asset => asset.id === openedImage.id)
            ? <ScanSharePreview country={country} asset={openedImage} expanded /> : <Artwork asset={openedImage} />}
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
                  <Mimi />
                  <h1>从一个主题开始</h1>
                  <div className={styles.casePicker}>
                    <div className={styles.caseSettings}>
                      <label className={`${styles.market} ${styles.entryGuideTarget}`}>
                        <span>国家</span>
                        <select value={entryGuide === "country" ? "" : country} onChange={(event) => {
                          const next = event.target.value as Country;
                          setEntryGuide(supportsScan(next) ? "gameplay" : "theme");
                          setCountry(next);
                        }}>
                          <option value="" disabled>选择国家</option>
                          {Object.entries(countries).map(([code, label]) => <option key={code} value={code} disabled={code === "KR" || code === "US"}>{label}</option>)}
                        </select>
                        {entryGuide === "country" && <TurntableGuideHand placement="entry" />}
                      </label>
                      <div className={styles.playSelector} role="group" aria-label="玩法">
                        <span>玩法</span>
                        {supportsScan(country) ? <TurntableModeSwitch<Gameplay> label="玩法" value={gameplay}
                          options={(Object.keys(gameplays) as Gameplay[]).map(key => [key, <>
                            {gameplays[key]}{entryGuide === "gameplay" && key === gameplay && <TurntableGuideHand placement="entry" />}
                          </>])}
                          onChange={key => {
                            if (entryGuide !== "country") setEntryGuide("theme");
                            setGameplay(key);
                          }} /> : <div className={styles.fixedGameplay}>{gameplays[gameplay]}</div>}
                      </div>
                    </div>
                    {!hasCase && <p className={styles.setupNote}>{countryLabel}可体验主题配置，完整案例请选日本或巴西。
                      {showPromptConfig && <Link className={styles.utility} target="_blank" href={promptConfigPath+"?country="+country+"&gameplay="+gameplay}>打开{countryLabel}配置 ↗</Link>}
                    </p>}
                    <form className={styles.startTheme} onSubmit={(e)=>{e.preventDefault();startTheme();}}>
                      <div className={styles.themeHeading}>
                        <label htmlFor="turntable-theme">活动主题</label>
                        {hasCase && <button type="button" className={styles.exampleButton} title={exampleTheme}
                          onClick={() => { setTheme(exampleTheme); setError(""); themeInput.current?.focus(); }}>
                          填入示例
                          {entryGuide === "theme" && !theme.trim() && <TurntableGuideHand placement="entry" />}
                        </button>}
                      </div>
                      <input ref={themeInput} id="turntable-theme" autoComplete="off" value={theme} placeholder="输入活动主题"
                        onChange={e=>{setTheme(e.target.value);setError("");}} />
                      {packaged && review?.error ? <button type="button" className={styles.utility} onClick={()=>void refreshReview().catch(()=>{})}>重新读取</button>
                        : <button type="submit" className={styles.primary} disabled={!theme.trim() || (packaged && !review?.data)}>
                          {packaged && !review?.data ? "读取中…" : hasCase ? "生成主题方向 →" : "体验主题配置 →"}</button>}
                    </form>
                  </div>
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </div>
              ) : (
                <div className={styles.conversationFeed} role="log" aria-label="对话记录" aria-live="polite">
                  {messages.length > 0 && <p className={styles.botBubble}><MimiIcon variant="avatar" />{countryLabel} · 这次想做什么主题？</p>}
                  {messages.map((message, position) => {
                    const last = position === messages.length - 1 && !pendingWork;
                    const result = message.author === "assistant" ? message.result : undefined;
                    return (
                      <div ref={last ? latestMessage : undefined} key={position}
                        className={message.author === "user" ? styles.userBubble : styles.assistantTurn}>
                        {message.author === "assistant" && message.estimate && (
                          <MimiTime>{message.estimate}</MimiTime>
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
                    <MimiIcon variant="thinking" /><span className={styles.thinkingLabel}>{pendingWork.title}<span className={styles.generationMeta}>{pending.estimate}</span></span>
                  </div>}
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </div>
              )}
            </div>

            {index > 0 && <footer className={styles.workflowFooter}>
              {index===1 && !busy && <button type="button" className={styles.utility} onClick={backSetup}>← {setup==="direction" ? "修改主题" : "上一步"}</button>}
              {index===4 && motionItems.length>0 && <button type="button" className={studio.toolIcon} disabled={busy}
                title={extensionView==="motion" ? "查看图片" : "查看动效"}
                aria-label={extensionView==="motion" ? "查看图片" : "查看动效"} onClick={()=>{
                setExtensionView(extensionView==="motion" ? "canvas" : "motion");
                setFocusedColor(undefined);
                scrollToResult();
              }}><TurntableAssetIcon name={extensionView==="motion" ? "image" : "film"} /></button>}
              <div className={styles.workflowActions}>
                <span role="status"><TurntableAssetIcon name="info" />{pendingWork?.title ?? stepHint}</span>
                {renderNextAction()}
              </div>
            </footer>}
          </section>
        ) : index === 6 ? (
          <TurntableStageFrame title="设计审核及改图" detail={project} actions={delivery}>
            {reviewData ? <TurntableReviewStage copyModel={translation} motions={motions} data={reviewData} editorState={reviewEditor} onEditorState={setReviewEditor} initialAssetId={selectedId || reviewAsset?.id || ""} onSelection={setReviewAsset} saved={edits} drafts={reviewDrafts} logos={logos}
              onLogoFile={(key, image) => setLogos((current) => ({ ...current, [key]: image }))}
              getCopy={(language, scene) => getPreviewTranslations(translation, language)[scene] ?? []}
              onDraft={(id, edit) => setReviewDrafts((current) =>
                updateSceneDraft(current, edits, previewScenes, id, edit))}
              onSave={(id, edit) => setEdits((current) => ({ ...current, [id]: edit }))}
              onNext={(assetId) => { setEdits(currentEdits); openMoment(7); setSelectedId(assetId); }} />
              : <p className={reviewStyles.note} role="status">{review?.error ? <button type="button" className={styles.utility} onClick={()=>void refreshReview().catch(()=>{})}>审核素材读取失败，点击重试</button> : "正在载入审核场景…"}</p>}
          </TurntableStageFrame>
        ) : !selectedAsset ? (
          <div className={styles.welcome} role="status">
            {review?.error ? <button className={styles.utility} type="button" onClick={() => void refreshReview().catch(() => {})}>预览加载失败，点击重试</button> : "正在加载整页预览…"}
          </div>
        ) : (
          <TurntableStageFrame title="场景预览" detail={project} actions={delivery}>
            {reviewData && <TurntableOverview data={reviewData} edits={currentEdits} logos={logos}
              back={() => { openMoment(6); setSelectedId(reviewAsset?.id ?? ""); }} />}
          </TurntableStageFrame>
        )}
      </div>

      {generation && <>
      <div className={styles.assetRail} hidden={assetsOpen}>
        <button ref={assetsButton} type="button" className={styles.iconButton} aria-label="展开素材栏" title="展开素材栏"
          aria-controls="turntable-assets" aria-expanded={false}
          onClick={() => setAssetsOverride(true)}>
          <span className={styles.folderIcon} aria-hidden="true" />
        </button>
      </div>
      <aside className={styles.assetsPane} id="turntable-assets" aria-label="生成素材" hidden={!assetsOpen}>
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
          }}><TurntableAssetIcon name="close" /></button>
        </header>
        {assetNotice && <p className={styles.assetNotice} role="status">{assetNotice}</p>}
        <div ref={assetScroller} className={styles.assetGroups}>
          {assetGroups.length === 0 && <p className={styles.emptyAssets}>等待拆图完成</p>}
          {assetGroups.map(({ step, label, assets }) => (
            <details key={step} className={styles.assetGroup} open={index === step && (step === 3 || ["focus","canvas"].includes(extensionView ?? (fromColors && !reviewData?.colorsPending ? "colors":"canvas")))}>
              <summary><span className={styles.folderIcon} aria-hidden="true" />{label}<small>{assets.length}</small></summary>
              <AssetSceneRows items={assets} scenes={extensionScenes}
                owner={(asset, scene) => scene.assets.some(item => item.id === asset.id)}
                selected={asset => index === step && selectedAsset?.id === asset.id}
                render={asset => (
                  <li key={asset.id} className={styles.assetRow} data-selected={index === step && selectedAsset?.id === asset.id}>
                    <button type="button" className={styles.assetTitle} aria-label={asset.title} title={asset.title}
                      disabled={busy} onClick={() => showAsset(step, asset)}>
                      <Artwork asset={asset} /><span>{asset.title}</span>
                    </button>
                    <div className={styles.assetActions}>
                      <button type="button" title="定位素材" aria-label={`定位 ${asset.title}`} disabled={busy}
                        onClick={() => showAsset(step, asset)}><TurntableAssetIcon name="locate" /></button>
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
                )} />
            </details>
          ))}
          {availableStep >= 4 && !reviewData?.colorsPending && <details className={styles.assetGroup}
            open={index === 4 && (extensionView === "colors" || extensionView === "color-location" || (!extensionView && fromColors))}>
            <summary><span className={styles.folderIcon} aria-hidden="true" />生成颜色<small>{reviewColors ? `${generatedColorCount}/${reviewColors.length}` : "—"}</small></summary>
            {reviewColors?.length ? <AssetSceneRows items={reviewColors} scenes={extensionScenes} preserveOpen
              owner={(color, scene) => !!scene.colors?.includes(color.key)}
              selected={color => index === 4 && extensionView === "color-location" && focusedColor === color.key}
              render={({ key, label, value }) => (
                <li key={key} className={styles.assetRow} data-selected={index === 4 && extensionView === "color-location" && focusedColor === key}>
                  <button type="button" className={styles.assetTitle} disabled={busy}
                    onClick={() => locateColor(key)}>
                    <span className={styles.assetSwatch} data-missing={!value} style={{ background: paint(value,key) || undefined }} aria-hidden="true" />
                    <span className={styles.assetColorText}><strong>{label}</strong><TurntableFieldKey value={key} /><small>{value ?? "待审核"}</small></span>
                  </button>
                  <div className={styles.assetActions}>
                    <button type="button" title={`定位 ${label}`} aria-label={`定位 ${key}`} disabled={busy}
                      onClick={() => locateColor(key)}><TurntableAssetIcon name="locate" /></button>
                    <RetryButton label={"重新生成 " + key} disabled={busy || !!fields.get(key)?.readonly || fields.get(key)?.options?.length===1}
                      onClick={()=>retryColor(key)} />
                  </div>
                </li>
              )} /> : <p className={styles.emptyAssets}>{review?.error ? "色值读取失败。" : reviewColors ? "暂无生成色值。" : "正在载入色值…"}</p>}
          </details>}
          {availableStep >= 4 && motionItems.length>0 && <details className={styles.assetGroup} open={index===4 && extensionView==="motion"}>
            <summary><span className={styles.folderIcon} aria-hidden="true" />动效素材<small>{motionScenes.length}/{motionItems.length}</small></summary>
            <ul>{motionItems.map(scene=>{
              const title=scene.motion!.title;
              const missing=scene.motion!.unavailable;
              return <li key={scene.id} className={styles.assetRow} data-selected={extensionView==="motion" && focusedMotion===scene.id}>
                <button className={styles.assetTitle} disabled={busy} onClick={()=>locateMotion(scene.id)}>
                  {scene.motion!.stale || !scene.motion!.file ? <Artwork asset={scene.preview}/> :
                    <video className={styles.motionThumbnail} src={motionPreviewUrl(scene.motion!.file) + "#t=0.5"}
                      preload="metadata" muted playsInline aria-hidden="true" />}
                  <span className={styles.motionTitle}>{title}
                    <small>{uploadingMotion===scene.id?"读取中…":recording.includes(scene.id)?"生成中…":failed.includes(scene.id)?"生成失败":scene.motion!.stale?"待重新生成":!imageReviews.get(scene.id)?.confirmed?"待确认图片":missing?"待生成":scene.motion!.file.startsWith("data:")?"本地预览":"AI 线上质检已通过"}{!missing && imageReviews.get(scene.id)?.confirmed && (motionDraft[scene.id]?.approved ? " · 人工已确认" : " · 待人工审核")}</small>
                  </span>
                </button>
                <div className={styles.assetActions}>
                  <button title="定位动效" aria-label={"定位动效 "+title} disabled={busy} onClick={()=>locateMotion(scene.id)}><TurntableAssetIcon name="locate"/></button>
                  <RetryButton label={(missing?"生成动效 ":"重新生成 ")+title} disabled={busy || motionBusy || !imageReviews.get(scene.id)?.confirmed}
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
  );
}

function AssetSceneRows<T>({ items, scenes, owner, selected, render, preserveOpen }: {
  preserveOpen?: boolean;
  items: readonly T[];
  scenes: ExtensionScene[];
  owner: (item: T, scene: ExtensionScene) => boolean;
  selected: (item: T) => boolean;
  render: (item: T) => ReactNode;
}) {
  const byScene = new Map<string, { title: string; items: T[] }>();
  const remaining: T[] = [];
  const unassigned = new Set(items);
  for (const scene of scenes) {
    const matches = Array.from(unassigned).filter(item => owner(item, scene));
    if (!matches.length) continue;
    const group = byScene.get(scene.group);
    if (group) group.items.push(...matches);
    else byScene.set(scene.group, { title: scene.group, items: matches });
    for (const item of matches) unassigned.delete(item);
  }
  remaining.push(...unassigned);
  if (!byScene.size) return <ul>{items.map(render)}</ul>;
  if (remaining.length) byScene.set("unassigned", { title: "通用素材", items: remaining });
  return <>
    {Array.from(byScene, ([id, group]) => (
      <details key={id} className={styles.assetSubgroup} open={preserveOpen ? undefined : group.items.some(selected) || undefined}
        ref={preserveOpen ? panel => { if (panel && group.items.some(selected)) panel.open = true; } : undefined}>
        <summary data-primary={id === "主视觉" || undefined}>{group.title}<small>{group.items.length}</small></summary>
        <ul>{group.items.map(render)}</ul>
      </details>
    ))}
  </>;
}

function RetryButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return <button type="button" className={`${styles.iconButton} ${styles.retryButton}`} aria-label={label} title={label}
    disabled={disabled} onClick={onClick}><TurntableAssetIcon name="replay" /></button>;
}
