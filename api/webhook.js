export default async function handler(req, res) {
  if (req.method === "GET") {
    if (req.query["hub.verify_token"] === "JBR123") {
      return res.status(200).send(req.query["hub.challenge"]);
    }
    return res.status(403).send("no");
  }
  const token = process.env.INSTAGRAM_TOKEN;
  const entry = req.body?.entry?.[0];
  const msg = entry?.messaging?.[0];
  if (msg?.message?.text && msg.sender?.id) {
    await fetch("https://graph.facebook.com/v21.0/me/messages?access_token=" + token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: msg.sender.id },
        message: { text: "وصلات رسالتك، شكرا لك. سجل من هنا و نتواصلو معاك: https://jbr-site.vercel.app/jbr-site-index.html" }
      })
    });
  }
  return res.status(200).send("ok");
}
