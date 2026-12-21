import type { CaseText } from "./useCaseText";

type Node = [title: string, ...notes: string[]];

type WorkflowGroup = {
  title: string;
  subtitle?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  layout: "row" | "column";
  nodeWidth: number;
  nodeHeight: number;
  flow?: boolean;
  nodes: Node[];
};

export const getWorkflowGroups = (t: CaseText) => ({
  workflowExploration: {
    title: t("工作流能力探索", "Workflow experiments"),
    x: 16, y: 16, width: 270, height: 124,
    layout: "row", nodeWidth: 111, nodeHeight: 62,
    nodes: [
      [t("质量复测与评分", "Quality scoring"), t("批量评估素材", "Score a batch to"), t("积累 Gold Set 样本", "build a benchmark")],
      [t("视觉验收 Skill", "Visual QA Skill"), t("自动验收图片与动效", "Check art and motion"), t("重新生成不合格素材", "and rerun failures")],
    ],
  },
  touchpoints: {
    title: t("单触点量产｜智能素材工作流", "AIGC workflow · Single placement"),
    subtitle: t("同一触点 · 多版素材", "One placement, many variations"),
    x: 302, y: 16, width: 870, height: 124,
    color: "#eaf7fb", layout: "row", nodeWidth: 155, nodeHeight: 55, flow: true,
    nodes: [
      [t("选择触点", "Placements"), t("弹窗、Feed 横幅、站内通知", "Pop-up / Feed / Push")],
      [t("AI 生成素材", "Asset generation"), t("按主题、IP、奖励和玩法", "Theme, mascot and rewards"), t("制作图片和动效", "in stills and motion")],
      [t("蒙版与多设备预览", "Masks and previews"), t("Feed Banner Studio", "Feed Banner Studio"), t("深浅模式与不同机型", "Devices and colour modes")],
      [t("验收与局部修复", "Review and repair"), t("人工复查后批量输出", "Approve and export batches")],
    ],
  },
  review: {
    title: t("项目审核", "Project review"),
    x: 1188, y: 16, width: 270, height: 264,
    layout: "column", nodeWidth: 218, nodeHeight: 44, flow: true,
    nodes: [
      [t("PO、PM 等负责人审核", "Product owner review")],
      [t("合规审核", "Compliance review")],
      [t("主架构审核", "App architecture review")],
    ],
  },
  platformExploration: {
    title: t("平台能力探索", "Platform experiments"),
    x: 16, y: 156, width: 270, height: 124,
    layout: "row", nodeWidth: 111, nodeHeight: 62,
    nodes: [
      [t("玩法规则迁移", "Rule transfer"), t("匹配其他玩法的相似场景", "Match scenes"), t("复用组件配置", "and reuse existing"), t("减少重复设计", "component settings")],
      [t("新增组件", "New components"), t("为新组件生成提示词", "Draft visual prompts"), t("人工确认后纳入配置", "for designer approval")],
    ],
  },
  reskin: {
    title: t("整套玩法设计及延展｜换肤平台", "AI Reskin Platform · Full game"),
    subtitle: t("同一主题 · 多个场景", "One theme across scenes"),
    x: 302, y: 156, width: 870, height: 124,
    color: "#eef0fa", layout: "row", nodeWidth: 126, nodeHeight: 55, flow: true,
    nodes: [
      [t("拆解玩法素材", "Map assets"), t("区分固定素材", "Separate fixed and"), t("和可变素材", "variable elements")],
      [t("确定主题与主视觉", "Key visual"), t("编写主题与主视觉提示词", "Theme and art prompts")],
      [t("延展场景素材", "Extend"), t("复用参考图与提示词结构", "Reuse references"), t("延展到不同场景和组件", "across components")],
      [t("生成配色", "Colour"), t("区分固定色与可配色", "Set colour rules"), t("设置颜色联动", "and dependencies")],
      [t("接入动效与文案", "Motion and copy"), t("检查缺失素材", "Find missing assets"), t("校正视觉偏差", "and fix deviations")],
    ],
  },
  designRole: {
    title: t("设计师的工作", "The designer’s role"),
    x: 16, y: 296, width: 270, height: 264,
    layout: "column", nodeWidth: 218, nodeHeight: 28,
    nodes: [
      [t("业务目标与产品需求分析", "Assess business and product goals")],
      [t("需求目标 → AI 可识别的设计意图", "Goals → design intent")],
      [t("组件结构 → AI 可执行的版式规则", "Components → layout rules")],
      [t("视觉风格 → AI 可调用的设计参数", "Style → generation parameters")],
      [t("人工把关生成结果与交付质量", "Review outputs and delivery")],
      [t("设计取舍 → 可复用的判断依据", "Decisions → reusable criteria")],
    ],
  },
  assets: {
    title: t("共用设计资产", "Shared design assets"),
    subtitle: t("复用规则", "Reusable rules"),
    x: 302, y: 296, width: 870, height: 124,
    color: "var(--reskin-soft)", layout: "row", nodeWidth: 155, nodeHeight: 55, flow: true,
    nodes: [
      [t("市场 IP", "Regional mascot"), t("参考图 · 造型特征 · 可变范围", "References and variations"), t("IP设定.md", "Character.md")],
      [t("本地化与国际化规则", "Localisation"), t("视觉风格 · 习俗与禁忌 · 语言", "Culture, style and language"), t("市场规则.md", "Markets.md")],
      [t("品牌规范与激励物", "Brand and rewards"), t("标志 · 品牌色 · 奖励映射表", "Logo, colours and rewards")],
      [t("端侧组件与版式", "Components"), t("端侧组件与版式.md", "Layouts.md")],
    ],
  },
  delivery: {
    title: t("跨端适配与交付标准", "Cross-device delivery"),
    x: 1188, y: 296, width: 270, height: 264,
    layout: "column", nodeWidth: 218, nodeHeight: 44, flow: true,
    nodes: [
      [t("上线端适配", "App adaptation"), t("按活动覆盖端匹配品牌与组件规范", "Match each app’s brand and UI")],
      [t("触点成品验收", "Placement review"), t("核对各语言版本的奖励表达、", "Check rewards and translations"), t("文字可读性与设备适配", "for fit and readability")],
      [t("玩法整包验收", "Full game review"), t("核对主题一致性、组件与动效的对应关系", "Check identity, components and motion")],
    ],
  },
  iteration: {
    title: t("质量评估与迭代", "Evaluation and iteration"),
    subtitle: t("动态迭代与优化", "Continuous improvement"),
    x: 302, y: 436, width: 870, height: 124,
    color: "#f8e4e5", layout: "row", nodeWidth: 155, nodeHeight: 55, flow: true,
    nodes: [
      [t("上线样本采集", "Collect live samples"), t("按市场、端、版本和点位", "Market, app and placement"), t("收集截图与动效", "Screenshots and motion")],
      [t("多维预检", "Preflight checks"), t("语言 · 设计 · 文化 · 规范", "Language, style and culture"), t("增强业务语境与规范判断", "Validate against context")],
      [t("人工判定", "Designer review"), t("区分缺陷与误报", "Verify flagged issues"), t("记录相关位置、依据和适用条件", "Record criteria and scope")],
      [t("更新 Skill 与样例", "Update the Skill"), t("用正反案例完善验收规则", "Learn from past examples")],
    ],
  },
} satisfies Record<string, WorkflowGroup>);

export function positionNodes(group: WorkflowGroup) {
  const { x, y, width, height, layout, nodeWidth, nodeHeight, nodes, flow } = group;
  const horizontalPadding = layout === "row" && flow ? 25 : 16;
  const top = flow ? 46 : layout === "row" ? 41 : 30;
  const bottom = flow ? 23 : 16;

  const horizontalStep = (width - 2 * horizontalPadding - nodeWidth) / (nodes.length - 1);
  const verticalStep = (height - top - bottom - nodeHeight) / (nodes.length - 1);

  return nodes.map(([title, ...notes], index) => ({
    title,
    notes,
    x: layout === "row" ? x + horizontalPadding + index * horizontalStep : x + (width - nodeWidth) / 2,
    y: y + top + (layout === "column" ? index * verticalStep : 0),
    width: nodeWidth,
    height: nodeHeight,
  }));
}
