export default async function handler(req, res) {
  const token = process.env.INSTAGRAM_TOKEN;
  const r = await fetch("https://graph.facebook.com/v21.0/me?fields=id,username&access_token=" + token);
  const data = await r.json();
  return res.status(200).json(data);
}
