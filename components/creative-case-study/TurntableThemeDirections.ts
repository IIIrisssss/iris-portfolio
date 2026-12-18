export function themeDirections(theme: string) {
  const subject = theme.trim();
  if (!subject) return [];

  if (subject === "万圣节" || subject === "巴西万圣节") {
    return [
      { name: "南瓜派对", detail: "橙色＋暖金｜南瓜转盘｜派对围裙与小礼帽" },
      { name: "甜蜜夜宴", detail: "莓红＋奶白｜糖霜转盘｜糖果色背带装" },
      { name: "蛛网奇趣", detail: "深紫＋荧光绿｜蛛网圆盘｜紫绿连帽披肩" },
      { name: "月夜蝙蝠", detail: "午夜蓝＋银白｜弯月转盘｜深蓝星纹斗篷" },
    ];
  }

  return [
    { name: `${subject} · 彩色派对`, detail: "珊瑚橙＋天蓝｜彩带环形舞台｜拼色夹克" },
    { name: `${subject} · 手作礼物`, detail: "莓红＋奶白｜礼盒转盘｜帆布围裙" },
    { name: `${subject} · 星光夜游`, detail: "深蓝＋银白｜星轨圆盘｜星纹斗篷" },
    { name: `${subject} · 纸艺乐园`, detail: "青绿＋暖黄｜折纸花轮｜纸艺背心" },
  ];
}
