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
  let handle = "";
  try {
    const a = await fetch("https://graph.facebook.com/v21.0/me/accounts?fields=instagram_business_account{username}&access_token=" + encodeURIComponent(data.access_token));
    const accounts = await a.json();
    const page = (accounts.data || []).find(p => p.instagram_business_account && p.instagram_business_account.username);
    if (page) handle = page.instagram_business_account.username;
  } catch (e) {}
  const back = "/jbr-site-index.html?page=dashboard&connected=1" + (handle ? "&handle=" + encodeURIComponent(handle) : "");
  return res.redirect(302, back);
}
