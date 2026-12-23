export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.redirect(302, "/jbr-site-index.html?page=dashboard");
  const redirect_uri = "https://jbr-site.vercel.app/api/instagram-callback";
  const client_id = "1716912763348473";
  const client_secret = process.env.APP_SECRET || process.env.FACEBOOK_APP_SECRET || process.env.META_APP_SECRET;
  const tokenUrl = "https://graph.facebook.com/v21.0/oauth/access_token?client_id=" + client_id + "&redirect_uri=" + encodeURIComponent(redirect_uri) + "&client_secret=" + client_secret + "&code=" + encodeURIComponent(code);
  const r = await fetch(tokenUrl);
  const data = await r.json();
  if (!data.access_token) return res.redirect(302, "/jbr-site-index.html?page=dashboard&connected=0");
  let handle = "", igId = "", pageToken = "";
  try {
    const a = await fetch("https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=" + encodeURIComponent(data.access_token));
    const accounts = await a.json();
    const page = (accounts.data || []).find(p => p.instagram_business_account && p.instagram_business_account.id);
    if (page) { handle = page.instagram_business_account.username || ""; igId = page.instagram_business_account.id; pageToken = page.access_token || ""; }
  } catch (e) {}
  if (igId && pageToken) {
    try {
      const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
      if (url && key) {
        const H = { apikey: key, authorization: "Bearer " + key, "content-type": "application/json" };
        const rr = await fetch(url + "/rest/v1/jbr_bots?select=ig_id,data", { headers: H });
        const rows = await rr.json().catch(() => []);
        const merged = {};
        for (const x of rows || []) if (x.ig_id !== "__debug") Object.assign(merged, x.data || {});
        merged.blockedWords = [...new Set((rows || []).flatMap(x => (x.data && x.data.blockedWords) || []))];
        merged.commentSettings = {};
        for (const x of rows || []) for (const k in ((x.data && x.data.commentSettings) || {})) merged.commentSettings[k] = merged.commentSettings[k] || x.data.commentSettings[k];
        const fresh = { ...merged, igId, token: pageToken, handle, connected: true };
        for (const id of [igId, "default"]) {
          await fetch(url + "/rest/v1/jbr_bots?on_conflict=ig_id", { method: "POST", headers: { ...H, prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{ ig_id: id, data: fresh }]) });
        }
      }
    } catch (e) {}
    res.setHeader("Set-Cookie", [
      "jbr_ig_token=" + encodeURIComponent(pageToken) + "; Path=/; Max-Age=5184000; SameSite=Lax",
      "jbr_ig_id=" + encodeURIComponent(igId) + "; Path=/; Max-Age=5184000; SameSite=Lax"
    ]);
  }
  const back = "/jbr-site-index.html?page=dashboard&connected=1" + (handle ? "&handle=" + encodeURIComponent(handle) : "");
  return res.redirect(302, back);
}
