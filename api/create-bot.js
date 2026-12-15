export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { storeName, description, welcome, products, faq } = req.body || {};
  const prompt = `أنت مساعد متجر ${storeName || ''}. الوصف: ${description || ''}. رسالة الترحيب: ${welcome || ''}. المنتجات والأسعار: ${products || ''}. الأسئلة الشائعة: ${faq || ''}. أجب باللغة العربية الفصحى فقط، أو بالإنجليزية كاملة إذا كتب العميل بالإنجليزية. لا تطلب رقم الهاتف للحجز، وجه العميل للتسجيل في الموقع والضغط على Connect Instagram.`;
  try {
    const r = await fetch('https://api.sendpulse.com/whatsapp/bots', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.SENDPULSE_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: storeName, prompt })
    });
    const data = await r.json();
    return res.status(200).json({ ok: true, data, prompt });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e) });
  }
}
