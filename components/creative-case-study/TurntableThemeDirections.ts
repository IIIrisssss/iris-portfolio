export function themeDirections(theme: string) {
  const subject = theme.trim();
  if (!subject) return [];

  if (subject === "万圣节" || subject === "巴西万圣节") {
    return [
      { name: "南瓜派对", detail: "赤红＋暗黑＋金橙｜南瓜圆盘＋糖果＋提灯｜原图礼帽马甲披风套装" },
      { name: "甜蜜夜宴", detail: "赤红＋暗黑＋金橙｜糖果圆盒＋棒棒糖＋幽灵饼干｜原图礼帽马甲披风套装" },
      { name: "蛛网奇趣", detail: "赤红＋暗黑＋金橙｜蛛网转盘＋蜘蛛＋蜡烛｜原图礼帽马甲披风套装" },
      { name: "月夜蝙蝠", detail: "赤红＋暗黑＋金橙｜满月水晶球＋蝙蝠＋枯枝｜原图礼帽马甲披风套装" },
    ];
  }

  return [
    { name: `${subject} · 彩色派对`, detail: "珊瑚橙＋天蓝｜彩带环形舞台｜拼色夹克" },
    { name: `${subject} · 手作礼物`, detail: "莓红＋奶白｜礼盒转盘｜帆布围裙" },
    { name: `${subject} · 星光夜游`, detail: "深蓝＋银白｜星轨圆盘｜星纹斗篷" },
    { name: `${subject} · 纸艺乐园`, detail: "青绿＋暖黄｜折纸花轮｜纸艺背心" },
  ];
}
