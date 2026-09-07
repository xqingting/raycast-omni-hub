import { open, showHUD } from "@raycast/api";

interface Arguments {
  query: string;
}

export default async function Command(props: { arguments: Arguments }) {
  const { query } = props.arguments;
  if (!query) return;
  await open(`https://www.alipansou.com/search?k=${encodeURIComponent(query)}`);
  await showHUD(`正在阿里盘搜索: ${query}`);
}
