export default async function handler(req, res) {
  if (req.method === "GET") {
    if (req.query["hub.verify_token"] === process.env.VERIFY_TOKEN) {
      return res.status(200).send(req.query["hub.challenge"]);
    }
    return res.status(403).send("no");
  }

  const SYSTEM_TOKEN = process.env.INSTAGRAM_TOKEN;
  const entry = req.body?.entry?.[0];
  const msg = entry?.messaging?.[0];

  if (msg?.message?.text && msg.sender?.id) {
    // نجيبو Page Token من System Token
    const r = await fetch(`https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token&access_token=${SYSTEM_TOKEN}`);
    const j = await r.json();
    const pageToken = j.data?.[0]?.access_token || SYSTEM_TOKEN;

    await fetch(`https://graph.facebook.com/v21.0/me/messages?access_token=${pageToken}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: msg.sender.id },
        message: { text: "وعليكم السلام" }
      })
    });
  }

  return res.status(200).send("ok");
}
