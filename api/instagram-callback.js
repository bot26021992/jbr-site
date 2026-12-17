export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.status(400).json({ error: "no code" });
  const redirect_uri = "https://jbr-site.vercel.app/api/instagram-callback";
  const client_id = "1716912763348473";
  const client_secret = process.env.APP_SECRET || process.env.FACEBOOK_APP_SECRET || process.env.META_APP_SECRET;
  const tokenUrl = "https://graph.facebook.com/v21.0/oauth/access_token?client_id=" + client_id + "&redirect_uri=" + encodeURIComponent(redirect_uri) + "&client_secret=" + client_secret + "&code=" + encodeURIComponent(code);
  const r = await fetch(tokenUrl);
  const data = await r.json();
  if (!data.access_token) return res.status(400).json(data);
  let handle = ""; let igId = "";
  try {
    const a = await fetch("https://graph.facebook.com/v21.0/me/accounts?fields=instagram_business_account{id,username}&access_token=" + encodeURIComponent(data.access_token));
    const accounts = await a.json();
    const page = (accounts.data || []).find(p => p.instagram_business_account && p.instagram_business_account.username);
    if (page) { handle = page.instagram_business_account.username; igId = page.instagram_business_account.id; }
  } catch (e) {}
  const back = "/jbr-site-index.html?page=dashboard&connected=1" + (handle ? "&handle=" + encodeURIComponent(handle) : "");
  res.setHeader("Set-Cookie",["jbr_ig_token="+encodeURIComponent(data.access_token)+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=5184000","jbr_ig_id="+encodeURIComponent(igId)+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=5184000"]); return res.redirect(302, back);
}
