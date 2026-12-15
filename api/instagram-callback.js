export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.status(400).json({ error: "no code" });

  const params = new URLSearchParams({
    client_id: "1716912763348473",
    client_secret: process.env.META_APP_SECRET,
    redirect_uri: "https://jbr-site.vercel.app/jbr-site-index.html",
    code: code
  });

  const r = await fetch("https://graph.facebook.com/v21.0/oauth/access_token?" + params.toString());
  const data = await r.json();
  return res.status(200).json(data);
}
