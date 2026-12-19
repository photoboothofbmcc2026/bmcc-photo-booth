# Christmas at Boulder Mountain photo booth: setup

This folder is the whole booth: the iPad page plus three small server functions that email strips and keep the guest list. It runs free on Netlify, and the emails go out free through a Gmail account made just for the booth.

## 1. Make a Gmail account for the booth (about 5 minutes)

1. Create a new free Google account, for example `bouldermountainphotos@gmail.com`.
2. Turn on 2-Step Verification: myaccount.google.com > Security > 2-Step Verification.
3. Go to myaccount.google.com/apppasswords, type the name "Photo booth", and click Create. Copy the 16-character app password.

Guests see the emails as coming from **Boulder Mountain**, and if they reply, the reply goes to shill@bouldermountaincc.com.

## 2. Put the site on Netlify (about 5 minutes)

The email functions need Netlify to build them, so use one of these (plain drag-and-drop does not build functions):

- **GitHub (easiest to update later):** put this folder in a GitHub repository, then in Netlify choose Add new site > Import an existing project and pick the repository. Leave the build settings as they are.
- **Netlify CLI:** in this folder run `npx netlify-cli deploy --prod` and follow the prompts.

## 3. Add the settings in Netlify

Site configuration > Environment variables > Add a variable:

| Name | Value |
|---|---|
| `SENDER` | the booth's Gmail address from step 1 |
| `SMTP_PASS` | the 16-character app password from step 1 |
| `BOOTH_KEY` | a staff key you make up, for example `candy-cane-2026`. It is only needed to download the guest email list. |

Then choose Deploys > Trigger deploy so the settings take effect.

## 4. Set up the iPad

1. Open the Netlify link in Safari, tap Share > Add to Home Screen, and open the booth from the new icon.
2. Allow the camera when asked.
3. Tap the gear (top right). It should say "Email is on." No key is needed for guests to email themselves.
4. Settings > Display & Brightness > Auto-Lock: Never. Settings > Accessibility > Guided Access: On (triple-click the top button inside the booth to lock the iPad to it).

Send yourself one test strip before guests arrive, and check that it reached your inbox rather than spam.

## Getting the email list

On the iPad: gear > type the staff key (BOOTH_KEY) > Save key > **Download email list (.csv)**. It opens in Excel, Numbers or Google Sheets with each guest's email, the date and time, a link to their photo strip, and whether they ticked "Send me updates". The booth's Gmail Sent folder also keeps a copy of every email.

## Good to know

- A regular Gmail account can send about 500 emails a day. That's plenty for one event.
- Guests see this line before they send: "Boulder Mountain keeps your email address with your photo." Only email people about church updates if they ticked the updates box.
- Photo links can't be guessed, but anyone who has a link can open that strip.
- To change where replies go, add a `REPLY_TO` setting with a different address.

## If an email doesn't arrive

- Ask the guest to check their spam or junk folder.
- In Netlify, open Logs > Functions > send-strip to see the error. A sign-in error usually means the app password was mistyped or 2-Step Verification was turned off.

## Other ways to send

**Brevo (free, 300 emails a day, shows shill@bouldermountaincc.com as the sender).** Make a free Brevo account, add shill@bouldermountaincc.com as a sender and click the confirmation link Brevo emails to it, then create an SMTP key. In Netlify set `SMTP_HOST` = `smtp-relay.brevo.com`, `SMTP_PORT` = `587`, `SMTP_USER` = your Brevo login email, `SMTP_PASS` = the SMTP key, and `SENDER` = `shill@bouldermountaincc.com`. Without access to the church domain's settings, these emails are more likely to land in spam, so test first.

**Outlook through Microsoft 365 (needs an admin).** If you get admin access later, register an app at entra.microsoft.com with the Microsoft Graph application permission Mail.Send (with admin consent), and set `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET` and `SENDER` in Netlify. The booth uses that automatically when those settings are present.
