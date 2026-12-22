// 案件の編集通知の本文を作る（LINEに送る文字だけを組み立てる。送信はしない）
export type Change = { field: string; before: unknown; after: unknown };
export type Item = { id: string; number?: string | null; customer_name?: string | null; hq_staff?: string | null; changes: Change[] };

const LABEL: Record<string, string> = {
  status: "ステータス",
  cancel_reason: "キャンセル理由",
  hq_staff: "担当営業",
  maker_staff: "製作担当",
  customer_name: "お客様",
  summary: "内容",
  amount: "金額",
  delivery_date: "納品予定日",
  site_visit_at: "現場確認",
  department: "部署",
  notes: "メモ",
};
const WD = ["日", "月", "火", "水", "木", "金", "土"];
const MAX_ITEMS = 10;
const BASE = "https://sst-dx.github.io/sst-portal/";

function oneLine(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

export function fmtValue(field: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "（なし）";
  if (field === "amount") {
    const n = Number(v);
    if (n === 0) return "（なし）"; // ポータルでも¥0は未入力扱い
    return isNaN(n) ? String(v) : "¥" + n.toLocaleString("ja-JP");
  }
  if (field === "delivery_date") {
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return `${+m[1]}/${+m[2]}/${+m[3]}（${WD[d.getUTCDay()]}）`;
    }
  }
  if (field === "site_visit_at") {
    const t = new Date(String(v));
    if (!isNaN(t.getTime())) {
      const j = new Date(t.getTime() + 9 * 3600 * 1000); // 日本時間
      const hh = String(j.getUTCHours()).padStart(2, "0"), mm = String(j.getUTCMinutes()).padStart(2, "0");
      return `${j.getUTCMonth() + 1}/${j.getUTCDate()}（${WD[j.getUTCDay()]}）${hh}:${mm}`;
    }
  }
  if (field === "summary") return oneLine(String(v), 40);
  if (field === "notes") return oneLine(String(v), 100);
  return oneLine(String(v), 60);
}

export function changeLine(c: Change): string {
  const label = LABEL[c.field] || c.field;
  // メモとキャンセル理由は変更後だけを載せる
  if (c.field === "notes") return `・メモを更新：${fmtValue("notes", c.after)}`;
  if (c.field === "cancel_reason") return `・${label}：${fmtValue(c.field, c.after)}`;
  return `・${label}：${fmtValue(c.field, c.before)} → ${fmtValue(c.field, c.after)}`;
}

// 誰宛ての案件か分かるように担当営業を出す（2026-12-21 石川さん要望・isseiさん決定）
export function staffText(i: Item): string {
  const s = String(i.hq_staff || "").trim();
  return "担当：" + (s || "未選択");
}

// ステータスの変更は社内LINEに流さない（2026-12-22 isseiさん決定）。キャンセル理由はステータスと一緒に変わるので同じ扱い
// ステータスだけが変わった更新は送らない。ほかの項目も変わったときは、その項目だけを載せる
const QUIET = new Set(["status", "cancel_reason"]);

export function buildText(items: Item[], who: string): string {
  const list = items
    .filter((i) => i && Array.isArray(i.changes))
    .map((i) => ({ ...i, changes: i.changes.filter((c) => c && !QUIET.has(c.field)) }))
    .filter((i) => i.changes.length);
  if (!list.length) return "";
  const head = (i: Item) => [i.number || "", i.customer_name || "（お客様未入力）"].filter(Boolean).join("　");
  const lines: string[] = [];
  if (list.length === 1) {
    const i = list[0];
    lines.push("✏️ 案件の更新", head(i), staffText(i), ...i.changes.map(changeLine));
    if (who) lines.push("更新：" + who);
    lines.push("", "📱 スマホで開く", BASE + "mobile.html#pj=" + i.id, "💻 パソコンで開く", BASE + "portal_v12.html#pj=" + i.id);
  } else {
    lines.push(`✏️ 案件の更新（${list.length}件）`);
    for (const i of list.slice(0, MAX_ITEMS)) {
      lines.push("", "■ " + head(i) + "（" + staffText(i) + "）", ...i.changes.map(changeLine), "📱 " + BASE + "mobile.html#pj=" + i.id);
    }
    if (list.length > MAX_ITEMS) lines.push("", `ほか${list.length - MAX_ITEMS}件`);
    if (who) lines.push("", "更新：" + who);
  }
  const text = lines.join("\n");
  return text.length > 4900 ? text.slice(0, 4900) + "…" : text;
}
