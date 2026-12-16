export default function handler(req, res) {
  const APP_ID = "1716912763348473";
  const REDIRECT = "https://jbr-site.vercel.app/api/instagram-callback";
  const url = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${APP_ID}&redirect_uri=${encodeURIComponent(REDIRECT)}&scope=instagram_basic,instagram_manage_messages,pages_show_list,business_management&response_type=code`;
  res.redirect(url);
}
