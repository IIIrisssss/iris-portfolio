"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./MaterialWorkflowCaseStudy.module.css";

// Public workbench posters, in batch order. The captions illustrate the prompt
// structure in plain language without exposing production prompts or documents.
const batches = [
  {
    key: "jp-spin",
    label: "日本 · 转盘",
    theme: "秋日祭 · 保留蓝色转盘",
    guidance: "入口与活动页沿用同款蓝白转盘。银杏、栗子和红叶作为小猫的手持道具，传达秋日主题。",
    prompts: [
      ["03", "小猫举起枫叶御守，侧身靠向转盘，让金币沿盘边落下。"],
      ["05", "小猫在转盘旁拉响礼花，彩带朝盘心散开，露出顶部指针。"],
      ["06", "小猫一手抱着樱饼，一手扶住转盘，金币落在底座前。"],
      ["07", "小猫手持秋日团扇，另一只爪子伸向盘面，脚边散落枫叶。"],
      ["08", "小猫抓着银杏叶跃起，伸手拨动转盘，金币顺着转动方向飞出。"],
      ["10", "小猫手拿柿子，扶住身旁的迷你转盘，让金币围在底座旁。"],
      ["12", "两只小猫分站两侧，一只捧着栗子，另一只攀上转盘边缘。"],
      ["13", "小猫坐在转盘前捧着烤红薯，盘面从身后完整露出。"],
      ["14", "小猫从转盘上方探出头，手中和头巾上各点缀一片红叶。"],
      ["15", "转盘居中，两只小猫在两侧欢呼，其中一只举起中奖金币。"],
    ],
  },
  {
    key: "br-spin",
    label: "巴西 · 转盘",
    theme: "摇滚节 · 角色和转盘一起换装",
    guidance: "活动页换上摇滚节主题后，入口同步沿用小狗的摇滚造型和带闪电指针的转盘。话筒、吉他和舞台灯光用于区分场景。",
    prompts: [
      ["01", "小狗背起红色电吉他，伸手指向幸运转盘，音符点缀在两侧。"],
      ["02", "戴墨镜的小狗从转盘左侧探身，双手扶住盘沿，露出笑脸。"],
      ["03", "小狗在舞台音箱旁推着转盘，让盘面上的奖品清晰可见。"],
      ["04", "爆炸头小狗站在转盘右侧，做出用力拨动大转盘的动作。"],
      ["05", "小狗一手拿着话筒，一手搭在转盘上方，像在揭晓奖品。"],
      ["06", "小狗抓住盘沿用力转动，金币朝两侧飞出，指针保持清晰。"],
      ["07", "戴星形眼镜的小狗踩着音箱，指向亮起的幸运转盘。"],
      ["08", "小狗在转动的盘面前弹电吉他，金币沿着琴身散开。"],
      ["09", "小狗一脚向前跨出，双手握住转盘，把奖品转向观众。"],
      ["10", "两束舞台灯照亮转盘，小狗站在左侧握住边缘，准备抽奖。"],
    ],
  },
  {
    key: "br-scan",
    label: "巴西 · 扫码",
    theme: "摇滚节 · 换玩法，保留造型",
    guidance: "扫码场景沿用摇滚节造型，手势转向手机。为避免模型生成不可控的二维码，屏幕预留位置，统一放入固定的扫码图标。",
    prompts: [
      ["01", "小狗跃向观众，一手亮出手机，屏幕正面留空，一手张开迎接金币。"],
      ["02", "小狗背着电吉他，把手机举到脸旁，金币从琴身两侧飞起。"],
      ["03", "小狗戴着黑色墨镜，举起手机，另一只手指向屏幕。"],
      ["04", "小狗坐在音箱上，把手机朝观众举起，电吉他露出琴头。"],
      ["05", "小狗在红色键盘后演奏，空出一只手把手机举过琴身。"],
      ["06", "小狗一手抱着电吉他，一手把手机推向镜头，屏幕留出图标位置。"],
      ["07", "小狗举着手机面向观众，伸手邀请好友扫码，金币环绕身边。"],
      ["08", "小狗站在舞台中央举起手机，身旁点缀音符和聚光灯。"],
      ["09", "小狗穿上铆钉皮衣，一手拿话筒，一手展示手机，屏幕朝前。"],
      ["10", "小狗高举手机跳起，金币跟随动作飞出，避开屏幕中央。"],
    ],
  },
  {
    key: "us-pair",
    label: "美国 · 扫码",
    theme: "好友扫码 · 双人构图",
    guidance: "美国版的粉蓝双人角色只有头和手，需要单独的构图规则。两人的视线和手势分别表达邀请与回应，手机正面沿用固定的扫码图标。",
    prompts: [
      ["01", "粉色角色在后方挥手，蓝色角色把手机递向镜头。两个头像沿对角线排列。"],
      ["02", "手机居中，粉蓝两个角色分站左右，各伸出一只手点赞。"],
      ["03", "粉色角色亮出手机，戴耳机的蓝色角色在右上方举起双拳庆祝。"],
      ["04", "两个角色各举一部手机，相向靠近，手机背面朝向观众，紫色券从两侧飘过。"],
      ["05", "粉色角色在左上方展示手机，蓝色角色在右下方竖起双拇指。"],
      ["06", "两个头像靠近，粉色角色举起手机，蓝色角色拿着气球，彩带从下方绕过。"],
      ["07", "两个角色吹着派对喇叭，在两张脸之间举起手机，票券飘在画面外围。"],
      ["08", "蓝色角色双手托住手机，粉色角色拿放大镜凑近屏幕。"],
      ["09", "粉色角色将手机举过头顶，蓝色角色在右下方打开装着优惠券的礼盒。"],
      ["10", "两人戴上派对帽，粉色角色展示手机，蓝色角色双手拢在嘴边欢呼。"],
    ],
  },
  {
    key: "us-gift",
    label: "美国 · 砍价",
    theme: "砍价 3.0 · 复用粉色礼盒",
    guidance: "夏季的墨镜和秋季的毛衣共用同款粉色礼盒。复用礼盒造型、材质与高光，只替换商品和少量配饰，有助于稳定整批画面的质感。",
    prompts: [
      ["05", "掀起带蝴蝶结的盒盖，露出手机和白色耳机盒，优惠券斜靠在盒沿。"],
      ["06", "米色针织衫装进粉色礼盒，棕色围巾搭在右侧，保留清晰的织物纹理。"],
      ["07", "将毛衣、围巾和蜡烛放在敞开的礼盒里，盒子两侧点缀少量秋叶。"],
      ["08", "白色运动鞋与浅粉手袋错落摆放，露出提手和鞋带，盒盖向上悬起。"],
      ["09", "红白运动鞋从礼盒左侧探出，黄色镜片的墨镜搭在右侧盒沿。"],
      ["10", "白色耳机与购物袋一高一低，咖啡杯靠前，金币放在礼盒侧边。"],
      ["11", "合上礼盒，突出蝴蝶结，在左右两边放置好友头像图标。"],
      ["12", "让闭合的礼盒微微倾斜，两个好友图标分居两侧，用弧线围绕礼盒。"],
      ["13", "一双手在礼盒上方比心，礼券和金币沿礼盒下缘排开。"],
      ["15", "将金色打蛋器和浅色收纳罐放进礼盒，盖子向右上方打开。"],
    ],
  },
] as const;

const path = (group: string, id: string) => `/creative/project-06/batches/${group}-${id}.webp`;

export function MaterialBatch() {
  const [batchIndex, setBatchIndex] = useState(0);
  const [selection, setSelection] = useState(0);
  const batch = batches[batchIndex];
  const [id, prompt] = batch.prompts[selection];

  return (
    <div className={styles.batch}>
      <div className={`${styles.choices} ${styles.markets}`} role="group" aria-label="切换素材批次">
        {batches.map(({ key, label }, index) => (
          <button type="button" key={key} aria-pressed={index === batchIndex}
            onClick={() => { setBatchIndex(index); setSelection(0); }}>
            {label}
          </button>
        ))}
      </div>
      <div className={styles.sheet}>
        <div className={styles.examples}>
          <h3>{batch.theme}<span>Feed Banner · 选例 {batch.prompts.length} 款</span></h3>
          <p>{batch.guidance}</p>
          <div className={styles.grid} role="group" aria-label="选择素材查看提示词示例">
            {batch.prompts.map(([number, description], i) => (
              <button key={batch.key + number} type="button" aria-pressed={selection === i}
                aria-label={`查看第 ${i + 1} 款提示词，${description}`} onClick={() => setSelection(i)}>
                <Image src={path(batch.key, number)} alt="" width={450} height={380} unoptimized />
              </button>
            ))}
          </div>
        </div>
        <figure className={styles.selected} aria-live="polite" aria-atomic="true">
          <Image key={batch.key + id} src={path(batch.key, id)} alt={batch.label + " · " + batch.theme}
            width={450} height={380} unoptimized />
          <figcaption>
            <div>Prompt 示例 · 简写<span>{String(selection + 1).padStart(2, "0")} / {batch.prompts.length}</span></div>
            <p>{prompt}</p>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
