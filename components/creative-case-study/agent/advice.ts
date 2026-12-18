import type { Country } from "../TurntableSchema";
import { profiles,type Market } from "./catalog";

export type Story = {
  title:string; test:RegExp; image:"beach"|"festival"|"spring"|"moon"|"winter"|"autumn";
  palette:string[]; idea:string; avoid:string; why:string;
};

export const stories:Record<Country,Story[]>={
 BR:[
   {title:"盛夏圣诞节",test:/圣诞|christmas|natal|雪人/i,image:"beach",palette:["#17685a","#ea5339","#ffb255","#ffdfba"],
    idea:"海边落日、棕榈树灯串、红绿包装的礼物",avoid:"把厚积雪、毛绒冬衣和雪松林当作当地街景的默认背景",
    why:"巴西的十二月在南半球夏季。保留圣诞节的红绿与礼物符号，用夏日光线让场景更贴近当地生活。"},
   {title:"狂欢节街区",test:/狂欢|carnaval|carnival|桑巴/i,image:"festival",palette:["#7f36bd","#ff5479","#ffcc53","#fff0ba"],
    idea:"街角乐队、撞色彩带、鼓点节奏的几何纹样",avoid:"让羽毛和纸屑盖住奖励，或把某个街区的风格当成全国统一形象",
    why:"从一个街区的音乐和游行取景。把节奏转成重复图形，小尺寸的活动入口也会更好读。"},
   {title:"六月乡村节",test:/六月|丰收|junin/i,image:"autumn",palette:["#235589","#d65432","#f6b941","#ffedc1"],
    idea:"格纹野餐布、彩旗、玉米点心和木质摊位",avoid:"用嘉年华羽饰替代乡村市集，或让篝火遮挡领奖按钮",
    why:"把游园摊位做成视觉中心，用格纹和彩旗连接入口、任务页和领奖页。"},
 ],
 JP:[
   {title:"新年初日出",test:/新年|正月|能剧|元旦|初日|new year/i,image:"moon",palette:["#a42f24","#f15133","#fac16a","#fff1d5"],
    idea:"初日出、松枝、红白绳结和暖金云纹",avoid:"把生肖、圣诞装饰和夏祭烟花一股脑放进同一张画面",
    why:"可以用初日出传达开年感，让红白绳结只出现在关键边缘，为奖励数字留下干净底色。"},
   {title:"春日花见",test:/樱|花见|春|sakura|hanami/i,image:"spring",palette:["#89394f","#ec8b9d","#ffc7bf","#fff3e9"],
    idea:"樱花倒影、野餐垫和轻薄的花瓣层次",avoid:"给所有城市写同一花期，或用浅粉小字叠在花瓣上",
    why:"花期和地域有关。用花见意象表达春日，不在主视觉中写死日期。"},
   {title:"夏夜花火大会",test:/夏|烟花|花火|祭典/i,image:"festival",palette:["#1c2c68","#535dd4","#ff8157","#ffe2a0"],
    idea:"深蓝夜空、远景花火、河岸灯笼和扇面",avoid:"把花火爆点放在积分数字和操作区背后",
    why:"远景用花火定调，近景用摊位灯光引导目光，让按钮保持最强的明暗反差。"},
 ],
 KR:[
   {title:"秋夕月夜",test:/秋夕|中秋|满月|chuseok/i,image:"moon",palette:["#253d72","#776ab3","#edb867","#f9ecd4"],
    idea:"满月、松饼、窗格与包袱布纹理",avoid:"直接套用其他地区的中秋文案、月饼盒和节庆角色",
    why:"用一家人分享松饼的情境表现团聚。日期、活动称呼和当地文案需要在上线前核实。"},
   {title:"首尔春日野餐",test:/春|樱|野餐|首尔|汉江/i,image:"spring",palette:["#314e62","#66a591","#f597a8","#ffefe2"],
    idea:"河畔步道、折叠野餐桌、淡粉树冠",avoid:"把景点标志或商家招牌当成默认素材，或让装饰抢走小屏标题空间",
    why:"用河边野餐的生活场景展开，比堆叠地标更容易给角色留出互动空间。"},
   {title:"新年福袋",test:/新年|春节|岁首|설날/i,image:"winter",palette:["#622a53","#cd4964","#84baba","#f9dfb4"],
    idea:"福袋、织物拼色、柔和窗光与年糕汤",avoid:"把公历跨年和农历新年混成同一套日期及称呼",
    why:"先确定活动指的是哪一种新年，再把织物配色用在任务卡和奖励弹窗。"},
 ],
 US:[
   {title:"万圣夜寻宝",test:/万圣|南瓜|halloween/i,image:"autumn",palette:["#302150","#653d88","#fb8735","#ffdb8e"],
    idea:"门廊南瓜灯、糖果袋、紫色夜空和纸剪影",avoid:"写实惊吓画面或把糖果画成用户实际能领到的奖品",
    why:"从寻宝小游戏切入，用暖光引导视线。装饰与实际奖励要分清，避免产生错误预期。"},
   {title:"冬日假期",test:/圣诞|冬|假期|christmas|holiday/i,image:"winter",palette:["#144b56","#33978b","#ca434b","#f7e7c4"],
    idea:"暖光橱窗、礼物丝带、纸星星与深绿枝条",avoid:"默认所有地区都下雪，或把单一节庆当作所有人的假期",
    why:"美国各地气候不同。面向全国时，用灯光和包装表达假期气氛，雪景可以按地区选择。"},
   {title:"夏日游园会",test:/夏|游园|露营|summer/i,image:"beach",palette:["#1a547a","#e25542","#ffc860","#fff1cc"],
    idea:"柠檬汽水、条纹遮阳棚和日落游乐场",avoid:"擅用球队标志，或让背景招牌看起来像可以点击的按钮",
    why:"把游乐场里的小游戏变成互动线索，用场景边缘的条纹带出夏日感。"},
 ]
};
export function advise(market:Market,subject:string){
 const {country,gameplay,label}=profiles[market];
 const options=stories[country];
 const match=options.find(x=>x.test.test(subject));
 const christmas=/圣诞|natal|christmas/i.test(subject);
 const snow=/下雪|雪地|冰雪|雪景|雪人|大雪|雪花|飘雪|白雪|严冬|冬装/i.test(subject);
 const avoidSnow=/(不要|避免|去掉|无|没有|不下|不加|不用).{0,4}雪/.test(subject);
 const scan=gameplay==="scan_code_support";
 const story=match??options[0];
 const generic=!match;
 const risk=country==="BR" && christmas && snow && !avoidSnow;
 const title=generic?subject:story.title;
 const why=generic?"「"+subject+"」没有匹配到本地节日模板。先保留主题，以下建议只针对画面布局与目标语言。":story.why;
 const idea=generic ? ({JP:"保留日文短标题的留白，用前后景区分主题和奖励",BR:"为葡语标题保留换行位置，用自然光和清晰轮廓突出激励物",US:"为英文动词留出空间，把操作区与装饰标语分开",KR:"保留韩文完整词组，给长标题预留两行空间"})[country] : story.idea;
 const avoid=generic?"未经核实的当地节日日期、固定气候或文化符号":story.avoid;
 const layout=scan?"二维码四周保留完整净空，角色手势朝向扫码区域，扫码操作和邀请奖励分区呈现。":"让指针与奖区保持清晰，角色站在盘面外侧，主按钮和剩余次数分别留位。";
 const prompt=[label+" · "+title, "画面元素选用"+idea+"。",layout,"避免"+avoid+"。"].join("\n");
 return {story,why,idea,avoid,layout,prompt,title,risk,generic};
}
