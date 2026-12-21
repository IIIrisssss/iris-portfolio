"use client";

import { useCaseText } from "./useCaseText";
import Image from "next/image";
import { MaterialDots } from "./MaterialDots";
import { useState } from "react";
import styles from "./MaterialWorkflowCaseStudy.module.css";

// Public workbench posters, in batch order. The captions illustrate the prompt
// structure in plain language without exposing production prompts or documents.
const path = (group: string, id: string) => `/creative/project-06/batches/${group}-${id}.webp`;

export function MaterialBatch() {
  const t = useCaseText();
  const batches = [
    {
      key: "jp-spin",
      market: t("日本", "Japan"),
      game: t("转盘", "Wheel"),
      theme: t("秋日祭 · 保留蓝色转盘", "Autumn festival · Keep the blue wheel"),
      guidance: t("入口与活动页沿用同款蓝白转盘。银杏、栗子和红叶作为小猫的手持道具，传达秋日主题。", "The blue and white wheel matches the campaign page. The cat carries ginkgo leaves, chestnuts and maple leaves to signal autumn."),
      prompts: [
        ["03", t("小猫举起枫叶御守，侧身靠向转盘，让金币沿盘边落下。", "The cat holds a maple charm next to the wheel. Coins tumble along the rim.")],
        ["05", t("小猫在转盘旁拉响礼花，彩带朝盘心散开，露出顶部指针。", "A party popper sends ribbons across the wheel, leaving its pointer clear.")],
        ["06", t("小猫一手抱着樱饼，一手扶住转盘，金币落在底座前。", "The cat holds a rice cake with one paw and steadies the wheel with the other.")],
        ["07", t("小猫手持秋日团扇，另一只爪子伸向盘面，脚边散落枫叶。", "The cat holds an autumn fan and reaches towards the wheel over fallen leaves.")],
        ["08", t("小猫抓着银杏叶跃起，伸手拨动转盘，金币顺着转动方向飞出。", "The cat leaps up with a ginkgo leaf as coins spin away from the wheel.")],
        ["10", t("小猫手拿柿子，扶住身旁的迷你转盘，让金币围在底座旁。", "The cat holds a persimmon beside a miniature wheel surrounded by coins.")],
        ["12", t("两只小猫分站两侧，一只捧着栗子，另一只攀上转盘边缘。", "Two cats flank the wheel. One holds a chestnut and one climbs the rim.")],
        ["13", t("小猫坐在转盘前捧着烤红薯，盘面从身后完整露出。", "The cat sits with a roasted sweet potato. The full wheel is visible behind it.")],
        ["14", t("小猫从转盘上方探出头，手中和头巾上各点缀一片红叶。", "The cat peeks over the wheel with maple leaves on its paw and headband.")],
        ["15", t("转盘居中，两只小猫在两侧欢呼，其中一只举起中奖金币。", "Two cats cheer beside a centred wheel. One holds up the winning coin.")],
      ],
    },
    {
      key: "br-spin",
      market: t("巴西", "Brazil"),
      game: t("转盘", "Wheel"),
      theme: t("摇滚节 · 角色和转盘一起换装", "Rock festival · Restyle the dog and wheel"),
      guidance: t("活动页换上摇滚节主题后，入口同步沿用小狗的摇滚造型和带闪电指针的转盘。话筒、吉他和舞台灯光用于区分场景。", "The rocker outfit and lightning pointer match the campaign page. Microphones, guitars and stage lighting distinguish the scenes."),
      prompts: [
        ["01", t("小狗背起红色电吉他，伸手指向幸运转盘，音符点缀在两侧。", "The dog points to the wheel with a red guitar on its back. Notes float nearby.")],
        ["02", t("戴墨镜的小狗从转盘左侧探身，双手扶住盘沿，露出笑脸。", "A dog in sunglasses leans around the wheel, smiling and holding its rim.")],
        ["03", t("小狗在舞台音箱旁推着转盘，让盘面上的奖品清晰可见。", "The dog pushes the wheel beside a stage speaker, keeping the prizes in view.")],
        ["04", t("爆炸头小狗站在转盘右侧，做出用力拨动大转盘的动作。", "A dog with big curls gives the wheel a vigorous spin from the right.")],
        ["05", t("小狗一手拿着话筒，一手搭在转盘上方，像在揭晓奖品。", "The dog holds a microphone and rests one paw on the wheel to announce the prize.")],
        ["06", t("小狗抓住盘沿用力转动，金币朝两侧飞出，指针保持清晰。", "The dog spins the rim. Coins fly out to either side, keeping the pointer clear.")],
        ["07", t("戴星形眼镜的小狗踩着音箱，指向亮起的幸运转盘。", "In star-shaped glasses, the dog steps onto a speaker and points to the wheel.")],
        ["08", t("小狗在转动的盘面前弹电吉他，金币沿着琴身散开。", "The dog plays electric guitar in front of the wheel. Coins follow the strings.")],
        ["09", t("小狗一脚向前跨出，双手握住转盘，把奖品转向观众。", "The dog steps forward and grips the wheel, turning the prizes to the viewer.")],
        ["10", t("两束舞台灯照亮转盘，小狗站在左侧握住边缘，准备抽奖。", "Two spotlights illuminate the wheel. The dog prepares to spin from the left.")],
      ],
    },
    {
      key: "br-scan",
      market: t("巴西", "Brazil"),
      game: t("扫码", "Scan"),
      theme: t("摇滚节 · 换玩法，保留造型", "Rock festival · Same look, new gesture"),
      guidance: t("扫码场景沿用摇滚节造型，手势转向手机。为避免模型生成不可控的二维码，屏幕预留位置，统一放入固定的扫码图标。", "The rocker outfit stays. The dog gestures towards a phone with a blank screen so a fixed scan icon can be inserted consistently."),
      prompts: [
        ["01", t("小狗跃向观众，一手亮出手机，屏幕正面留空，一手张开迎接金币。", "The dog leaps forward, showing a blank phone screen while reaching for coins.")],
        ["02", t("小狗背着电吉他，把手机举到脸旁，金币从琴身两侧飞起。", "With a guitar on its back, the dog holds a phone by its face as coins fly past.")],
        ["03", t("小狗戴着黑色墨镜，举起手机，另一只手指向屏幕。", "The dog wears sunglasses and points at its raised phone.")],
        ["04", t("小狗坐在音箱上，把手机朝观众举起，电吉他露出琴头。", "The dog sits on an amp with the phone facing the viewer and the guitar behind.")],
        ["05", t("小狗在红色键盘后演奏，空出一只手把手机举过琴身。", "At a red keyboard, the dog lifts its phone over the keys.")],
        ["06", t("小狗一手抱着电吉他，一手把手机推向镜头，屏幕留出图标位置。", "The dog plays guitar and extends a phone with room for the scan icon.")],
        ["07", t("小狗举着手机面向观众，伸手邀请好友扫码，金币环绕身边。", "The dog holds up a phone and invites a friend to scan as coins float nearby.")],
        ["08", t("小狗站在舞台中央举起手机，身旁点缀音符和聚光灯。", "The dog shows the phone at centre stage amid notes and spotlights.")],
        ["09", t("小狗穿上铆钉皮衣，一手拿话筒，一手展示手机，屏幕朝前。", "A dog in a studded jacket displays its phone while holding a microphone.")],
        ["10", t("小狗高举手机跳起，金币跟随动作飞出，避开屏幕中央。", "The dog jumps with its phone held high. Coins stay clear of the screen.")],
      ],
    },
    {
      key: "us-pair",
      market: t("美国", "US"),
      game: t("扫码", "Scan"),
      theme: t("好友扫码 · 双人构图", "Scan with a friend · Two characters"),
      guidance: t("美国版的粉蓝双人角色只有头和手，需要单独的构图规则。两人的视线和手势分别表达邀请与回应，手机正面沿用固定的扫码图标。", "The pink and blue characters have only heads and hands. Eye contact and gestures convey invitation and response. The scan icon stays fixed."),
      prompts: [
        ["01", t("粉色角色在后方挥手，蓝色角色把手机递向镜头。两个头像沿对角线排列。", "Pink waves from behind as Blue presents the phone. The faces sit on a diagonal.")],
        ["02", t("手机居中，粉蓝两个角色分站左右，各伸出一只手点赞。", "The phone sits between the characters as both give a thumbs-up.")],
        ["03", t("粉色角色亮出手机，戴耳机的蓝色角色在右上方举起双拳庆祝。", "Pink shows the phone while Blue cheers in headphones at the top right.")],
        ["04", t("两个角色各举一部手机，相向靠近，手机背面朝向观众，紫色券从两侧飘过。", "The two characters turn towards one another with phones and purple vouchers.")],
        ["05", t("粉色角色在左上方展示手机，蓝色角色在右下方竖起双拇指。", "Pink holds a phone at the top left. Blue gives a thumbs-up at the bottom right.")],
        ["06", t("两个头像靠近，粉色角色举起手机，蓝色角色拿着气球，彩带从下方绕过。", "The two faces lean together with a phone, a balloon and ribbons beneath them.")],
        ["07", t("两个角色吹着派对喇叭，在两张脸之间举起手机，票券飘在画面外围。", "Both blow party horns with a phone between them and tickets around the edges.")],
        ["08", t("蓝色角色双手托住手机，粉色角色拿放大镜凑近屏幕。", "Blue holds the phone in both hands. Pink leans in with a magnifying glass.")],
        ["09", t("粉色角色将手机举过头顶，蓝色角色在右下方打开装着优惠券的礼盒。", "Pink lifts the phone high as Blue opens a gift box full of vouchers.")],
        ["10", t("两人戴上派对帽，粉色角色展示手机，蓝色角色双手拢在嘴边欢呼。", "Both wear party hats. Pink shows the phone as Blue calls out.")],
      ],
    },
    {
      key: "us-gift",
      market: t("美国", "US"),
      game: t("砍价", "Bargain"),
      theme: t("砍价 3.0 · 复用粉色礼盒", "Bargain 3.0 · Reuse the pink gift box"),
      guidance: t("夏季的墨镜和秋季的毛衣共用同款粉色礼盒。复用礼盒造型、材质与高光，只替换商品和少量配饰，有助于稳定整批画面的质感。", "Summer sunglasses and autumn knits share a box with the same shape, material and highlights. Only the products and small accessories change."),
      prompts: [
        ["05", t("掀起带蝴蝶结的盒盖，露出手机和白色耳机盒，优惠券斜靠在盒沿。", "Lift the bow-topped lid to show a phone and earbuds with a voucher at the rim.")],
        ["06", t("米色针织衫装进粉色礼盒，棕色围巾搭在右侧，保留清晰的织物纹理。", "A cream knit and a brown scarf sit inside the pink box with visible fabric texture.")],
        ["07", t("将毛衣、围巾和蜡烛放在敞开的礼盒里，盒子两侧点缀少量秋叶。", "Arrange a sweater, scarf and candle inside the open box with autumn leaves.")],
        ["08", t("白色运动鞋与浅粉手袋错落摆放，露出提手和鞋带，盒盖向上悬起。", "Layer white trainers and a pink bag beneath a floating lid. Keep the handles and laces visible.")],
        ["09", t("红白运动鞋从礼盒左侧探出，黄色镜片的墨镜搭在右侧盒沿。", "Red and white trainers peek out on the left with yellow sunglasses on the right.")],
        ["10", t("白色耳机与购物袋一高一低，咖啡杯靠前，金币放在礼盒侧边。", "Stagger white earbuds and a shopping bag behind a cup and gold coins.")],
        ["11", t("合上礼盒，突出蝴蝶结，在左右两边放置好友头像图标。", "Close the lid to feature its bow. Place a friend icon on each side.")],
        ["12", t("让闭合的礼盒微微倾斜，两个好友图标分居两侧，用弧线围绕礼盒。", "Tilt the closed box slightly and curve two friend icons around it.")],
        ["13", t("一双手在礼盒上方比心，礼券和金币沿礼盒下缘排开。", "Make a heart with two hands over the products and scatter vouchers and coins.")],
        ["15", t("将金色打蛋器和浅色收纳罐放进礼盒，盖子向右上方打开。", "Pack a gold whisk and a pale storage jar. Tilt the lid towards the top right.")],
      ],
    },
  ] as const;

  const [batchIndex, setBatchIndex] = useState(0);
  const [selection, setSelection] = useState(0);
  const batch = batches[batchIndex];
  const [id, prompt] = batch.prompts[selection];

  return (
    <div className={styles.batch}>
      <div className={styles.examples}>
        <div className={styles.choices} role="group" aria-label={t("切换素材批次", "Choose an asset batch")}>
          {batches.map(({ key, market, game }, index) => (
            <button type="button" key={key} aria-pressed={index === batchIndex}
              aria-label={market + " · " + game}
              onClick={() => { setBatchIndex(index); setSelection(0); }}>
              <span>{market}</span><span className={styles.separator}> · </span>{game}
            </button>
          ))}
        </div>
        <div className={styles.batchInfo}>
          {batches.map(({ key, theme, prompts, guidance }, index) => (
            <div key={key} aria-hidden={index !== batchIndex}>
              <h3>{theme}<span>{t("Feed Banner · 选例", "Feed Banner ·")} {prompts.length} {t("款", "examples")}</span></h3>
              <p>{guidance}</p>
            </div>
          ))}
        </div>
        <div className={styles.grid} role="group" aria-label={t("选择素材查看提示词示例", "Choose an asset to see its prompt")}>
          {batch.prompts.map(([number, description], i) => (
            <button key={batch.key + number} type="button" aria-pressed={selection === i}
              aria-label={t(`查看第 ${i + 1} 款提示词，${description}`, `Prompt ${i + 1}. ${description}`)} onClick={() => setSelection(i)}>
              <Image src={path(batch.key, number)} alt="" width={450} height={380} unoptimized />
            </button>
          ))}
        </div>
      </div>
      <figure className={styles.selected} aria-live="polite" aria-atomic="true">
        <div className={styles.previewStage}>
          <MaterialDots />
          <div className={`${styles.guide} ${styles.previewFrame}`}>
            <Image key={batch.key + id} src={path(batch.key, id)} alt={[batch.market, batch.game, batch.theme].join(" · ")}
              width={450} height={380} unoptimized />
          </div>
        </div>
        <figcaption>
          <div>{t("Prompt 示例 · 简写", "Prompt excerpt")}<span>{String(selection + 1).padStart(2, "0")} / {batch.prompts.length}</span></div>
          <p key={batch.key + id}>{prompt}</p>
        </figcaption>
      </figure>
    </div>
  );
}
