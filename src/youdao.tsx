import {
  List,
  ActionPanel,
  Action,
  Icon,
  showToast,
  Toast,
} from "@raycast/api";
import { useState, useEffect, useCallback, useRef } from "react";

interface TranslationDetail {
  ukphone?: string;
  usphone?: string;
  definitions: string[];
  fanyiTran?: string;
  fanyiType?: string;
  examples: Array<{ sentence: string; translation: string }>;
}

interface TranslationEntry {
  entry: string;
  explain: string;
  detail?: TranslationDetail;
}

interface SuggestResponse {
  data?: {
    entries?: Array<{
      entry?: string;
      explain?: string;
    }>;
  };
}

interface SimpleWord {
  ukphone?: string;
  usphone?: string;
}

interface EcTr {
  pos?: string;
  tran?: string;
}

interface EcWord {
  ukphone?: string;
  usphone?: string;
  trs?: EcTr[];
}

interface CeTr {
  "#text"?: string;
  "#tran"?: string;
}

interface CeWord {
  trs?: CeTr[];
}

interface SentencePair {
  sentence?: string;
  "sentence-translation"?: string;
}

interface JsonApiResponse {
  simple?: {
    word?: SimpleWord | SimpleWord[];
  };
  ec?: {
    word?: EcWord | EcWord[];
  };
  ce?: {
    word?: CeWord | CeWord[];
  };
  fanyi?: {
    tran?: string;
    type?: string;
  };
  blng_sents_part?: {
    "sentence-pair"?: SentencePair[];
  };
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function firstOrSelf<T>(value: T | T[] | undefined): T | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function ensureJsonResponse(res: Response, label: string): void {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(`${label}返回了非 JSON 响应，请稍后重试或前往网页版`);
  }
}

function parseJsonApiDetail(data: JsonApiResponse): {
  detail?: TranslationDetail;
  fallbackEntries: TranslationEntry[];
} {
  const simpleWord = firstOrSelf(data.simple?.word);
  const ecWord = firstOrSelf(data.ec?.word);
  const ceWord = firstOrSelf(data.ce?.word);

  const ukphone = simpleWord?.ukphone || ecWord?.ukphone || undefined;
  const usphone = simpleWord?.usphone || ecWord?.usphone || undefined;

  const definitions: string[] = [];
  const fallbackEntries: TranslationEntry[] = [];

  if (ecWord?.trs && Array.isArray(ecWord.trs)) {
    for (const tr of ecWord.trs) {
      const tran = tr.tran?.trim();
      if (!tran) continue;
      const pos = tr.pos?.trim();
      definitions.push(pos ? `${pos} ${tran}` : tran);
    }
  }

  if (ceWord?.trs && Array.isArray(ceWord.trs)) {
    for (const tr of ceWord.trs) {
      const text = tr["#text"]?.trim();
      const tran = tr["#tran"]?.trim();
      if (!text && !tran) continue;
      definitions.push(text && tran ? `${text}（${tran}）` : text || tran || "");
    }
  }

  const fanyiTran = data.fanyi?.tran?.trim() || undefined;
  const fanyiType = data.fanyi?.type?.trim() || undefined;

  const rawPairs = data.blng_sents_part?.["sentence-pair"];
  const examples: Array<{ sentence: string; translation: string }> = [];
  if (Array.isArray(rawPairs)) {
    for (const pair of rawPairs.slice(0, 3)) {
      const sentence = pair.sentence?.trim();
      const translation = pair["sentence-translation"]?.trim();
      if (sentence && translation) {
        examples.push({ sentence, translation });
      }
    }
  }

  const hasDetail = Boolean(
    ukphone || usphone || definitions.length > 0 || fanyiTran || examples.length > 0
  );
  const detail: TranslationDetail | undefined = hasDetail
    ? {
        ukphone,
        usphone,
        definitions,
        fanyiTran,
        fanyiType,
        examples,
      }
    : undefined;

  if (fanyiTran) {
    fallbackEntries.push({
      entry: fanyiTran,
      explain: fanyiType ? `整句翻译 (${fanyiType})` : "整句翻译",
      detail,
    });
  }

  if (ceWord?.trs && Array.isArray(ceWord.trs)) {
    for (const tr of ceWord.trs) {
      const text = tr["#text"]?.trim();
      if (!text) continue;
      const tran = tr["#tran"]?.trim() || "汉英释义";
      fallbackEntries.push({
        entry: text,
        explain: tran,
        detail,
      });
    }
  } else if (ecWord?.trs && Array.isArray(ecWord.trs)) {
    for (const tr of ecWord.trs) {
      const tran = tr.tran?.trim();
      if (!tran) continue;
      const pos = tr.pos?.trim();
      fallbackEntries.push({
        entry: pos ? `${pos} ${tran}` : tran,
        explain: "英汉释义",
        detail,
      });
    }
  }

  return { detail, fallbackEntries };
}

function buildDetailMarkdown(item: TranslationEntry, query: string): string {
  const detail = item.detail;
  const lines: string[] = [];

  lines.push(`# ${item.entry}`);
  if (item.explain) {
    lines.push(`**${item.explain}**`);
  }

  if (detail?.ukphone || detail?.usphone) {
    const phones: string[] = [];
    if (detail.ukphone) phones.push(`英 /${detail.ukphone}/`);
    if (detail.usphone) phones.push(`美 /${detail.usphone}/`);
    lines.push("");
    lines.push(`**音标**：${phones.join("  |  ")}`);
  }

  if (detail?.fanyiTran && detail.fanyiTran !== item.entry) {
    lines.push("");
    lines.push("### 整句翻译");
    lines.push(detail.fanyiTran);
  }

  if (detail && detail.definitions.length > 0) {
    lines.push("");
    lines.push("### 词典释义");
    for (const def of detail.definitions) {
      lines.push(`- ${def}`);
    }
  }

  if (detail && detail.examples.length > 0) {
    lines.push("");
    lines.push("### 双语例句");
    for (const ex of detail.examples) {
      lines.push(`- ${ex.sentence}\n  ${ex.translation}`);
    }
  }

  if (lines.length === 1 && query.trim()) {
    lines.push("");
    lines.push(`查询词：${query.trim()}`);
  }

  return lines.join("\n");
}

export default function YoudaoCommand() {
  const [searchText, setSearchText] = useState("");
  const [entries, setEntries] = useState<TranslationEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isShowingDetail, setIsShowingDetail] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const fetchTranslation = useCallback(async (text: string) => {
    abortControllerRef.current?.abort();
    const trimmed = text.trim();

    if (!trimmed) {
      requestIdRef.current += 1;
      setEntries([]);
      setIsLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    const qEncoded = encodeURIComponent(trimmed);
    const suggestUrl = `https://dict.youdao.com/suggest?q=${qEncoded}&num=6&doctype=json`;
    const jsonApiUrl = `https://dict.youdao.com/jsonapi_s?doctype=json&jsonversion=4&q=${qEncoded}`;
    const headers = {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    };

    try {
      const [suggestResult, jsonApiResult] = await Promise.allSettled([
        fetch(suggestUrl, { signal: controller.signal, headers }).then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          ensureJsonResponse(res, "有道联想接口");
          return (await res.json()) as SuggestResponse;
        }),
        fetch(jsonApiUrl, { signal: controller.signal, headers }).then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          ensureJsonResponse(res, "有道词典接口");
          return (await res.json()) as JsonApiResponse;
        }),
      ]);

      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }

      const suggestFailed = suggestResult.status === "rejected";
      const jsonApiFailed = jsonApiResult.status === "rejected";

      if (suggestFailed && jsonApiFailed) {
        const firstErr = suggestResult.reason;
        if (isAbortError(firstErr) && isAbortError(jsonApiResult.reason)) {
          return;
        }
        throw firstErr;
      }

      const rawSuggestEntries =
        suggestResult.status === "fulfilled" ? suggestResult.value.data?.entries || [] : [];
      const parsedJsonApi =
        jsonApiResult.status === "fulfilled"
          ? parseJsonApiDetail(jsonApiResult.value)
          : { detail: undefined, fallbackEntries: [] };

      const suggestEntries: TranslationEntry[] = rawSuggestEntries
        .filter((item): item is { entry: string; explain: string } =>
          Boolean(item.entry && item.explain)
        )
        .map((item, idx) => ({
          entry: item.entry,
          explain: item.explain,
          detail: idx === 0 ? parsedJsonApi.detail : undefined,
        }));

      if (suggestEntries.length > 0) {
        setEntries(suggestEntries);
      } else {
        setEntries(parsedJsonApi.fallbackEntries);
      }
    } catch (e: unknown) {
      if (isAbortError(e) || requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      const message = e instanceof Error ? e.message : String(e);
      await showToast({
        style: Toast.Style.Failure,
        title: "翻译查询失败",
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
      void fetchTranslation(searchText);
    }, 150);
    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [searchText, fetchTranslation]);

  const hasAnyDetail = entries.some((item) => Boolean(item.detail));
  const webDictUrl = `https://dict.youdao.com/search?q=${encodeURIComponent(searchText)}`;

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="输入单词或句子进行有道翻译..."
      throttle
      isShowingDetail={isShowingDetail && hasAnyDetail}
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
            key={`${item.entry}-${idx}`}
            icon={Icon.Text}
            title={item.entry}
            subtitle={!isShowingDetail || !item.detail ? item.explain : undefined}
            detail={
              item.detail ? (
                <List.Item.Detail markdown={buildDetailMarkdown(item, searchText)} />
              ) : undefined
            }
            actions={
              <ActionPanel>
                <Action.CopyToClipboard
                  title="复制释义"
                  content={
                    item.explain === "整句翻译" ||
                    item.explain.startsWith("整句翻译 (") ||
                    item.explain === "英汉释义"
                      ? item.entry
                      : item.explain
                  }
                />
                {hasAnyDetail && (
                  <Action
                    title={isShowingDetail ? "隐藏详情面板" : "查看音标与例句"}
                    icon={Icon.Sidebar}
                    shortcut={{ modifiers: ["cmd"], key: "d" }}
                    onAction={() => setIsShowingDetail((prev) => !prev)}
                  />
                )}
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
