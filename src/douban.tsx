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

interface DoubanItem {
  id: string;
  title: string;
  type: string;
  typeName: string;
  year?: string;
  rating: number;
  ratingCount: number;
  ratingStr: string;
  cardSubtitle: string;
  coverUrl: string;
  url: string;
  abstract?: string;
  abstract2?: string;
}

interface RawSearchItem {
  tpl_name?: string;
  title?: string;
  url?: string;
  cover_url?: string;
  id?: number | string;
  rating?: { value?: number; count?: number };
  abstract?: string;
  abstract_2?: string;
}

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// 豆瓣网页搜索接口（匿名可用），全部分类时并行请求后合并
const CATEGORIES: Record<string, { path: string; cat: string; typeName: string }> = {
  movie: { path: "movie", cat: "1002", typeName: "电影 / 剧集" },
  book: { path: "book", cat: "1001", typeName: "图书" },
  music: { path: "music", cat: "1003", typeName: "音乐" },
};

// 从搜索页 HTML 中提取 window.__DATA__ 内嵌 JSON（花括号配对，避免被后续脚本干扰）
function extractWindowData(html: string): { items?: RawSearchItem[] } | null {
  const startIdx = html.indexOf("window.__DATA__");
  if (startIdx < 0) return null;
  const braceStart = html.indexOf("{", startIdx);
  if (braceStart < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = braceStart; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(braceStart, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function formatRating(rating?: { value?: number; count?: number }): string {
  const value = rating?.value || 0;
  const count = rating?.count || 0;
  if (value <= 0) return "暂无评分";
  const countStr =
    count >= 10000 ? ` (${(count / 10000).toFixed(1)}万人)` : count > 0 ? ` (${count}人)` : "";
  return `${value.toFixed(1)}分${countStr}`;
}

function parseItems(rawItems: RawSearchItem[], type: string, typeName: string): DoubanItem[] {
  const parsed: DoubanItem[] = [];
  for (const it of rawItems) {
    if (!it || it.tpl_name === "search_more" || !it.url || !it.title) continue;

    const sidMatch = String(it.url).match(/subject\/(\d+)/);
    let title = it.title;
    let year: string | undefined;
    const yearMatch = title.match(/\((\d{4})\)\s*$/);
    if (yearMatch) {
      year = yearMatch[1];
      title = title.replace(/\s*\(\d{4}\)\s*$/, "").trim();
    }

    parsed.push({
      id: sidMatch ? sidMatch[1] : String(it.id ?? title),
      title,
      type,
      typeName,
      year,
      rating: it.rating?.value || 0,
      ratingCount: it.rating?.count || 0,
      ratingStr: formatRating(it.rating),
      cardSubtitle: it.abstract || "",
      coverUrl: it.cover_url || "",
      url: it.url,
      abstract: it.abstract || "",
      abstract2: it.abstract_2 || "",
    });
  }
  return parsed;
}

async function searchCategory(query: string, key: string): Promise<DoubanItem[]> {
  const meta = CATEGORIES[key];
  const apiUrl = `https://search.douban.com/${meta.path}/subject_search?search_text=${encodeURIComponent(
    query
  )}&cat=${meta.cat}`;
  const res = await fetch(apiUrl, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const data = extractWindowData(html);
  return parseItems(data?.items || [], key, meta.typeName);
}

export default function Command() {
  const [searchText, setSearchText] = useState("");
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState<DoubanItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isShowingDetail, setIsShowingDetail] = useState(false);

  const fetchDouban = useCallback(async (query: string, cat: string) => {
    if (!query.trim()) {
      setItems([]);
      return;
    }

    setIsLoading(true);
    try {
      let parsed: DoubanItem[] = [];
      if (cat === "all") {
        const results = await Promise.allSettled([
          searchCategory(query, "movie"),
          searchCategory(query, "book"),
          searchCategory(query, "music"),
        ]);
        const lists = results
          .filter(
            (r): r is PromiseFulfilledResult<DoubanItem[]> => r.status === "fulfilled"
          )
          .map((r) => r.value);
        if (lists.length === 0) {
          throw new Error("搜索请求失败");
        }
        // 三类结果交错合并，保证各类型都有曝光
        const maxLen = Math.max(...lists.map((l) => l.length));
        for (let i = 0; i < maxLen; i++) {
          for (const l of lists) {
            if (l[i]) parsed.push(l[i]);
          }
        }
      } else {
        parsed = await searchCategory(query, cat);
      }
      setItems(parsed);
    } catch (e: any) {
      showToast({
        style: Toast.Style.Failure,
        title: "搜索请求失败",
        message: String(e.message || e),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDouban(searchText, category);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText, category, fetchDouban]);

  const fallbackSearchUrl = `https://www.douban.com/search?q=${encodeURIComponent(searchText)}`;

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="搜索豆瓣电影、图书、音乐、电视剧..."
      throttle
      isShowingDetail={isShowingDetail && items.length > 0}
      searchBarAccessory={
        <List.Dropdown
          tooltip="选择分类"
          storeValue={true}
          onChange={(newCat) => setCategory(newCat)}
        >
          <List.Dropdown.Item title="全部分类" value="all" icon={Icon.Globe} />
          <List.Dropdown.Item title="电影 / 剧集" value="movie" icon={Icon.FilmStrip} />
          <List.Dropdown.Item title="图书" value="book" icon={Icon.Book} />
          <List.Dropdown.Item title="音乐" value="music" icon={Icon.Music} />
        </List.Dropdown>
      }
    >
      {items.length === 0 && searchText.trim() && !isLoading ? (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title={`未找到关于「${searchText}」的结果`}
          description="按回车可直接在浏览器打开豆瓣网页进行全网搜索"
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="前往豆瓣全网搜索" url={fallbackSearchUrl} />
            </ActionPanel>
          }
        />
      ) : (
        items.map((item) => {
          const detailMarkdown = `
# ${item.title} ${item.year ? `(${item.year})` : ""}

${item.coverUrl ? `![](${item.coverUrl})` : ""}

### 评分：⭐ ${item.ratingStr}
**基本信息**：${item.cardSubtitle}

${item.abstract2 ? `**演职员 / 详情**：\n> ${item.abstract2}` : ""}

---
[🔗 在豆瓣网页中打开详情](${item.url})
`;

          return (
            <List.Item
              key={`${item.type}-${item.id}`}
              id={`${item.type}-${item.id}`}
              icon={
                item.coverUrl
                  ? { source: item.coverUrl, mask: Image.Mask.RoundedRectangle }
                  : Icon.Bookmark
              }
              title={item.title}
              subtitle={!isShowingDetail ? `${item.year ? `(${item.year}) ` : ""}⭐ ${item.ratingStr}` : undefined}
              accessories={
                !isShowingDetail
                  ? [
                      {
                        tag: {
                          value: item.typeName,
                          color:
                            item.type === "movie"
                              ? Color.Green
                              : item.type === "book"
                              ? Color.Orange
                              : Color.Purple,
                        },
                      },
                      { text: item.cardSubtitle.split("/")[0]?.trim() || "" },
                    ]
                  : undefined
              }
              detail={
                <List.Item.Detail
                  markdown={detailMarkdown}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="分类" text={item.typeName} />
                      {item.year && <List.Item.Detail.Metadata.Label title="年份" text={item.year} />}
                      <List.Item.Detail.Metadata.Label
                        title="评分"
                        text={`⭐ ${item.ratingStr}`}
                      />
                      <List.Item.Detail.Metadata.Separator />
                      <List.Item.Detail.Metadata.Label title="详细信息" text={item.cardSubtitle} />
                      <List.Item.Detail.Metadata.Link title="豆瓣链接" target={item.url} text="打开条目" />
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <ActionPanel.Section title="操作">
                    <Action.OpenInBrowser url={item.url} />
                    <Action
                      title={isShowingDetail ? "隐藏详情面板" : "展开详情面板"}
                      icon={Icon.Sidebar}
                      shortcut={{ modifiers: ["cmd"], key: "d" }}
                      onAction={() => setIsShowingDetail(!isShowingDetail)}
                    />
                    <Action.OpenInBrowser
                      title="查看热门短评"
                      url={`${item.url}comments`}
                      icon={Icon.Bubble}
                      shortcut={{ modifiers: ["opt"], key: "enter" }}
                    />
                  </ActionPanel.Section>
                  <ActionPanel.Section title="快捷复制">
                    <Action.CopyToClipboard
                      title="复制豆瓣链接"
                      content={item.url}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="复制条目名称与评分"
                      content={`${item.title} ${item.year ? `(${item.year})` : ""} ⭐ ${item.ratingStr}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                  </ActionPanel.Section>
                  <ActionPanel.Section title="兜底搜索">
                    <Action.OpenInBrowser
                      title={`在豆瓣全网搜索「${searchText}」`}
                      url={fallbackSearchUrl}
                      icon={Icon.Globe}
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
