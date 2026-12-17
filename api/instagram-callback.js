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

  let handle = "";
  try {
    const a = await fetch("https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{username},connected_instagram_account{username}&access_token=" + encodeURIComponent(data.access_token));
    const accounts = await a.json();
    for (const page of (accounts.data || [])) {
      if (page.instagram_business_account?.username) { handle = page.instagram_business_account.username; break; }
      if (page.connected_instagram_account?.username) { handle = page.connected_instagram_account.username; break; }
      if (page.id && page.access_token) {
        const p = await fetch("https://graph.facebook.com/v21.0/" + page.id + "?fields=instagram_business_account{username},connected_instagram_account{username}&access_token=" + encodeURIComponent(page.access_token));
        const pj = await p.json();
        if (pj.instagram_business_account?.username) { handle = pj.instagram_business_account.username; break; }
        if (pj.connected_instagram_account?.username) { handle = pj.connected_instagram_account.username; break; }
      }
    }
  } catch (e) {}

  const back = "/jbr-site-index.html?page=dashboard&connected=1" + (handle ? "&handle=" + encodeURIComponent(handle) : "");
  return res.redirect(302, back);
}
