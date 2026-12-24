import type { Locale } from "@/components/LanguageProvider";

export type AboutProject = {
  title: string;
  highlights: string[];
  skills: string[];
};

export type AboutExperience = {
  id: string;
  company: string;
  role: string;
  period: string;
  projects: AboutProject[];
};

export type AboutEducation = {
  school: string;
  degree: string;
  period: string;
};

export type AboutPageCopy = {
  heroAriaLabel: string;
  experienceEyebrow: string;
  experienceTitle: string;
  educationEyebrow: string;
  educationTitle: string;
  skillsAriaLabel: string;
  downloadLabel: string;
  downloadAriaLabel: string;
};

export type AboutPageData = {
  copy: AboutPageCopy;
  profile: {
    name: string;
    romanizedName: string;
    role: string;
    introduction: string;
    summary: string;
    photoAlt: string;
  };
  education: AboutEducation[];
  experience: AboutExperience[];
};

export const aboutAssets = {
  photo: "/about/profile.webp",
  resumeHref: "/about/resume-1224.pdf",
  resumeDownloadName: "李妍-17876520519-视觉设计师.pdf",
};

const aboutPageData: Record<Locale, AboutPageData> = {
  zh: {
    copy: {
      heroAriaLabel: "个人介绍",
      experienceEyebrow: "Experience",
      experienceTitle: "Work History",
      educationEyebrow: "Education",
      educationTitle: "Background",
      skillsAriaLabel: "核心技能",
      downloadLabel: "下载简历",
      downloadAriaLabel: "下载简历",
    },
    profile: {
      name: "李妍",
      romanizedName: "LIYAN",
      role: "创意设计师 | 海外设计",
      introduction: "现任字节跳动创意设计师，负责 TikTok 用户增长业务激励玩法的视觉设计。擅长跨市场视觉策略与本地化创意，具备 AI 视觉工作流设计与调优、设计工具开发及 Skill 编写经验，能将视觉策略转化为生成与验收规则，并结合线上数据迭代创意。曾负责品牌新媒体视觉升级与跨平台模板体系建设。",
      summary:
        "具备本地化与国际化设计逻辑，拥有跨国项目落地经验。依托良好的英语沟通与跨部门协作优势，确保方案精准交付，并始终对前沿技术与设计边界保持强烈好奇。",
      photoAlt: "李妍 LIYAN 个人照片",
    },
    education: [
      {
        school: "皇家艺术学院",
        degree: "硕士 · 信息体验设计",
        period: "2023.09-2024.09",
      },
      {
        school: "江南大学",
        degree: "本科 · 服装与服饰设计",
        period: "2019.09-2023.06",
      },
    ],
    experience: [
      {
        id: "bytedance",
        company: "字节跳动",
        role: "TikTok-Ug-创意设计师（外包）",
        period: "2025.10-至今",
        projects: [
          {
            title: "TikTok 激励玩法 AI 换肤平台",
            skills: ["AI 换肤", "视觉策略", "Skill 编写"],
            highlights: [
              "负责 AI 换肤平台从 0 到 1 的视觉规则设计，支持日本感恩祭的转盘和扫码玩法上线。含改稿与走查的制作周期可从 7 天缩短至 4 天，耗时减少约 43%。",
              "平台能力定义：区分跨玩法通用规则与玩法专属配置，定义 AI 改色、视觉参考约束及分步生成等能力，支持后续玩法复用。",
              "视觉策略与点位 PE 编写：根据玩法目标及各市场的本地化风格需求，编写主视觉与延展 Prompt，明确共用视觉约束和点位差异化规则。",
              "玩法和组件迭代 Skill：将素材要求和视觉验收规则整理为 Skill，供后续玩法接入与组件迭代使用。",
              "试点落地与活动表现：平台应用于日本感恩祭转盘和扫码玩法。活动期间 Main 和 Pro 的 DNU 分别提升 11.13% 和 5.97%，整体有效分享点击渗透率分别提升 41% 和 39%。",
            ],
          },
          {
            title: "TikTok 激励智能素材｜AIGC 生产工作流",
            skills: ["AIGC 工作流", "设计工具开发", "数据驱动迭代"],
            highlights: [
              "为多市场激励玩法搭建 AIGC 素材生产流程，支持同一入口轮换多套创意。韩国扫码 Feed Banner PV CTR 提升 52%，巴西转盘 Feed Banner 触点有效点击率 Main 提升 19.91%，Lite 提升 8.17%。",
              "创意生成与数据迭代：将角色一致性、动作变化、玩法识别和入口要求沉淀为提示词模板，批量生成并上线创意，再按市场与玩法分析高 CTR 素材，用于下一轮生成。",
              "素材评审工作台：设计并搭建评审工具，支持并排比较静态画面和动效、评分和问题标注，并将评审反馈转为可复用的 Skill。",
              "Feed Banner Studio：设计并搭建批量制作工具，支持集中配置各市场文案、跨设备检查版式及批量导出静态和动态素材。",
            ],
          },
          {
            title: "TikTok World Cup Campaign",
            skills: ["日本市场本地化", "玩法换肤", "IP 视觉"],
            highlights: [
              "负责 6 大核心增长玩法的主题换肤和 9+ Promotion 设计。首周核心玩法 DNU 最高环比提升 41.97%，留存最高提升 67.99%。",
              "视觉本土化定调：在合规框架内汲取日本热血足球漫画的风格，结合 3D 转 2D 艺术化渲染和激励 IP 的动作与表情设计，增强本地用户对活动的感知。",
            ],
          },
          {
            title: "TikTok Lite 日韩本地化推视觉与 AIGC 创意探索",
            skills: ["日韩本地化", "IP 延展", "AIGC 动效"],
            highlights: [
              "IP 在本地的「软着陆」：围绕日韩市场接受度较高的核心 IP，延展具有趣味性的视觉元素，通过角色陪伴感增强品牌和激励体验。",
              "探索 IP 的 AIGC 动态表达：运用 AI 生图与视频工具，独立完成 IP 动态表情包与「樱花季」概念短视频的设计包装。",
            ],
          },
        ],
      },
      {
        id: "manwan",
        company: "漫玩集团有限公司",
        role: "品牌设计师",
        period: "2024.4-2025.8",
        projects: [
          {
            title: "MAVA 漫玩品牌新媒体视觉升级",
            skills: ["品牌视觉", "跨平台模板", "编辑排版"],
            highlights: [
              "小红书账号平均点赞量提升 126%，爆款笔记产出比例提升 22%；微信公众号平均浏览量稳定在 2.7 万。",
              "全平台运营视觉体系标准化：独立主导小红书等多平台的运营模板视觉重构，建立规范化设计输出规范，驱动流量转化。",
              "优化公众号版式与阅读体验：重构长图文阵地版式，重新梳理图文视觉动线，优化用户的阅读沉浸感。",
            ],
          },
        ],
      },
    ],
  },
  en: {
    copy: {
      heroAriaLabel: "Profile introduction",
      experienceEyebrow: "Experience",
      experienceTitle: "Work History",
      educationEyebrow: "Education",
      educationTitle: "Background",
      skillsAriaLabel: "Core skills",
      downloadLabel: "Download Resume",
      downloadAriaLabel: "Download resume",
    },
    profile: {
      name: "李妍",
      romanizedName: "LIYAN",
      role: "Creative Designer | Global Design",
      introduction: "I’m a creative designer at ByteDance, working on visuals for TikTok’s user growth incentives. I specialize in cross-market visual strategy and localized creative. I design and tune AI workflows, build design tools, and write Skills that turn visual strategies into generation and review rules. I use live performance data to refine creative work. Previously, I led a brand’s social media visual refresh and built its cross-platform template system.",
      summary:
        "I bring both localization and international design logic, with hands-on experience delivering cross-border projects. Strong English communication and cross-functional collaboration help me ship precise solutions, while staying deeply curious about emerging technology and the edges of design.",
      photoAlt: "Portrait of LIYAN",
    },
    education: [
      {
        school: "Royal College of Art",
        degree: "MA · Information Experience Design",
        period: "Sep 2023 – Sep 2024",
      },
      {
        school: "Jiangnan University",
        degree: "BA · Fashion & Apparel Design",
        period: "Sep 2019 – Jun 2023",
      },
    ],
    experience: [
      {
        id: "bytedance",
        company: "ByteDance",
        role: "TikTok UG Creative Designer (Contract)",
        period: "Oct 2025 – Present",
        projects: [
          {
            title: "TikTok AI Reskin Platform",
            skills: ["AI Reskin", "Visual Strategy", "Skill Authoring"],
            highlights: [
              "Defined visual rules for the AI reskin platform from the ground up and supported the wheel and QR scan launches for Japan’s Thanksgiving campaign. Production including revisions and QA could drop from seven days to four, a reduction of about 43%.",
              "Platform capabilities: separated shared rules from gameplay-specific settings and defined AI recoloring, visual reference constraints, and staged generation for reuse.",
              "Visual strategy and placement prompts: translated gameplay goals and local market needs into prompts for key visuals and extensions, with shared constraints and placement-specific rules.",
              "Gameplay and component Skills: documented asset requirements and visual acceptance criteria as reusable Skills for future gameplay and component updates.",
              "Pilot results: during the Japan campaign, daily new users increased by 11.13% on Main and 5.97% on Pro, while effective share-click penetration increased by 41% and 39% respectively.",
            ],
          },
          {
            title: "TikTok Incentives | AIGC Asset Workflow",
            skills: ["AIGC Workflows", "Design Tool Development", "Data-driven Iteration"],
            highlights: [
              "Built an AIGC workflow that rotates multiple creatives in a single placement across markets. Korea’s QR Scan Feed Banner PV CTR rose 52%. Brazil’s wheel Feed Banner effective click rate rose 19.91% on Main and 8.17% on Lite.",
              "Generation and iteration: turned character consistency, pose variation, gameplay cues, and placement requirements into prompt templates. Analyzed high-CTR creatives by market and gameplay to guide the next batch.",
              "Asset Review Workbench: built a tool for side-by-side still and motion reviews, scoring, annotations, and converting reviewer feedback into reusable Skills.",
              "Feed Banner Studio: built a batch production tool for managing localized copy, checking layouts across devices, and exporting still and motion assets.",
            ],
          },
          {
            title: "TikTok World Cup Campaign",
            skills: ["Japan Localization", "Gameplay Reskins", "IP Art Direction"],
            highlights: [
              "Designed themed reskins for six core growth mechanics and visuals for 9+ promotions. In the first week, daily new users grew by up to 41.97% compared with the previous period, and retention rose by up to 67.99%.",
              "Localized art direction: drew from Japanese football manga within compliance requirements, pairing stylized 3D-to-2D rendering with expressive IP character poses and faces.",
            ],
          },
          {
            title:
              "TikTok Lite JP/KR offline campaign visuals & AIGC creative exploration",
            skills: ["JP/KR Localization", "IP Extensions", "AIGC Motion"],
            highlights: [
              "Localized IP: extended characters familiar to Japanese and Korean audiences into playful visual assets that reinforced the brand and made incentives more engaging.",
              "AIGC motion: independently packaged animated IP stickers and a Sakura Season concept short using AI image and video tools.",
            ],
          },
        ],
      },
      {
        id: "manwan",
        company: "Manwan Group Co., Ltd.",
        role: "Brand Designer",
        period: "Apr 2024 – Aug 2025",
        projects: [
          {
            title: "MAVA brand social media visual refresh",
            skills: ["Brand Identity", "Cross-platform Templates", "Editorial Layout"],
            highlights: [
              "Average Xiaohongshu likes increased by 126%, and the proportion of breakout posts rose by 22%. WeChat articles maintained an average of 27,000 views.",
              "Cross-platform visual system: independently rebuilt operating templates for Xiaohongshu and other channels, establishing standardized design output to drive conversion.",
              "WeChat long-form layout refresh: restructured editorial layouts, clarified visual flow, and improved reading immersion across long-form content.",
            ],
          },
        ],
      },
    ],
  },
};

export function getAboutPageData(locale: Locale): AboutPageData {
  return aboutPageData[locale];
}

/** @deprecated Use getAboutPageData(locale) instead */
export const aboutProfile = {
  name: `${aboutPageData.zh.profile.name} ${aboutPageData.zh.profile.romanizedName}`,
  role: aboutPageData.zh.profile.role,
  summary: aboutPageData.zh.profile.introduction + aboutPageData.zh.profile.summary,
  photo: aboutAssets.photo,
  photoAlt: aboutPageData.zh.profile.photoAlt,
  resumeHref: aboutAssets.resumeHref,
  resumeDownloadName: aboutAssets.resumeDownloadName,
};

/** @deprecated Use getAboutPageData(locale) instead */
export const aboutEducation = aboutPageData.zh.education;

/** @deprecated Use getAboutPageData(locale) instead */
export const aboutExperience = aboutPageData.zh.experience;
