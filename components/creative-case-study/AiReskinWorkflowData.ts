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

export const workflowGroups = {
  workflowExploration: {
    title: "工作流能力探索",
    x: 16, y: 16, width: 270, height: 124,
    layout: "row", nodeWidth: 111, nodeHeight: 62,
    nodes: [
      ["质量复测打分系统*", "通过给批量素材打分", "进行Gold set收集"],
      ["视觉验收标准skill*", "自动验收静态图和动态图，重生不", "合格素材，确保上线素材质量"],
    ],
  },
  touchpoints: {
    title: "单触点量产｜智能素材工作流",
    subtitle: "同一触点 · 多版素材",
    x: 302, y: 16, width: 870, height: 124,
    color: "#eaf7fb", layout: "row", nodeWidth: 155, nodeHeight: 55, flow: true,
    nodes: [
      ["不同触点点位", "弹窗/Feed banner/inapppush"],
      ["AI 素材工作流", "按主题/IP/激励物/不同玩法", "制作静动态素材"],
      ["蒙版与多设备预览", "Feed banner Studio/深浅UI样式/不同机型"],
      ["检查/验收/局部修复", "人工复检及输出批量触点成品"],
    ],
  },
  review: {
    title: "工作流能力探索",
    x: 1188, y: 16, width: 270, height: 264,
    layout: "column", nodeWidth: 218, nodeHeight: 44, flow: true,
    nodes: [
      ["PO/PM等相关负责人审核"],
      ["合规审核"],
      ["主架构审核"],
    ],
  },
  platformExploration: {
    title: "平台能力探索",
    x: 16, y: 156, width: 270, height: 124,
    layout: "row", nodeWidth: 111, nodeHeight: 62,
    nodes: [
      ["玩法规则迁移skill*", "识别映射其他玩法的同类场景及配", "置项，减少类似组件的重复设计工", "作量"],
      ["新增组件skill*", "识别新增组件，生成视觉候选pe，", "人工确认后纳入配置"],
    ],
  },
  reskin: {
    title: "整套玩法设计及延展｜换肤平台",
    subtitle: "同一主题 · 多个场景",
    x: 302, y: 156, width: 870, height: 124,
    color: "#eef0fa", layout: "row", nodeWidth: 126, nodeHeight: 55, flow: true,
    nodes: [
      ["拆解玩法素材", "按照玩法整体规划固定素材和", "可变素材"],
      ["主题策划与主视觉生成", "主题选择PE · 主视觉PE"],
      ["延展生成", "确定延展复用参考图与prompt结构", "延展不同场景和组件"],
      ["颜色生成", "确定固定色和具体配置色prompt", "颜色间联动关系"],
      ["接入后续动效/文案", "逐项验收缺项", "校正视觉偏差"],
    ],
  },
  designRole: {
    title: "AI 时代下设计师做什么",
    x: 16, y: 296, width: 270, height: 264,
    layout: "column", nodeWidth: 218, nodeHeight: 28,
    nodes: [
      ["业务目标与产品需求分析"],
      ["需求目标 → AI 可识别的设计意图"],
      ["组件结构 → AI 可执行的版式规则"],
      ["视觉风格 → AI 可调用的设计参数"],
      ["人工把关生成结果与交付质量"],
      ["设计取舍 → 可复用的判断依据"],
    ],
  },
  assets: {
    title: "共用设计资产",
    subtitle: "复用规则",
    x: 302, y: 296, width: 870, height: 124,
    color: "#e2f2e7", layout: "row", nodeWidth: 155, nodeHeight: 55, flow: true,
    nodes: [
      ["市场 IP", "参考图 · 造型特征 · 可变范围", "IP设定.md"],
      ["L10N规则/I18N规则", "视觉风格 · 习俗与禁忌 · 语言", "市场规则.md"],
      ["品牌规范与激励物", "LOGO · 品牌色 · 激励物映射表*"],
      ["端侧组件与版式", "端侧组件与版式.md"],
    ],
  },
  delivery: {
    title: "跨端适配与交付标准",
    x: 1188, y: 296, width: 270, height: 264,
    layout: "column", nodeWidth: 218, nodeHeight: 44, flow: true,
    nodes: [
      ["上线端适配", "按活动覆盖端匹配品牌与组件规范"],
      ["触点成品验收", "在实际点位预览各语言版本，核对奖励表达、", "文字可读性与设备适配"],
      ["玩法整包验收", "在完整玩法中核对主题一致性、组件与动效对应"],
    ],
  },
  iteration: {
    title: "质量评估与迭代",
    subtitle: "动态迭代与优化",
    x: 302, y: 436, width: 870, height: 124,
    color: "#f8e4e5", layout: "row", nodeWidth: 155, nodeHeight: 55, flow: true,
    nodes: [
      ["上线样本采集", "不同市场/端/版本/点位的测试", "与上线截图/动效效果"],
      ["多方面预检", "语言 · 设计 · 文化 · 规范", "增强业务语境与规范判断"],
      ["人工判定", "确定缺陷/误报", "记录相关位置、依据和适用条件"],
      ["更新skill及参考样例", "根据Goodcase/Badcase迭代原有的skill"],
    ],
  },
} satisfies Record<string, WorkflowGroup>;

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
