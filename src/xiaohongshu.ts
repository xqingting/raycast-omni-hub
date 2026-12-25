import { open, showHUD } from "@raycast/api";

interface Arguments {
  query: string;
}

export default async function Command(props: { arguments: Arguments }) {
  const { query } = props.arguments;
  if (!query) return;
  await open(`https://www.xiaohongshu.com/search_result/?keyword=${encodeURIComponent(query)}`);
  await showHUD(`正在小红书搜索: ${query}`);
}
