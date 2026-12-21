import { createClient } from "npm:@supabase/supabase-js@2";
import { buildText } from "./format.ts";

// 案件の編集通知。トリガーが project_edit_notices に入れた行の id だけを受け取り、
// 中身はDBから読む（外から任意の文を送らせないため）。1行につき1回だけ送る。
Deno.serve(async (req) => {
  try {
    const { notice_id } = await req.json();
    if (!notice_id) return new Response("no notice_id", { status: 400 });
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: rows, error } = await sb.from("project_edit_notices")
      .update({ claimed_at: new Date().toISOString() })
      .eq("id", notice_id).is("claimed_at", null).select("*");
    if (error) return new Response(error.message, { status: 500 });
    if (!rows || rows.length === 0) return new Response("already", { status: 200 });
    const n: any = rows[0];
    let who = "";
    if (n.editor) {
      const { data: u } = await sb.auth.admin.getUserById(n.editor);
      who = u?.user?.user_metadata?.display_name || u?.user?.email?.split("@")[0] || "";
    }
    const text = buildText(n.items || [], who);
    if (!text) {
      await sb.from("project_edit_notices").update({ result: "empty" }).eq("id", notice_id);
      return new Response("empty", { status: 200 });
    }
    const gid = Deno.env.get("LINE_GROUP_ID");
    const res = await fetch(gid ? "https://api.line.me/v2/bot/message/push" : "https://api.line.me/v2/bot/message/broadcast", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + Deno.env.get("LINE_CHANNEL_TOKEN") },
      body: JSON.stringify(gid ? { to: gid, messages: [{ type: "text", text }] } : { messages: [{ type: "text", text }] }),
    });
    if (!res.ok) {
      const msg = "line error " + res.status + " " + (await res.text());
      await sb.from("project_edit_notices").update({ result: msg.slice(0, 500) }).eq("id", notice_id);
      return new Response(msg, { status: 502 });
    }
    await sb.from("project_edit_notices").update({ sent_at: new Date().toISOString(), result: "sent" }).eq("id", notice_id);
    return new Response("sent", { status: 200 });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
});
