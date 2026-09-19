import {
  List,
  ActionPanel,
  Action,
  Icon,
  Color,
  Image,
  showToast,
  Toast,
} from "@raycast/api";
import { useState, useEffect, useCallback } from "react";
import { setDefaultResultOrder } from "node:dns";

// 部分网络环境（如 fake-IP 代理）IPv6 不通，默认 verbatim 解析顺序会导致直连超时
setDefaultResultOrder("ipv4first");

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

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function secondsToHours(sec: number): string {
  if (!sec || sec <= 0) return "--";
  const hours = sec / 3600;
  if (hours < 1) {
    return `${Math.round(sec / 60)} 分钟`;
  }
  return `${hours.toFixed(1)} 小时`;
}

export default function HowLongToBeatCommand() {
  const [searchText, setSearchText] = useState("");
  const [games, setGames] = useState<HLTBGame[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isShowingDetail, setIsShowingDetail] = useState(true);

  const searchHLTB = useCallback(async (query: string) => {
    setIsLoading(true);
    try {
      // 1. 初始化会话 token 与 honeypot
      const t = Date.now();
      const initRes = await fetch(`https://howlongtobeat.com/api/search/site/init?t=${t}`, {
        headers: {
          "User-Agent": USER_AGENT,
          Referer: "https://howlongtobeat.com/",
        },
      });

      if (!initRes.ok) {
        throw new Error(`初始化失败: HTTP ${initRes.status}`);
      }

      const initData = (await initRes.json()) as any;
      const { token, hpKey, hpVal } = initData;

      // 2. 发起搜索 POST 请求（若 query 为空则默认拉取热门游戏）
      const searchTerms = query.trim() ? query.trim().split(" ") : [];
      const payload: any = {
        searchType: "games",
        searchTerms,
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
            year: "",
            modifier: "",
          },
          users: { sortCategory: "postcount" },
          lists: { sortCategory: "follows" },
          filter: "",
          sort: 0,
          randomizer: 0,
        },
        useCache: true,
      };

      if (hpKey) {
        payload[hpKey] = hpVal;
      }

      const searchRes = await fetch("https://howlongtobeat.com/api/search/site", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
          Referer: "https://howlongtobeat.com/",
          "x-auth-token": token || "",
          "x-hp-key": hpKey || "",
          "x-hp-val": hpVal || "",
        },
        body: JSON.stringify(payload),
      });

      if (!searchRes.ok) {
        throw new Error(`搜索请求失败: HTTP ${searchRes.status}`);
      }

      const searchData = (await searchRes.json()) as any;
      const rawGames = searchData.data || [];

      const parsed: HLTBGame[] = rawGames.map((g: any) => ({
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

      setGames(parsed);
    } catch (e: any) {
      showToast({
        style: Toast.Style.Failure,
        title: "HowLongToBeat 查询失败",
        message: String(e.message || e),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchHLTB(searchText);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchText, searchHLTB]);

  const webSearchUrl = searchText.trim()
    ? `https://howlongtobeat.com/?q=${encodeURIComponent(searchText)}`
    : "https://howlongtobeat.com/";

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="输入游戏名查询通关时长 (如 Hades, 艾尔登法环, 赛博朋克 2077)..."
      throttle
      isShowingDetail={isShowingDetail && games.length > 0}
    >
      {games.length === 0 && searchText.trim() && !isLoading ? (
        <List.EmptyView
          icon={Icon.GameController}
          title={`未找到关于「${searchText}」的游戏通关数据`}
          description="按回车直接前往 HowLongToBeat 网页搜索"
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="在网页中搜索" url={webSearchUrl} />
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
