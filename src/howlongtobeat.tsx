import {
  List,
  ActionPanel,
  Action,
  Icon,
  Color,
  Image,
  Cache,
  showToast,
  Toast,
} from "@raycast/api";
import { useState, useEffect, useCallback, useRef } from "react";

interface HLTBGame {
  id: number;
  name: string;
  year?: number;
  platforms?: string;
  image: string;
  mainStoryHours: string;
  mainStoryCount: number;
  mainExtraHours: string;
  mainExtraCount: number;
  completionistHours: string;
  completionistCount: number;
  allStylesHours: string;
  allStylesCount: number;
  reviewScore?: number;
  countComp?: number;
  countBacklog?: number;
  countPlaying?: number;
  countRetired?: number;
  steamId?: number;
  url: string;
}

interface HLTBTokenCache {
  value: string;
  userAgent: string;
  timestamp: number;
}

interface HLTBInitResponse {
  token?: string;
}

interface HLTBRawGame {
  game_id: number;
  game_name: string;
  game_image?: string;
  comp_main: number;
  comp_plus: number;
  comp_100: number;
  comp_all: number;
  comp_main_count?: number;
  comp_plus_count?: number;
  comp_100_count?: number;
  comp_all_count?: number;
  review_score?: number;
  count_comp?: number;
  count_backlog?: number;
  count_playing?: number;
  count_retired?: number;
  profile_platform?: string;
  release_world?: number;
  profile_steam?: number;
}

interface HLTBSearchResponse {
  data?: HLTBRawGame[];
}

interface SteamStoreSearchResponse {
  items?: Array<{ id?: number }>;
}

interface SteamAppDetailsResponse {
  [appId: string]: {
    success?: boolean;
    data?: {
      name?: string;
    };
  };
}

const HLTB_BASE_URL = "https://howlongtobeat.com/";
const HLTB_USER_AGENT = "Raycast-OmniHub (+https://github.com/xqingting/raycast-omni-hub)";
const HLTB_API_SEARCH_INIT_ENDPOINT = "/api/search/site/init";
const HLTB_API_SEARCH_ENDPOINT = "/api/search/site/";
const HLTB_TOKEN_CACHE_KEY = "hltb_auth_token";
const HLTB_TOKEN_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15_000;
const NON_JSON_ERROR_MESSAGE =
  "HowLongToBeat 返回了非 JSON 响应（可能暂时触发了站点验证），请稍后重试或按回车前往网页版";

const cache = new Cache();

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function secondsToHours(sec: number): string {
  if (!sec || sec <= 0) return "--";
  const hours = sec / 3600;
  if (hours < 1) {
    return `${Math.round(sec / 60)} 分钟`;
  }
  return `${hours.toFixed(1)} 小时`;
}

function getDefaultHeaders(query: string): Record<string, string> {
  return {
    "content-type": "application/json",
    origin: HLTB_BASE_URL,
    referer: `${HLTB_BASE_URL}?q=${encodeURIComponent(query)}`,
    "User-Agent": HLTB_USER_AGENT,
  };
}

function ensureJsonResponse(res: Response): void {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(NON_JSON_ERROR_MESSAGE);
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  parentSignal?: AbortSignal,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
    if (parentSignal) {
      parentSignal.removeEventListener("abort", onParentAbort);
    }
  }
}

function readCachedToken(): string | undefined {
  const raw = cache.get(HLTB_TOKEN_CACHE_KEY);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<HLTBTokenCache>;
    if (
      typeof parsed.value === "string" &&
      parsed.value.trim().length > 0 &&
      parsed.userAgent === HLTB_USER_AGENT &&
      typeof parsed.timestamp === "number" &&
      Date.now() - parsed.timestamp < HLTB_TOKEN_TTL_MS
    ) {
      return parsed.value;
    }
  } catch {
    cache.remove(HLTB_TOKEN_CACHE_KEY);
  }
  return undefined;
}

function writeCachedToken(token: string): void {
  const entry: HLTBTokenCache = {
    value: token,
    userAgent: HLTB_USER_AGENT,
    timestamp: Date.now(),
  };
  cache.set(HLTB_TOKEN_CACHE_KEY, JSON.stringify(entry));
}

async function getHLTBToken(
  query: string,
  signal: AbortSignal,
  forceRefresh = false
): Promise<string> {
  if (!forceRefresh) {
    const cached = readCachedToken();
    if (cached) return cached;
  }

  const initUrl = `${HLTB_BASE_URL.replace(/\/$/, "")}${HLTB_API_SEARCH_INIT_ENDPOINT}?t=${Date.now()}`;
  const initRes = await fetchWithTimeout(
    initUrl,
    {
      method: "GET",
      headers: getDefaultHeaders(query),
    },
    signal
  );

  if (!initRes.ok) {
    throw new Error(`初始化失败: HTTP ${initRes.status}`);
  }

  ensureJsonResponse(initRes);
  const initData = (await initRes.json()) as HLTBInitResponse;
  const token = typeof initData.token === "string" ? initData.token.trim() : "";

  if (!token) {
    throw new Error("未能从 HowLongToBeat 获取有效令牌");
  }

  writeCachedToken(token);
  return token;
}

function buildSearchPayload(trimmedQuery: string) {
  return {
    searchType: "games",
    searchTerms: trimmedQuery ? trimmedQuery.split(/\s+/) : [""],
    searchPage: 1,
    size: 20,
    searchOptions: {
      games: {
        userId: 0,
        platform: "",
        sortCategory: "popular",
        rangeCategory: "main",
        rangeTime: { min: null, max: null },
        gameplay: { perspective: "", flow: "", genre: "", difficulty: "" },
        rangeYear: { min: "", max: "" },
        modifier: "",
      },
      users: { sortCategory: "postcount" },
      lists: { sortCategory: "follows" },
      filter: "",
      sort: 0,
      randomizer: 0,
    },
  };
}

function parseGames(rawGames: HLTBRawGame[]): HLTBGame[] {
  return rawGames.map((g) => ({
    id: g.game_id,
    name: g.game_name,
    year: g.release_world || undefined,
    platforms: g.profile_platform || "",
    image: g.game_image ? `https://howlongtobeat.com/games/${g.game_image}` : "",
    mainStoryHours: secondsToHours(g.comp_main),
    mainStoryCount: g.comp_main_count || 0,
    mainExtraHours: secondsToHours(g.comp_plus),
    mainExtraCount: g.comp_plus_count || 0,
    completionistHours: secondsToHours(g.comp_100),
    completionistCount: g.comp_100_count || 0,
    allStylesHours: secondsToHours(g.comp_all),
    allStylesCount: g.comp_all_count || 0,
    reviewScore: g.review_score || undefined,
    countComp: g.count_comp || 0,
    countBacklog: g.count_backlog || 0,
    countPlaying: g.count_playing || 0,
    countRetired: g.count_retired || 0,
    steamId: g.profile_steam || undefined,
    url: `https://howlongtobeat.com/game/${g.game_id}`,
  }));
}

async function queryHLTBOnce(
  trimmedQuery: string,
  signal: AbortSignal,
  retried = false
): Promise<HLTBGame[]> {
  const token = await getHLTBToken(trimmedQuery, signal, retried);
  const searchUrl = `${HLTB_BASE_URL.replace(/\/$/, "")}${HLTB_API_SEARCH_ENDPOINT}`;

  const searchRes = await fetchWithTimeout(
    searchUrl,
    {
      method: "POST",
      headers: {
        ...getDefaultHeaders(trimmedQuery),
        "x-auth-token": token,
      },
      body: JSON.stringify(buildSearchPayload(trimmedQuery)),
    },
    signal
  );

  if ((searchRes.status === 401 || searchRes.status === 403) && !retried) {
    cache.remove(HLTB_TOKEN_CACHE_KEY);
    return queryHLTBOnce(trimmedQuery, signal, true);
  }

  if (!searchRes.ok) {
    throw new Error(`搜索请求失败: HTTP ${searchRes.status}`);
  }

  ensureJsonResponse(searchRes);
  const searchData = (await searchRes.json()) as HLTBSearchResponse;
  return parseGames(searchData.data || []);
}

async function resolveSteamEnglishName(
  chineseQuery: string,
  signal: AbortSignal
): Promise<{ appId: number; englishName: string } | undefined> {
  try {
    const searchUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(
      chineseQuery
    )}&l=schinese&cc=CN`;
    const searchRes = await fetchWithTimeout(searchUrl, { method: "GET" }, signal);
    if (!searchRes.ok) return undefined;
    const contentType = searchRes.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return undefined;

    const searchData = (await searchRes.json()) as SteamStoreSearchResponse;
    const appId = searchData.items?.[0]?.id;
    if (typeof appId !== "number") return undefined;

    const detailsUrl = `https://store.steampowered.com/api/appdetails?appids=${appId}&l=english&filters=basic`;
    const detailsRes = await fetchWithTimeout(detailsUrl, { method: "GET" }, signal);
    if (!detailsRes.ok) return undefined;
    const detailsType = detailsRes.headers.get("content-type") || "";
    if (!detailsType.includes("application/json")) return undefined;

    const detailsData = (await detailsRes.json()) as SteamAppDetailsResponse;
    const englishName = detailsData[String(appId)]?.data?.name?.trim();
    if (!englishName) return undefined;

    return { appId, englishName };
  } catch (error: unknown) {
    if (isAbortError(error) && signal.aborted) {
      throw error;
    }
    return undefined;
  }
}

export default function HowLongToBeatCommand() {
  const [searchText, setSearchText] = useState("");
  const [games, setGames] = useState<HLTBGame[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isShowingDetail, setIsShowingDetail] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [matchedQuery, setMatchedQuery] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const searchHLTB = useCallback(async (query: string) => {
    abortControllerRef.current?.abort();
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const trimmedQuery = query.trim();
    setIsLoading(true);
    setErrorMessage(null);
    setMatchedQuery(null);

    try {
      let results = await queryHLTBOnce(trimmedQuery, controller.signal);
      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }

      let resolvedEnglishName: string | null = null;
      if (results.length === 0 && /[\u4e00-\u9fff]/.test(trimmedQuery)) {
        const steamMatch = await resolveSteamEnglishName(trimmedQuery, controller.signal);
        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }

        if (steamMatch) {
          const bridgedResults = await queryHLTBOnce(steamMatch.englishName, controller.signal);
          if (requestId !== requestIdRef.current || controller.signal.aborted) {
            return;
          }

          if (bridgedResults.length > 0) {
            const normalizedTarget = steamMatch.englishName.trim().toLowerCase();
            results = bridgedResults.map((game) => {
              const isExactMatch = game.name.trim().toLowerCase() === normalizedTarget;
              if (isExactMatch || bridgedResults.length === 1) {
                return { ...game, steamId: game.steamId ?? steamMatch.appId };
              }
              return game;
            });
            resolvedEnglishName = steamMatch.englishName;
          }
        }
      }

      setGames(results);
      setMatchedQuery(resolvedEnglishName);
    } catch (e: unknown) {
      if (isAbortError(e) || requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      const message = e instanceof Error ? e.message : String(e);
      setGames([]);
      setMatchedQuery(null);
      setErrorMessage(message);
      await showToast({
        style: Toast.Style.Failure,
        title: "HowLongToBeat 查询失败",
        message,
      });
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void searchHLTB(searchText);
    }, 250);
    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [searchText, searchHLTB]);

  const webSearchUrl = searchText.trim()
    ? `https://howlongtobeat.com/?q=${encodeURIComponent(searchText)}`
    : "https://howlongtobeat.com/";

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="输入游戏名查询通关时长 (如 Hades, 艾尔登法环, 赛博朋克 2077)..."
      navigationTitle={matchedQuery ? `已按英文名「${matchedQuery}」检索` : undefined}
      throttle
      isShowingDetail={isShowingDetail && games.length > 0}
    >
      {games.length === 0 && !isLoading && (errorMessage || searchText.trim()) ? (
        <List.EmptyView
          icon={errorMessage ? Icon.ExclamationMark : Icon.GameController}
          title={
            errorMessage
              ? "HowLongToBeat 暂时无法访问"
              : `未找到关于「${searchText}」的游戏通关数据`
          }
          description={errorMessage || "按回车直接前往 HowLongToBeat 网页搜索"}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="在网页中搜索" url={webSearchUrl} />
              <Action
                title="重试查询"
                icon={Icon.ArrowClockwise}
                onAction={() => void searchHLTB(searchText)}
              />
            </ActionPanel>
          }
        />
      ) : (
        games.map((game) => {
          const detailMarkdown = `
# ${game.name} ${game.year ? `(${game.year})` : ""}

${game.image ? `![](${game.image})` : ""}

---

### ⏱️ 通关时长统计 (HowLongToBeat)

| 模式分类 | 平均通关用时 | 玩家提交样本 |
| :--- | :--- | :--- |
| 🎯 **主线剧情 (Main Story)** | **${game.mainStoryHours}** | ${game.mainStoryCount > 0 ? `${game.mainStoryCount.toLocaleString()} 位` : "--"} |
| ⚔️ **主线 + 支线 (Main + Extras)** | **${game.mainExtraHours}** | ${game.mainExtraCount > 0 ? `${game.mainExtraCount.toLocaleString()} 位` : "--"} |
| 🏆 **完美全成就 (Completionist)** | **${game.completionistHours}** | ${game.completionistCount > 0 ? `${game.completionistCount.toLocaleString()} 位` : "--"} |
| 🎮 **全风格平均 (All Styles)** | **${game.allStylesHours}** | ${game.allStylesCount > 0 ? `${game.allStylesCount.toLocaleString()} 份` : "--"} |

---

### 📊 社区游玩动态
- **玩家综合好评**：⭐ **${game.reviewScore ? `${game.reviewScore}%` : "暂无"}**
- **已通关玩家**：✅ ${game.countComp ? `${game.countComp.toLocaleString()} 人` : "--"}
- **正在游玩中**：🕹️ ${game.countPlaying ? `${game.countPlaying.toLocaleString()} 人` : "--"}
- **愿望/吃灰清单**：📦 ${game.countBacklog ? `${game.countBacklog.toLocaleString()} 人` : "--"}
- **中途弃坑人数**：🚪 ${game.countRetired ? `${game.countRetired.toLocaleString()} 人` : "--"}

---
> 💡 *提示：按 **⌘ + D** 可切换全宽单列与详细双栏；按 **⌥ + Enter** 可直达 Steam 页面。*
`;

          return (
            <List.Item
              key={game.id}
              id={String(game.id)}
              icon={
                game.image
                  ? { source: game.image, mask: Image.Mask.RoundedRectangle }
                  : Icon.GameController
              }
              title={game.name}
              subtitle={
                !isShowingDetail
                  ? `🎯 主线: ${game.mainStoryHours}  |  ⚔️ 支线: ${game.mainExtraHours}  |  🏆 完美: ${game.completionistHours}`
                  : undefined
              }
              accessories={
                !isShowingDetail
                  ? [
                      ...(game.reviewScore
                        ? [
                            {
                              tag: {
                                value: `${game.reviewScore}%`,
                                color:
                                  game.reviewScore >= 80
                                    ? Color.Green
                                    : game.reviewScore >= 65
                                    ? Color.Orange
                                    : Color.Red,
                              },
                            },
                          ]
                        : []),
                      { text: game.year ? `${game.year}` : "" },
                    ]
                  : undefined
              }
              detail={
                <List.Item.Detail
                  markdown={detailMarkdown}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="游戏名称" text={game.name} />
                      {matchedQuery && (
                        <List.Item.Detail.Metadata.Label
                          title="英文桥接检索"
                          text={`已按「${matchedQuery}」检索`}
                        />
                      )}
                      {game.year && (
                        <List.Item.Detail.Metadata.Label title="发行年份" text={String(game.year)} />
                      )}
                      {game.reviewScore && (
                        <List.Item.Detail.Metadata.TagList title="玩家好评率">
                          <List.Item.Detail.Metadata.TagList.Item
                            text={`${game.reviewScore}% 好评`}
                            color={
                              game.reviewScore >= 80
                                ? Color.Green
                                : game.reviewScore >= 65
                                ? Color.Orange
                                : Color.Red
                            }
                          />
                        </List.Item.Detail.Metadata.TagList>
                      )}
                      <List.Item.Detail.Metadata.Separator />
                      <List.Item.Detail.Metadata.Label
                        title="🎯 主线故事"
                        text={game.mainStoryHours}
                        icon={Icon.Clock}
                      />
                      <List.Item.Detail.Metadata.Label
                        title="⚔️ 主线+支线"
                        text={game.mainExtraHours}
                        icon={Icon.Clock}
                      />
                      <List.Item.Detail.Metadata.Label
                        title="🏆 全成就通关"
                        text={game.completionistHours}
                        icon={Icon.Trophy}
                      />
                      <List.Item.Detail.Metadata.Label
                        title="🎮 全风格平均"
                        text={game.allStylesHours}
                        icon={Icon.GameController}
                      />
                      <List.Item.Detail.Metadata.Separator />
                      {game.platforms && (
                        <List.Item.Detail.Metadata.Label title="支持平台" text={game.platforms} />
                      )}
                      <List.Item.Detail.Metadata.Link
                        title="Steam 商店"
                        target={
                          game.steamId
                            ? `https://store.steampowered.com/app/${game.steamId}/`
                            : `https://store.steampowered.com/search/?term=${encodeURIComponent(game.name)}`
                        }
                        text={game.steamId ? "打开 Steam 页面" : "在 Steam 搜索"}
                      />
                      <List.Item.Detail.Metadata.Link
                        title="HLTB 官方主页"
                        target={game.url}
                        text="查看完整玩家分布"
                      />
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <ActionPanel.Section title="快速操作">
                    <Action.OpenInBrowser
                      title="在 HowLongToBeat 查看"
                      url={game.url}
                      icon={Icon.Globe}
                    />
                    <Action.OpenInBrowser
                      title="在 Steam 中查看"
                      url={
                        game.steamId
                          ? `https://store.steampowered.com/app/${game.steamId}/`
                          : `https://store.steampowered.com/search/?term=${encodeURIComponent(game.name)}`
                      }
                      icon={Icon.Download}
                      shortcut={{ modifiers: ["opt"], key: "enter" }}
                    />
                    <Action
                      title={isShowingDetail ? "收起时长面板" : "展开时长看板"}
                      icon={Icon.Sidebar}
                      shortcut={{ modifiers: ["cmd"], key: "d" }}
                      onAction={() => setIsShowingDetail(!isShowingDetail)}
                    />
                  </ActionPanel.Section>
                  <ActionPanel.Section title="快捷复制">
                    <Action.CopyToClipboard
                      title="复制通关时长总结"
                      content={`${game.name} (${game.year || "未知"}): 🎯 主线 ${game.mainStoryHours} | ⚔️ 主线+支线 ${game.mainExtraHours} | 🏆 完美全成就 ${game.completionistHours}`}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="复制 HLTB 链接"
                      content={game.url}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                  </ActionPanel.Section>
                  <ActionPanel.Section title="网页直达">
                    <Action.OpenInBrowser
                      title={`在 HLTB 全网搜索「${searchText || game.name}」`}
                      url={webSearchUrl}
                      icon={Icon.MagnifyingGlass}
                    />
                  </ActionPanel.Section>
                </ActionPanel>
              }
            />
          );
        })
      )}
    </List>
  );
}
