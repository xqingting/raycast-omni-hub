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
import { useState, useEffect, useCallback, useRef } from "react";

interface DoubanItem {
  id: string;
  title: string;
  originalTitle?: string;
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
}

interface DoubanRating {
  value?: number;
  count?: number;
}

interface DoubanTarget {
  id?: string | number;
  title?: string;
  original_title?: string;
  year?: string | number;
  rating?: DoubanRating;
  card_subtitle?: string;
  cover_url?: string;
  abstract?: string;
}

interface DoubanRawEntry {
  target?: DoubanTarget;
  target_type?: string;
  type_name?: string;
}

interface DoubanResponse {
  subjects?: {
    items?: DoubanRawEntry[];
  };
  items?: DoubanRawEntry[];
}

const USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export default function Command() {
  const [searchText, setSearchText] = useState("");
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState<DoubanItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isShowingDetail, setIsShowingDetail] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const fetchDouban = useCallback(async (query: string, cat: string) => {
    abortControllerRef.current?.abort();
    const trimmed = query.trim();

    if (!trimmed) {
      requestIdRef.current += 1;
      setItems([]);
      setIsLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    const qEncoded = encodeURIComponent(trimmed);
    const apiUrl =
      cat === "all"
        ? `https://m.douban.com/rexxar/api/v2/search?q=${qEncoded}`
        : `https://m.douban.com/rexxar/api/v2/search/${cat}?q=${qEncoded}`;

    try {
      const res = await fetch(apiUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent": USER_AGENT,
          Referer: "https://m.douban.com",
          Accept: "application/json, text/plain, */*",
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("豆瓣返回了非 JSON 响应（可能暂时触发了站点限制），请稍后重试或前往网页搜索");
      }

      const data = (await res.json()) as DoubanResponse;
      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }

      const rawItems: DoubanRawEntry[] =
        cat === "all" ? data.subjects?.items || [] : data.items || [];

      const parsed: DoubanItem[] = [];
      for (const it of rawItems) {
        const t = it.target;
        if (!t || !t.id) continue;
        const sid = String(t.id);
        const itemCat = it.target_type || cat;
        const ratingVal = t.rating?.value || 0;
        const count = t.rating?.count || 0;

        let ratingStr = "暂无评分";
        if (ratingVal > 0) {
          const countStr =
            count >= 10000
              ? ` (${(count / 10000).toFixed(1)}万人)`
              : count > 0
              ? ` (${count}人)`
              : "";
          ratingStr = `${ratingVal.toFixed(1)}分${countStr}`;
        }

        const urlCat =
          itemCat === "tv"
            ? "movie"
            : ["movie", "book", "music"].includes(itemCat)
            ? itemCat
            : "www";
        const webUrl =
          urlCat === "www"
            ? `https://www.douban.com/subject/${sid}/`
            : `https://${urlCat}.douban.com/subject/${sid}/`;

        parsed.push({
          id: sid,
          title: t.title || "未知条目",
          originalTitle: t.original_title,
          type: itemCat,
          typeName: it.type_name || (itemCat === "movie" ? "电影" : itemCat === "book" ? "图书" : "音乐"),
          year: t.year ? String(t.year) : undefined,
          rating: ratingVal,
          ratingCount: count,
          ratingStr,
          cardSubtitle: t.card_subtitle || "",
          coverUrl: t.cover_url || "",
          url: webUrl,
          abstract: t.abstract || "",
        });
      }

      setItems(parsed);
    } catch (e: unknown) {
      if (isAbortError(e) || requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      const message = e instanceof Error ? e.message : String(e);
      await showToast({
        style: Toast.Style.Failure,
        title: "搜索请求失败",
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
      void fetchDouban(searchText, category);
    }, 200);
    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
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

${item.abstract ? `**简介**：\n> ${item.abstract}` : ""}

---
[🔗 在豆瓣网页中打开详情](${item.url})
`;

          return (
            <List.Item
              key={item.id}
              id={item.id}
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
                            item.type === "movie" || item.type === "tv"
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
