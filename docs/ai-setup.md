# Try the Cabin Atlas AI connection

Use a trusted local computer with Node.js 24. Start with one provider. Keep the key in a password manager. Never paste it into chat, source code, a shell command or a browser form in Cabin Atlas.

## Choose a free account

- **1 · Cloudflare Workers AI** — Sign in to the [dashboard](https://dash.cloudflare.com/). Confirm [Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) and remaining free usage. Open Workers AI → Use REST API. Copy your Account ID and [create a dedicated Workers AI API token](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) scoped to this account. Check access to `@cf/google/gemma-4-26b-a4b-it`.
- **2 · Groq** — Sign in to [Groq Console](https://console.groq.com/keys) and select a Free organization. Check the [organization limits](https://console.groq.com/settings/limits) and current usage for `openai/gpt-oss-120b`. Create a dedicated API key in that organization.

Only proceed if the account has a provider-enforced free limit, the model is eligible and quota remains. The local server relies on your confirmation and cannot verify billing automatically. Skip paid upgrades, payment details and trial credits. If unsure, use `npm.cmd run ai:offline`.

## Launch in PowerShell

```powershell
Set-Location C:\SeniorDesign\AircraftFeasibility
npm.cmd run ai
```

1. Choose 1 or 2. Type `FREE` after checking the account. For Cloudflare, enter the Account ID first. Paste the secret at the hidden prompt and press Enter. The server keeps it in memory until you stop it.
2. Open [Cabin Atlas](http://127.0.0.1:5175/) and choose **Ask Cabin Atlas** in the header (**Ask** on small screens). Type a question there and press Enter to bring it into chat. Exact examples and the three opening suggestions run locally.
3. To verify cloud access, pick the passenger seat question from **Examples** in the conversation and choose **Send**. Look for the provider name under the answer and 52 seats in 26 pairs across 13 rows. **Run locally** uses the same calculations without calling the provider. Expand **Supporting records** to check the sources.
4. Press Ctrl+C in PowerShell to stop. Restart to switch providers or renew the one-hour confirmation. Revoke unused keys in the provider dashboard.

The model chooses a lookup and extracts names and service types. Cabin Atlas calculates and phrases the answer. The provider receives tool descriptions, question, view, previous topic and subject, and optional part ID. Use fictional data only. The local server checks the report against known samples by digest. Unknown reports support design questions only.

Try **What powers Screen 7A?** followed by **What about data?**. Follow-up buttons run locally. **Open record** opens the aircraft ontology. A selection above the input can be removed with ×. For manufacturing, try **What needs attention on this aircraft?** and the suggested follow-up. A kit arrival scenario changes a copy of one material record. The next question uses the original report. Use exact part titles or IDs. For ambiguous records, include the type, for example `connection:W-LT-07L`.

Press Enter in chat to send, Shift+Enter for a new line, or Escape to close. Closing the panel preserves the conversation on this page. **New chat** clears it. Refreshing the page also clears the visible history. Each answer keeps its original sample revision and time.

Run `node tests/ai-queries.mjs` to check the query layer locally without credentials.

This preview is for one local user. It permits one request at a time, two per minute and five per launch, including failed attempts. New conversation clears the prior topic and starts a fresh 15-minute session. The launch limit stays in effect. Authentication, eligibility or quota errors can pause cloud access. Check the account before restarting. No automatic retry or provider switch occurs. Keep this server on loopback and do not expose it publicly.
