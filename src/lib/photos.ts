// 站上照片的單一登記處：檔案、尺寸、替代文字、說明、出處都在這裡，頁面只引用 id。
// 收錄條件：①圖裡真的是無人機足球（一般空拍機照片不收）②授權明確、可商用
// ③畫面上認不出姓名（選手球衣背面的名字、看板上的聯絡人都要裁掉，站規鐵則 2）。
// 臺中市政府的照片依「政府網站資料開放宣告」使用，須標出處：https://www.taichung.gov.tw/13599/post
export interface Photo {
  /** 由大到小的寬度，檔名為 /images/photos/<file>-<寬>.webp */
  file: string;
  widths: number[];
  w: number;
  h: number;
  alt: string;
  caption: string;
  credit: string;
  source: string;
}

const TAICHUNG = '臺中市政府';
const WUQI_2025 = 'https://www.taichung.gov.tw/3170230/post';
const WUQI_2026 = 'https://www.taichung.gov.tw/8868/8872/9962/3409474';
const SKYCUP_2025 = 'https://www.taichung.gov.tw/8868/8872/9962/2958868';

export const PHOTOS = {
  goalWide: {
    file: 'goal-pass-wide', widths: [1920, 1200], w: 1920, h: 879,
    alt: '無人機足球比賽中，一台藍色球機正穿過亮著紫光的球門環，網籠裡還有四台球機在飛，右邊是對面的白色球門環',
    caption: '2025 年梧棲區長盃', credit: TAICHUNG, source: WUQI_2025,
  },
  goalTall: {
    file: 'goal-pass-tall', widths: [900], w: 900, h: 901,
    alt: '一台藍色球機正穿過亮著紫光的球門環，右下方另一台球機在網籠裡飛行',
    caption: '2025 年梧棲區長盃', credit: TAICHUNG, source: WUQI_2025,
  },
  judges: {
    file: 'judges-scoring', widths: [1100, 640], w: 1100, h: 825,
    alt: '三位穿螢光背心的裁判站在充氣網籠外看球，前方記錄臺的筆電顯示 00 比 00',
    caption: '2026 年梧棲區長盃，裁判與記錄臺', credit: TAICHUNG, source: WUQI_2026,
  },
  balls: {
    file: 'ball-drones', widths: [1600, 800], w: 1600, h: 1153,
    alt: '桌上兩台無人機足球球機，一大一小，四軸機身都包在白色球形護殼裡，旁邊是印著 STRIKER 的粉紅與綠色布條',
    caption: '兩種尺寸的球機，布條用來標示前鋒', credit: 'A7N8X（CC0）',
    source: 'https://commons.wikimedia.org/wiki/File:Drone_soccer_in_diverse_taglie.jpg',
  },
  arena: {
    file: 'arena-skycup', widths: [1039, 720], w: 1039, h: 841,
    alt: '體育館裡的無人機足球場，黑框網籠裡吊著兩個綠光球門環，藍色地墊的起飛區停著三台球機，穿綠背心的選手站在場邊',
    caption: '2025 年天穹盃中區賽，弘光科技大學', credit: TAICHUNG, source: SKYCUP_2025,
  },
  gear: {
    file: 'gear-check', widths: [1030, 640], w: 1030, h: 608,
    alt: '賽前檢錄桌，三位裁判背對鏡頭檢查紅、綠、白三台球機，選手拿著遙控器在對面等候',
    caption: '2026 年梧棲區長盃，賽前檢錄', credit: TAICHUNG, source: WUQI_2026,
  },
  match: {
    file: 'arena-match', widths: [1748, 900], w: 1748, h: 1152,
    alt: '大型網籠裡進行中的無人機足球比賽，兩個白色球門環懸在空中，五六台球機聚在環附近，選手站在綠色場地另一端',
    caption: '義大利波隆那的無人機足球場', credit: 'A7N8X（CC0）',
    source: 'https://commons.wikimedia.org/wiki/File:Drone_soccer_in_azione_sul_campo.jpg',
  },
  checkIn: {
    file: 'team-check-in', widths: [1080, 640], w: 1080, h: 640,
    alt: '參賽隊伍在大廳的報到桌前排隊，工作人員核對名單，旁邊立著主辦協會的旗幟',
    caption: '2025 年天穹盃中區賽，隊伍報到檢錄', credit: TAICHUNG, source: SKYCUP_2025,
  },
  hall: {
    file: 'wuqi-2026-hall', widths: [1400, 700], w: 1400, h: 664,
    alt: '活動中心裡坐滿參賽隊伍、裁判與觀眾，後方架著兩座充氣網籠比賽場',
    caption: '2026 年梧棲區長盃，參賽隊伍與裁判', credit: TAICHUNG, source: WUQI_2026,
  },
  rings: {
    file: 'rings-both-ends', widths: [1400, 700], w: 1400, h: 590,
    alt: '網籠兩端各懸著一個球門環，左邊亮藍光、右邊亮粉紅光，三台紅色球機在中間飛行',
    caption: '2025 年梧棲區長盃，兩隊的球門環', credit: TAICHUNG, source: WUQI_2025,
  },
  timer: {
    file: 'judges-timer', widths: [1400, 700], w: 1400, h: 655,
    alt: '裁判與記錄人員坐在網籠外抬頭看球，桌邊的計時器顯示 02:00',
    caption: '2025 年梧棲區長盃，裁判席與計時器', credit: TAICHUNG, source: WUQI_2025,
  },
  national: {
    file: 'national-team-demo', widths: [1400, 700], w: 1400, h: 950,
    alt: '穿白色外套的選手在舞台上操控遙控器，五台球機吊著旗幟飛在上方',
    caption: '2025 年梧棲區長盃開幕，FAI 上海世界無人機足球錦標賽中華隊到場', credit: TAICHUNG, source: WUQI_2025,
  },
  pitch: {
    file: 'pitch-side', widths: [1400, 700], w: 1400, h: 1304,
    alt: '充氣框架圍成的網籠比賽場，綠色場地上停著兩台球機，遠端懸著白色球門環',
    caption: '2025 年梧棲區長盃，球機停在己方半場準備起飛', credit: TAICHUNG, source: WUQI_2025,
  },
  threeDrones: {
    file: 'three-drones', widths: [1400, 700], w: 1400, h: 784,
    alt: '藍、紅、白三台球機在網籠裡飛行，球形護殼裡看得到機身與燈光',
    caption: '2025 年梧棲區長盃，飛行中的球機', credit: TAICHUNG, source: WUQI_2025,
  },
  gym: {
    file: 'venue-hall', widths: [1400, 700], w: 1400, h: 543,
    alt: '挑高的學校活動中心，後方架著綠色與紅色兩座充氣網籠',
    caption: '2025 年梧棲區長盃，永寧國小活動中心', credit: TAICHUNG, source: WUQI_2025,
  },
} satisfies Record<string, Photo>;

export type PhotoId = keyof typeof PHOTOS;
export const photoSrc = (p: Photo, w = p.widths[0]) => `/images/photos/${p.file}-${w}.webp`;
export const photoSrcset = (p: Photo) => p.widths.map((w) => `${photoSrc(p, w)} ${w}w`).join(', ');
