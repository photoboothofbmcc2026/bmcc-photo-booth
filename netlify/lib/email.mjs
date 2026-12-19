// The guest email: dark red card with gold double border, matching the photo.
// Images are embedded (cid:) so the email has no outside links or remote images.
// Web fonts load where the mail app allows it (Apple Mail, iOS Mail); elsewhere the fallbacks keep the same feel.

const year = () => new Date().getFullYear();

export function buildEmail() {
  const subject = "Christmas Photos from BMCC";
  const text = [
    "Merry Christmas from Boulder Mountain!",
    "",
    "Your photo from tonight is attached. We're so glad you were with us,",
    "and we hope you have a wonderful Christmas.",
    "",
    "Boulder Mountain",
    "",
    "You're receiving this one-time email because you asked for your photo at our Christmas photo booth.",
  ].join("\n");

  const serif = "'Lora', Georgia, 'Times New Roman', serif";
  const sans = "'Poppins', 'Helvetica Neue', Helvetica, Arial, sans-serif";
  const caps = "'Montserrat', 'Helvetica Neue', Helvetica, Arial, sans-serif";

  const html = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light">
<title>${subject}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,500&family=Montserrat:wght@600&family=Poppins:wght@400;500&display=swap');
body{margin:0;padding:0;background:#140306}
@media (max-width:620px){.card{width:100%!important}.pad{padding-left:22px!important;padding-right:22px!important}.caps{font-size:15px!important;letter-spacing:3px!important}.foot{font-size:11px!important;letter-spacing:2px!important}}
</style></head>
<body style="margin:0;padding:0;background:#140306">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Your Christmas photo from Boulder Mountain is attached.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#140306">
<tr><td align="center" style="padding:28px 12px">
  <table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#2a0609;border:3px solid #c9a24f">
  <tr><td style="padding:7px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #8c6b30;background:#2a0609">
    <tr><td class="pad" align="center" style="padding:40px 44px 8px">
      <img src="cid:bm-icon" width="112" height="42" alt="Boulder Mountain" style="display:block;border:0;width:112px;height:auto">
    </td></tr>
    <tr><td class="pad" align="center" style="padding:14px 44px 0;font-family:${serif};font-style:italic;font-weight:500;font-size:34px;line-height:1.1;color:#e6c780">Christmas at</td></tr>
    <tr><td class="pad caps" align="center" style="padding:8px 44px 0;font-family:${caps};font-weight:600;font-size:19px;letter-spacing:6px;color:#ffffff">BOULDER MOUNTAIN</td></tr>
    <tr><td align="center" style="padding:18px 0 0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="140" height="1" style="width:140px;height:1px;line-height:1px;font-size:0;background:#c9a24f">&nbsp;</td></tr></table></td></tr>
    <tr><td class="pad" align="center" style="padding:26px 44px 0;font-family:${sans};font-weight:500;font-size:22px;line-height:1.3;color:#ffffff">Merry Christmas!</td></tr>
    <tr><td class="pad" align="center" style="padding:10px 44px 0;font-family:${sans};font-size:16px;line-height:1.6;color:#f2e6cf">Your photo from tonight is below and attached. We're so glad you were with us, and we hope you have a wonderful Christmas.</td></tr>
    <tr><td class="pad" align="center" style="padding:28px 44px 0">
      <img src="cid:bm-photo" width="500" alt="Your Christmas photo" style="display:block;border:2px solid #c9a24f;width:100%;max-width:500px;height:auto">
    </td></tr>
    <tr><td class="pad foot" align="center" style="padding:30px 44px 0;font-family:${caps};font-weight:600;font-size:12px;letter-spacing:4px;color:#e6c780">BOULDER MOUNTAIN &nbsp;&middot;&nbsp; CHRISTMAS ${year()}</td></tr>
    <tr><td class="pad" align="center" style="padding:14px 44px 36px;font-family:${sans};font-size:12px;line-height:1.5;color:#b9a68a">You're receiving this one-time email because you asked for your photo at our Christmas photo booth.</td></tr>
    </table>
  </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;
  return { subject, text, html };
}
