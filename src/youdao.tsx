import {
  List,
  ActionPanel,
  Action,
  Icon,
  showToast,
  Toast,
} from "@raycast/api";
import { useState, useEffect, useCallback } from "react";

interface TranslationEntry {
  entry: string;
  explain: string;
}

export default function YoudaoCommand() {
  const [searchText, setSearchText] = useState("");
  const [entries, setEntries] = useState<TranslationEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchTranslation = useCallback(async (text: string) => {
    if (!text.trim()) {
      setEntries([]);
      return;
    }

    setIsLoading(true);
    const qEncoded = encodeURIComponent(text.trim());
    const url = `https://dict.youdao.com/suggest?q=${qEncoded}&num=6&doctype=json`;

    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as any;
      const rawEntries = data.data?.entries || [];
      setEntries(rawEntries);
    } catch (e: any) {
      showToast({
        style: Toast.Style.Failure,
        title: "翻译查询失败",
        message: String(e.message || e),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTranslation(searchText);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchText, fetchTranslation]);

  const webDictUrl = `https://dict.youdao.com/search?q=${encodeURIComponent(searchText)}`;

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="输入单词或句子进行有道翻译..."
      throttle
    >
      {entries.length === 0 && searchText.trim() && !isLoading ? (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title={`未找到「${searchText}」的词典释义`}
          description="按回车前往有道词典网页版查看全文翻译"
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="在有道词典网页中查看" url={webDictUrl} />
            </ActionPanel>
          }
        />
      ) : (
        entries.map((item, idx) => (
          <List.Item
            key={idx}
            icon={Icon.Text}
            title={item.entry}
            subtitle={item.explain}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard
                  title="复制释义"
                  content={item.explain}
                />
                <Action.CopyToClipboard
                  title="复制单词与释义"
                  content={`${item.entry} : ${item.explain}`}
                  shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                />
                <Action.OpenInBrowser
                  title="在有道词典网页查看详情"
                  url={`https://dict.youdao.com/search?q=${encodeURIComponent(item.entry)}`}
                  shortcut={{ modifiers: ["opt"], key: "enter" }}
                />
              </ActionPanel>
            }
          />
        ))
      )}
    </List>
  );
}
