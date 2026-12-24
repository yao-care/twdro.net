import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { PHOTOS, type PhotoId } from './lib/photos';
import { EVENT_STATUS, VERIFICATION, TRUST_LEVEL, RULE_SYSTEM, LEARN_CATEGORY } from './lib/enums';

const sourceSchema = z.object({
  type: z.string(),
  title: z.string().optional(),
  url: z.url(),
  publisher: z.string().optional(),
  published_at: z.string().optional(),
  retrieved_at: z.string().optional(),
  trust_level: z.enum(TRUST_LEVEL),
  content_hash: z.string().optional(),
  // 原始網址已下架、且找不到替代來源時填上確認日期（YYYY-MM-DD）。
  // 學校與政府網站把過期公告下架是常態，硬刪來源等於抹掉這筆資料的出處；
  // 保留網址並在畫面上標明「已下架」，讀者才知道我們當初依據什麼、何時查核的。
  // scripts/check-source-links.mjs 讀這個欄位判斷哪些 404 是已知的，不必另外維護清單。
  unavailable_since: z.string().optional(),
});

// 單一名次可能是一隊，也可能並列多隊。讀取端一律用 lib/results.ts 的 teamList()／
// teamText() 正規化，不要各自 Array.isArray 判斷。
const teamPlace = z.union([z.string(), z.array(z.string())]).optional();

// 一組名次欄位。頂層成績與各組別成績共用同一份定義——見 events.results 的註解。
const placesSchema = z.object({
  champion_team: teamPlace,                 // 隊伍名，不含個資
  runner_up_team: teamPlace,
  third_place_team: teamPlace,
  // 殿軍（第四名）。2026-08-28 加：臺灣的賽事公告常報到殿軍，而 FIDA 仁川洲際盃
  // 臺灣拿的正是 Class 40 殿軍。先前欄位只到季軍，那筆成績只能塞進 merit_teams
  // ——但「優勝」和「第四名」是不同的意思。欄位放不下的事實不該被扭曲成放得下的樣子。
  fourth_place_team: teamPlace,
  // 優勝／佳作這類「有獎但不排名次」的名單。新竹縣那場前三名之外還有 6 組優勝。
  merit_teams: z.array(z.string()).optional(),
  // 第 5 名以降，或採「同一輪淘汰者並列同名次」而放不進固定名次欄位的成績。
  //
  // 2026-08-28 加，理由與當初加 fourth_place_team 同一條：**欄位放不下的事實，
  // 不該被扭曲成放得下的樣子。** 觸發的是 2025 FAI 世界無人機足球錦標賽（上海）——
  // 臺灣三隊分別是 F9A-A 並列第 5、F9A-B 並列第 9 與並列第 17，一個獎牌都沒有，
  // 但「打進 18 隊裡的前 5」正是讀者要查的東西。在這個欄位出現之前，這場的選擇只有
  // 三種：塞進 merit_teams（把名次講成「優勝」，假的）、整場不填成績（讓站上顯示
  // 「成績待確認」，也是假的——成績早就公布了），或者乾脆不收錄。三種都在說謊。
  //
  // place 照來源原文寫（「並列第 5」），不要自己換算成數字——並列與否是事實的一部分。
  other_places: z.array(z.object({
    place: z.string(),
    team: z.union([z.string(), z.array(z.string())]),
  })).optional(),
});

const yml = (dir: string) => glob({ pattern: '**/*.yml', base: `./src/content/${dir}` });

const events = defineCollection({
  loader: yml('events'),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    event_series: z.string().optional(),
    status: z.enum(EVENT_STATUS),
    event_type: z.string().optional(),
    level: z.string().optional(),
    organizer: z.string().optional(),
    // 主辦單位在 organizations 的 slug。**陣列不是為了通用，是因為這裡的賽事幾乎都是多方合辦**
    // ——「新北市教育局／台北市電腦商業同業公會／奧斯丁國際」是常態，單一欄位塞不下，
    // 硬選一個當主辦就是替主辦單位排名次（鐵則：不排名、不推薦）。organizer 那個自由字串
    // 仍是顯示用的原文，這一欄只放本站有收錄條目的參與方，沒收錄的不硬建（2026-08-27）。
    organizer_slugs: z.array(z.string()).optional(),
    // 賽事所在國家／地區。**臺灣的賽事不填**（省略即代表臺灣），只有國外賽事要填。
    // 2026-08-28 加，用戶指示收錄範圍不限臺灣：臺灣隊伍打的國際賽本來就是站上讀者要查的
    // 東西（站上已有一整篇「臺灣在國際賽的成績」），但先前那些賽事一場都沒建檔，
    // 成績只散在教育文的敘述裡，查不到場次、日期與對手規模。
    //
    // 為什麼要有這個欄位而不是只靠 city：縣市彙整頁是用 city 反查的，
    // 「仁川」「全州」「上海」不在臺灣縣市對照表裡會安靜地不產生頁——那沒問題；
    // 但賽事索引與統計如果把國外賽事混進「臺灣有幾場」就是說謊。有這個欄位才分得開。
    country: z.string().optional(),
    rule_system: z.enum(RULE_SYSTEM),
    rulebook: z.string().optional(),        // 對應 rulebooks 的 slug
    registration_url: z.url().optional(),
    schedule: z.object({
      registration_start: z.string().optional(),
      registration_end: z.string().optional(),
      event_start: z.string().optional(),
      event_end: z.string().optional(),
      venue_name: z.string().optional(),
      city: z.string().optional(),
      district: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
    }).default({}),
    eligibility: z.object({
      education_levels: z.array(z.string()).optional(),
      team_size_min: z.number().optional(),
      team_size_max: z.number().optional(),
    }).default({}),
    competition: z.object({
      drone_class: z.string().optional(),
      drone_diameter: z.string().optional(),
      active_drones_per_team: z.number().optional(),
    }).default({}),
    // 名次欄位只定義一次，頂層與各組別共用。
    // 2026-08-28 抽出來的理由是當場踩到的：加 `fourth_place_team` 時只改了頂層，
    // divisions 底下那一份忘了加——Zod 會**安靜地把不認得的欄位丟掉**，
    // 於是「只有殿軍」的組別變成空物件、被 publishedDivisions 過濾掉，
    // 整個組別從畫面上消失。build 過、測試綠、什麼都沒說。
    // 同一件事寫兩份就會走鐘，所以只留一份。
    results: z.object({
      // 名次可以並列（2026-08-03 加）。新竹縣第一屆教育科技盃就是實例：第二名 2 隊、
      // 第三名 3 隊，主辦官網明寫「2組」「3組」。原本只收單一字串，硬塞會變成
      // 「A、B」一個假隊名，或者要捨棄一半得獎隊伍——兩種都不誠實。
      // 既有單隊資料仍是字串，10 筆舊賽事完全不受影響。
      ...placesSchema.shape,
      // 分組別成績（2026-08-03 加）。台灣的學校賽事幾乎都分組別——教育部全國賽本身就有
      // 國中小／高中／大專三組，縣市選拔賽則多為國中組／國小組——只給單組冠亞季的話，
      // 第一筆真實成績（嘉義縣 115 年度選拔賽，雙組別）就得捨棄一半資料。頂層欄位保留，
      // 未分組的賽事照舊填頂層即可，既有 10 筆賽事完全不受影響。
      divisions: z.array(placesSchema.extend({
        name: z.string(),                       // 組別名，如「國中組」
      })).optional(),
    }).optional(),
    sources: z.array(sourceSchema).min(1).optional(),
    verification: z.enum(VERIFICATION),
  }),
});

const rulebooks = defineCollection({
  loader: yml('rulebooks'),
  schema: z.object({
    name: z.string(),
    organization: z.string(),
    // 2026-08-27 加。organization 是顯示用的自由字串（「FAI (Fédération Aéronautique
    // Internationale)」），對不上 organizations 的 slug，所以另立一欄。
    // 加它的理由不是欄位好看：2026-08-03 收錄 FAI／FIDA 時的原話是「讀者看得到規則卻查不到
    // 規則是誰訂的」，但那次只建了資料、沒有把兩邊連起來——於是 /organizations/fai/ 至今
    // 是 URL is unknown to Google，整個 /organizations/ 子樹（索引＋7 個明細）從未被爬取。
    // 全站唯一連到它們的是頁尾樣板連結與 llms.txt，那不足以讓爬蟲把預算花下去。
    // 對應的 organizations 條目不存在時留空（教育部目前就沒有條目），不硬湊。
    organization_slug: z.string().optional(),
    rule_system: z.enum(RULE_SYSTEM),
    version: z.string(),
    language: z.string().default('zh-Hant'),
    published_at: z.string().optional(),
    effective_from: z.string().optional(),
    source_document_url: z.url().optional(),
    official_translation: z.boolean().default(false),
    competition_spec: z.object({
      drone_diameter_mm: z.number().optional(),
      drone_weight_g_max: z.number().optional(),
      motor_type: z.string().optional(),
      battery_cells: z.string().optional(),
      active_players_min: z.number().optional(),
      active_players_max: z.number().optional(),
      substitutes: z.number().optional(),
      set_duration_sec: z.number().optional(),
      // 數字＝先取幾局者勝；規則不是單純「先取 N 局」時寫成文字（FIDA Class 40 第 5 版，2026-12-22）。
      sets_to_win: z.union([z.number(), z.string()]).optional(),
      striker_identification: z.string().optional(),
      arena_size: z.string().optional(),
      goal_size: z.string().optional(),
    }).optional(),
    sources: z.array(sourceSchema).min(1),
    verification: z.enum(VERIFICATION),
  }),
});

const rules = defineCollection({
  loader: yml('rules'),
  schema: z.object({
    rulebook: z.string(),                 // rulebooks slug
    chapter: z.string().optional(),
    article_number: z.string().optional(),
    title: z.string(),
    summary: z.string().optional(),
    original_text: z.string().optional(),
    translated_text: z.string().optional(),
    tags: z.array(z.string()).optional(),
    source_page: z.string().optional(),
  }),
});

const teams = defineCollection({
  loader: yml('teams'),
  // 個資邊界：本 schema 不得含選手個資欄位
  schema: z.object({
    name: z.string(),
    english_name: z.string().optional(),
    team_type: z.string(),
    organization: z.string().optional(),  // organizations slug
    city: z.string().optional(),
    district: z.string().optional(),
    introduction: z.string().optional(),
    recruitment_status: z.string().optional(),
    verification: z.enum(VERIFICATION),
    sources: z.array(sourceSchema).optional(),  // 隊伍層級溯源，不含選手個資
  }),
});

const venues = defineCollection({
  loader: yml('venues'),
  schema: z.object({
    name: z.string(),
    venue_type: z.string(),
    address: z.string().optional(),
    city: z.string().optional(),
    district: z.string().optional(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    indoor: z.boolean().optional(),
    booking_method: z.string().optional(),
    verification: z.enum(VERIFICATION),
  }),
});

const equipment = defineCollection({
  loader: yml('equipment'),
  schema: z.object({
    brand: z.string(),
    // 廠商在 organizations 的 slug（理由同 rulebooks.organization_slug）。
    // brand 是資料來源怎麼寫就怎麼存的自由字串（「奧斯丁國際（OURSTEAM）」），
    // 與 organizations 的 name（「奧斯丁國際有限公司（OURSTEAM）」）對不起來，故另立一欄。
    // 未收錄該廠商時留空——organizations 是事實型資料，需附來源，不為了補連結硬建條目。
    brand_slug: z.string().optional(),
    model: z.string(),
    diameter_mm: z.number().optional(),
    weight_g: z.number().optional(),
    motor_type: z.string().optional(),
    battery_voltage: z.string().optional(),
    list_price: z.string().optional(),
    sources: z.array(sourceSchema).optional(),
  }),
});

const organizations = defineCollection({
  loader: yml('organizations'),
  schema: z.object({
    name: z.string(),
    org_type: z.string(),                 // school / association / vendor / international_body ...
    city: z.string().optional(),
    // 2026-08-03 加：先前 organizations 全是臺灣單位，連站上到處引用規則書的 FIDA 與 FAI
    // 都不在收錄裡——讀者看得到規則卻查不到規則是誰訂的。加國際組織就需要區分所在國，
    // 只有 city 會讓「洛桑」「首爾」看起來像臺灣的縣市。臺灣單位不填此欄，顯示不變。
    country: z.string().optional(),
    website: z.url().optional(),
    // 2026-08-03 加：SERP 實查發現「臺灣哪裡有無人機足球課／營隊」沒有任何人在維護清單
    // （業者各自為政），而本站已經在收錄這些單位了，只差沒說它們開什麼。
    // 一行一項，照原文寫（例：「無人機足球競技體驗營：3 或 6 小時，6–20 人」）。
    // ⚠️ 不寫價格、不做推薦排序（鐵則 5 與編輯中立）；沒查到原文就不填。
    programs: z.array(z.string()).optional(),
    // 「這家有開無人機足球課」是可查證的事實主張，因此比照 events 附來源。
    // 先前 organizations 沒有 sources 欄，是因為收的都是協會／官方單位，名稱本身即公開事實；
    // 一旦開始寫「它開什麼課」，就必須指得出出處。
    sources: z.array(sourceSchema).optional(),
  }),
});

const learn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/learn' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    category: z.enum(LEARN_CATEGORY),
    order: z.number().default(0),
    updated_at: z.string().optional(),
    // 趨勢文章的機械溯源鍵。只有 seo-data/trends 產出的 publish 候選才能讓自動層新增 learn，
    // 文章本身仍須以站內已驗證資料為主，不能把建議字當成事實。
    trend_id: z.string().optional(),
    // 教育文要引用的即時資料區塊。文章是 .md（無法 import 元件），而把價格／機型寫進
    // markdown 必然與 src/content/equipment 走鐘——鐵則 5 禁止。宣告在 frontmatter，
    // 由 pages/learn/[...slug].astro 在正文之後渲染對應元件，資料仍是單一來源。
    embed: z.enum(['equipment-price-table', 'event-series', 'organizations']).optional(),
    // embed: 'event-series' 時指定要列哪個系列（對應 events YAML 的 event_series）。
    // 值有沒有對應賽事由 tests/learn-claims 守門——打錯字只會渲染出空表，不會 build 失敗。
    embed_series: z.string().optional(),
    /** 頁首照片，值是 lib/photos.ts 的 id。有填的文章改用「照片頁首＋側邊目錄」版面。 */
    cover: z.enum(Object.keys(PHOTOS) as [PhotoId, ...PhotoId[]]).optional(),
    /** 賽程表第二欄的欄位名（巡迴賽用「分站」、晉級制用「階段」）；省略時為「賽事」 */
    embed_item_label: z.string().optional(),
  }),
});

const news = defineCollection({
  loader: yml('news'),
  schema: z.object({
    title: z.string(),
    date: z.string(),
    summary: z.string().optional(),
    source_url: z.url().optional(),
    source_publisher: z.string().optional(),
  }),
});

export const collections = { events, rulebooks, rules, teams, venues, equipment, organizations, learn, news };
