import type { Locale } from "@/components/LanguageProvider";

export type AboutProject = {
  title: string;
  highlights: string[];
};

export type AboutExperience = {
  id: string;
  company: string;
  role: string;
  period: string;
  skills: string[];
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
  resumeHref: "/about/resume.pdf?v=1224",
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
        skills: ["跨市场视觉策略", "本地化设计", "AI 视觉工作流", "设计工具开发", "Skill 编写", "数据驱动迭代"],
        projects: [
          {
            title: "TikTok 激励玩法 AI 换肤平台",
            highlights: [
              "从 0 到 1 设计视觉规则，与研发定义跨玩法通用约束、玩法专属配置、AI 改色、视觉参考与分步生成能力，并将点位 Prompt、组件要求和验收规则整理为可复用的 Skill。",
              "支持日本感恩祭转盘与扫码玩法上线。含改稿与走查的制作周期可从 7 天缩短至 4 天，耗时减少约 43%。活动期间 Main 和 Pro 的 DNU 分别提升 11.13% 和 5.97%，有效分享点击渗透率分别提升 41% 和 39%。",
            ],
          },
          {
            title: "TikTok 激励智能素材｜AIGC 生产工作流",
            highlights: [
              "将角色一致性、动作变化、玩法识别和投放入口要求沉淀为提示词模板，为同一入口批量生成和轮换素材，并用高 CTR 创意的视觉共性指导下一轮生成。",
              "设计并搭建素材评审工作台与 Feed Banner Studio，支持静态与动效对比、评分标注、将评审反馈转为 Skill，以及多市场文案管理、跨设备版式检查和批量导出。",
              "上线后，韩国扫码 Feed Banner PV CTR 提升 52%。巴西转盘 Feed Banner 触点有效点击率 Main 提升 19.91%，Lite 提升 8.17%。",
            ],
          },
          {
            title:
              "TikTok World Cup Campaign（负责 9+ Promotion 设计，6+ 玩法设计）",
            highlights: [
              "视觉本地化定调：汲取日本热血足球漫画内核，结合 3D 转 2D 艺术化渲染技术与激励 IP 角色设计，打造极具张力的本土差异化视觉。",
              "核心玩法换肤与落地：负责 6 大核心增长玩法的换肤设计，精细打磨日文排版；与 RD/QA 团队完成前端多端适配，保障高保真上线。",
              "首周表现：核心玩法 DNU 最高环比提升 41.97%，留存最高提升 67.99%。",
            ],
          },
          {
            title: "TikTok Lite 日韩本地化推视觉与 AIGC 创意探索",
            highlights: [
              "日韩本地化地推模板：针对日韩线下拉新需求，设计标准化模板，梳理统一品牌视觉规范。",
              "探索 IP 的 AIGC 动态表达边界：应用 AI 生图与前沿视频生成工具，独立完成 IP 动态表情包及「樱花季」概念短视频的设计包装。",
            ],
          },
        ],
      },
      {
        id: "manwan",
        company: "漫玩集团有限公司",
        role: "品牌设计师",
        period: "2024.4-2025.8",
        skills: ["品牌视觉", "新媒体运营", "版式系统"],
        projects: [
          {
            title: "MAVA 漫玩品牌新媒体视觉升级",
            highlights: [
              "全平台运营视觉体系标准化：独立主导小红书等多平台的运营模板视觉重构，建立规范化设计输出规范，驱动流量转化。",
              "优化公众号版式与阅读体验：重构长图文阵地版式，重新梳理图文视觉动线，优化用户的阅读沉浸感。",
              "小红书账号平均点赞量提升 126%，爆款笔记产出比例提升 22%；微信公众号平均浏览量稳定在 2.7 万。",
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
        skills: ["Cross-market Visual Strategy", "Localization", "AI Visual Workflows", "Design Tool Development", "Skill Authoring", "Data-driven Iteration"],
        projects: [
          {
            title: "TikTok AI Reskin Platform",
            highlights: [
              "Designed visual rules from the ground up and worked with engineering to define shared and gameplay-specific constraints, AI recoloring, visual references, and staged generation. Documented placement prompts, component requirements, and review criteria as reusable Skills.",
              "Supported the wheel and QR scan launches for Japan’s Thanksgiving campaign. Production including revisions and QA could drop from seven days to four, a reduction of about 43%. During the campaign, daily new users increased by 11.13% on Main and 5.97% on Pro, while effective share-click penetration increased by 41% and 39% respectively.",
            ],
          },
          {
            title: "TikTok Incentives | AIGC Asset Workflow",
            highlights: [
              "Turned character consistency, pose variation, gameplay cues, and placement requirements into prompt templates for batch generation and creative rotation. Used visual patterns from high-CTR assets to guide subsequent iterations.",
              "Designed and built the Asset Review Workbench and Feed Banner Studio for side-by-side still and motion reviews, scoring, annotations, converting feedback into reusable Skills, localized copy management, device checks, and batch export.",
              "After launch, Korea’s QR scan Feed Banner PV CTR increased by 52%. Brazil’s wheel Feed Banner effective click rate increased by 19.91% on Main and 8.17% on Lite.",
            ],
          },
          {
            title:
              "TikTok World Cup Campaign (9+ promotion designs, 6+ gameplay designs)",
            highlights: [
              "Visual localization direction: drew from Japanese sports-manga energy, combined 3D-to-2D art direction with incentive IP character design to build high-impact, locally differentiated visuals.",
              "Core gameplay reskin & launch: led reskin design for six growth playbooks, refined Japanese typography, and partnered with RD/QA for multi-platform front-end adaptation to ensure high-fidelity release.",
              "First-week results: daily new users rose by up to 41.97% compared with the previous period, and retention rose by up to 67.99% across core gameplay experiences.",
            ],
          },
          {
            title:
              "TikTok Lite JP/KR offline campaign visuals & AIGC creative exploration",
            highlights: [
              "JP/KR offline acquisition templates: designed standardized templates for on-the-ground user acquisition and unified brand visual guidelines.",
              "Exploring AIGC motion for IP: used AI image and video tools to independently deliver IP sticker packs and a Sakura Season concept short-form video package.",
            ],
          },
        ],
      },
      {
        id: "manwan",
        company: "Manwan Group Co., Ltd.",
        role: "Brand Designer",
        period: "Apr 2024 – Aug 2025",
        skills: ["Brand Visual", "Social Media", "Layout Systems"],
        projects: [
          {
            title: "MAVA brand social media visual refresh",
            highlights: [
              "Cross-platform visual system: independently rebuilt operating templates for Xiaohongshu and other channels, establishing standardized design output to drive conversion.",
              "WeChat long-form layout refresh: restructured editorial layouts, clarified visual flow, and improved reading immersion across long-form content.",
              "Average Xiaohongshu likes increased by 126%, and the proportion of breakout posts rose by 22%. WeChat articles maintained an average of 27,000 views.",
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
