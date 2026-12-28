# LearnMalayLah — Isolated Speaking Lab Worker (`workers/speaking-api`)

Experimental Cloudflare Worker that proxies short Malaysian Malay speaking recordings to Cloudflare Workers AI (`@cf/openai/whisper-large-v3-turbo`) using a **native Workers AI binding** (`env.AI`) and a **concurrency-safe Durable Object quota guard** (`QuotaGuardDO`).

## Isolation & AED 0 Safeguards

- Completely separate from production LearnMalayLah Pages and production databases.
- Runs on **Cloudflare Workers Free** (10,000 Neurons/day free, resetting at 00:00 UTC).
- Reserves **20% of the daily Neuron allowance** (stops at 8,000 Neurons/day) and caps each authenticated beta user at **10 attempts/day** and **10 seconds/recording**.
- Includes an instant owner kill switch (`EMERGENCY_DISABLE = "true"`).
- Never persists raw audio or transcripts, and returns `Cache-Control: no-store, private`.

## Required One-Time Provisioning (Founder)

1. Confirm your Cloudflare Account ID and create a scoped API token with:
   - `Workers Scripts: Edit`
   - `Workers AI: Read` (and `Edit` if running REST benchmarks)
   - `Account Settings: Read`
2. Set `FIREBASE_PROJECT_ID` and `ALLOWED_ORIGINS` in `wrangler.toml` (or via `wrangler secret put`).
3. Deploy from a cloud shell or CI (never requires your MacBook):
   ```bash
   cd workers/speaking-api
   npx wrangler deploy
   ```
4. To trigger the emergency kill switch immediately without code changes:
   ```bash
   npx wrangler secret put EMERGENCY_DISABLE   # enter: true
   ```
