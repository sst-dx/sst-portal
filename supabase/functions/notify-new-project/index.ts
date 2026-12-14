import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const { id } = await req.json();
    if (!id) return new Response("no id", { status: 400 });
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    // 1案件につき1回だけ送る（先に印を付けた人だけが送信）
    const { data: rows, error } = await sb.from("projects")
      .update({ line_notified_at: new Date().toISOString() })
      .eq("id", id).is("line_notified_at", null).select("*");
    if (error) return new Response(error.message, { status: 500 });
    if (!rows || rows.length === 0) return new Response("already", { status: 200 });
    const p: any = rows[0];
    // 受付＝案件を登録した人（created_by）の表示名
    let who = "";
    if (p.created_by) {
      const { data: u } = await sb.auth.admin.getUserById(p.created_by);
      who = u?.user?.user_metadata?.display_name || u?.user?.email?.split("@")[0] || "";
    }
    const text = ["🆕 新着案件", p.number || "", "お客様：" + (p.customer_name || "（未入力）"), "内容：" + (p.summary || "（未入力）"), who ? "受付：" + who : "", "", "https://sst-dx.github.io/sst-portal/portal_v12.html"].filter((s, i) => s !== "" || i === 5).join("\n");
    const res = await fetch("https://api.line.me/v2/bot/message/broadcast", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + Deno.env.get("LINE_CHANNEL_TOKEN") },
      body: JSON.stringify({ messages: [{ type: "text", text }] }),
    });
    if (!res.ok) {
      await sb.from("projects").update({ line_notified_at: null }).eq("id", id);
      return new Response("line error " + res.status + " " + (await res.text()), { status: 502 });
    }
    return new Response("sent", { status: 200 });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
});
