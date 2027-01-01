# Deploying the gateway to Railway

A step-by-step runbook. **You run every command here yourself** — nothing in
this repository deploys, commits, or pushes anything on your behalf.

Two paths are given, CLI and dashboard. They produce the same result; pick one.
Then do the custom-domain step and the verification step, which are common to
both.

The full reference guide (adding subjects, wiring adapters, the honesty rules)
is [GUIDE.md](GUIDE.md).

---

## 0. Before you start

```bash
cd gateway
npm ci
npm run build
npm test          # full gateway suite (vitest); everything must be green before you deploy
node dist/index.js &
until curl -sf http://127.0.0.1:8080/healthz >/dev/null; do sleep 1; done   # boot fetches live upstreams first
curl -sSI http://127.0.0.1:8080/wikimedia.org/.well-known/sustainability-data
kill %1
```

If the process refuses to start, that is by design: a data file that is not
conformant, is oversized, or would be silently altered by the publisher pipeline
stops the boot rather than being served. The error names the file.

Commit the `gateway/` directory to the branch you intend to deploy. Railway
deploys from a Git branch (or from `railway up`), so the files must be there.

---

## Path A — Railway CLI

```bash
# 1. Install and sign in
npm i -g @railway/cli
railway login                 # opens a browser

# 2. From the gateway directory, create a project and link this directory to it
cd gateway
railway init                  # choose "Empty Project"; give it a name,
                              # e.g. sustainability-data-gateway

# 3. Create the service and deploy the current directory
railway up                    # builds the Dockerfile, streams build logs

# 4. Give it a public URL
railway domain                # prints something like
                              # sustainability-data-gateway-production.up.railway.app
```

A new service does not read `railway.json`. After the first `railway up`, open
the service's **Settings** in the dashboard, set the values in
[Service settings](#service-settings), and deploy again.

`railway up` uploads the working directory, so `.dockerignore` applies: no
`node_modules`, no `dist`, no tests. The build runs `npm ci` twice (once for the
build stage, once production-only for the runtime stage) and compiles
TypeScript.

> **If the service is GitHub-connected with Root Directory `gateway`** (the
> dashboard setup below), do not run `railway up` from inside `gateway/`: the
> upload then has no `gateway/` subdirectory for the root-directory setting to
> resolve and the build fails with `lstat .../gateway: no such file or
> directory`. Either let the push trigger the deploy, or run `railway up` from
> the repository root. (Seen 2026-09-10.)

Useful follow-ups:

```bash
railway logs                  # structured JSON request lines
railway status
railway variables             # list the service's environment variables
railway redeploy              # after changing data/ and pushing
```

---

## Path B — Railway dashboard

1. Push the branch containing `gateway/` to GitHub.
2. <https://railway.com> → **New Project** → **Deploy from GitHub repo** →
   pick `rfc-sustainability-wellknown` → authorize the repo if prompted.
3. Open the created service → **Settings**:
   - **Root Directory**: `gateway`
     *(essential — the repository root is not the app)*
   - the values in [Service settings](#service-settings) below
4. **Settings → Networking → Generate Domain**. Railway assigns a
   `*.up.railway.app` hostname and injects `PORT`; the service binds
   `0.0.0.0:$PORT`.
5. **Deployments** → watch the build. The first log line on success is a JSON
   `"event":"listening"` record listing every subject loaded.

---

## Service settings

Railway stopped reading `railway.json` and `railway.toml` on 2027-01-01, and new
services could not use them before that date either
([Config as Code](https://docs.railway.com/config-as-code)). Set these on the
service itself, in the dashboard:

| Setting | Value |
|---|---|
| Builder | nothing to set: Railway builds the `Dockerfile` it finds in the root directory (`gateway/Dockerfile`) |
| Healthcheck path | `/healthz` |
| Healthcheck timeout | `30` seconds (or the variable `RAILWAY_HEALTHCHECK_TIMEOUT_SEC=30`) |
| Start command | leave empty: the Dockerfile `CMD` is `node dist/index.js` |
| Restart policy | On Failure, at most 5 restarts |
| Replicas | 1 |
| Serverless | off |
| Watch paths | none |

Railway's replacement for the file is
[Infrastructure as Code](https://docs.railway.com/infrastructure-as-code)
(`.railway/railway.ts`). This guide does not need it.

---

## Environment variables

None are required. `PORT` is injected by Railway. Everything else has a working
default; set them under **Variables** (dashboard) or with
`railway variables --set KEY=value`.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8080` | Injected by Railway. Do not set it manually. |
| `HOST` | `0.0.0.0` | Bind address. Leave it. |
| `DATA_DIR` | `<app>/data` | Where subject documents are read from. |
| `EXAMPLES_DIR` | `<app>/examples` | Where the canonical wire-format example documents are read from. |
| `MAX_AGE` | `86400` | `Cache-Control: public, max-age=…`, this deployment's default. |
| `SUSTAINABILITY_MEDIA_TYPE` | `sustainability-data+json` | `200` declaration response media type. `sustainability-data+json` (default) serves the dedicated `application/sustainability-data+json` type the draft registers, with `X-Content-Type-Options: nosniff`; `json` serves the generic `application/json` type instead (a consumer MAY process it, but publishing it is not conformant; also with `nosniff`). One subject can be pinned to the generic type regardless of this default via `data/_media-type.json` — see `GUIDE.md`. |
| `BASE_URL` | *(empty)* | Public base URL, for absolute links in the index. Setting it also turns the co2js demonstration's Greencheck lookup live (keyless). |
| `GWF_API_KEY` | *(unset)* | Optional free Green Web Foundation key → carbontxt demonstration runs live. |
| `CLIMATIQ_API_KEY` | *(unset)* | Optional; set only under your own Climatiq license (their terms restrict redistribution) — replay is the default. The demo passes Climatiq's required `data_version` selector (`^34`, set in `demo-specs.ts`). |
| `SELF_TARGET` | `sustainability-data-gateway` | `target` of the gateway's own report. |
| `SELF_PROVIDER` | `Andrei Besleaga, operator of this reference gateway` | `provider` of the gateway's own report. Use a role address. |
| `SELF_METHODOLOGY_URI` | this repo's `gateway/METHODOLOGY.md` on GitHub | **Must resolve publicly.** Point it at wherever you actually publish `METHODOLOGY.md`. |
| `SELF_DISCLOSURE_URI` | this repo's `gateway/` on GitHub | Disclosure index for the gateway. |
| `SELF_PERIOD_START`, `SELF_PERIOD_END` | latest entered whole calendar month | Pin the period of the gateway's own answer to a request that names no parameter; UTC date-times such as `2026-09-01T00:00:00Z`, set together. |
| `data/_self-measured.json` | the entered months | Not a variable: the average power per month, entered with `scripts/self-watts.mjs` from the platform's usage metrics. A month without an entry is not reported (`METHODOLOGY.md`). |
| `SELF_GRID_INTENSITY` | `245` | gCO2e/kWh: the Netherlands, 2024 (EEA). Set your service's region. Cited in `METHODOLOGY.md`. |
| `SELF_LIVE_SINCE` | `2026-07-30T00:00:00Z` | When this gateway went live; the self model counts no hours before it. |
| `SELF_MODEL_CHANGED_AT` | `2026-10-02T00:00:00Z` | When the self model's figures were last restated; earlier complete periods state it as `updated`. |
| `SUSTAINABILITY_SIGNING_KEY` | *(unset)* | Private JWK (JSON) signing the gateway's own report: every declaration object it emits then carries a `signed` member (the draft defines no separate signature resource). See [Signing and attestation](#signing-and-attestation). |
| `SELF_SIGNING_KEY_URL` | *(unset)* | Public URL of the signing key's public half (index display). |
| `SELF_ATTESTATION_URI` | *(unset)* | `verifiable-attestation-uri` of the self report. |
| `RATE_LIMIT_PER_MINUTE` | `600` | Per-client limit, `429` with `Retry-After` when spent; `/healthz` is exempt; `0` disables it (the public validator keeps its own, stricter budget, which answers `503` with `Retry-After`). `TRUST_PROXY` stays `1` on Railway. |
| `VALIDATOR_EXCLUDE` | *(empty)* | Comma-separated host names whose operators asked not to be fetched by the public validator (LEGAL.md §8); trimmed, lower-cased, trailing dot stripped before matching. |
| `TRUST_PROXY` | `1` | Trusted proxies in front of the process (the client is the last `X-Forwarded-For` entry); `0` when exposed directly. |

### Signing and attestation

All three files below are hosted on a site you control (the reference deployment
uses `andreibesleaga.com`); private keys never enter the repository or Railway
except `SUSTAINABILITY_SIGNING_KEY` itself.

```bash
# 1. the gateway's signing key: private half to a local file, public half printed
npx -y -p sustainability-wellknown-publisher sustainability-publisher keygen \
  --out ~/.config/sustainability-gateway/private.jwk > gateway-signing-key.jwk
#    host gateway-signing-key.jwk at  https://<your-site>/keys/sustainability-gateway-signing-key.jwk  (application/jwk+json)

# 2. the attester's key (a second identity)
npx -y -p sustainability-wellknown-publisher sustainability-publisher keygen \
  --out ~/.config/sustainability-attester/private.jwk > attester.jwk
#    host attester.jwk at  https://<your-site>/keys/sustainability-attester.jwk

# 3. the credential attesting the reporting model (VC 2.0 as vc+jwt, valid five years)
node scripts/issue-attestation.mjs --issuer https://<your-site> \
  --attester-key-url https://<your-site>/keys/sustainability-attester.jwk \
  --id https://<your-site>/attestations/sustainability-data-gateway-2026.vc.jwt \
  --gateway https://<your-gateway> --out sustainability-data-gateway-2026.vc.jwt
#    host it at the --id URL  (application/vc+jwt)

# 4. tell the gateway
railway variables --set "SUSTAINABILITY_SIGNING_KEY=$(cat ~/.config/sustainability-gateway/private.jwk)" \
  --set SELF_SIGNING_KEY_URL=https://<your-site>/keys/sustainability-gateway-signing-key.jwk \
  --set SELF_ATTESTATION_URI=https://<your-site>/attestations/sustainability-data-gateway-2026.vc.jwt
```

Rotation: run step 1 again, host the new public key, replace the variable,
redeploy. Old signatures stop verifying against the new key — expected. The
credential stays valid until its `validUntil`.

Expect a stale window after enabling or rotating signing, and after each
monthly rollover of the self report. Railway's edge caches each response for
its full `max-age`, separately per `Accept-Encoding` variant, and offers no
purge: a client may still receive the previous declaration for up to its
`max-age`. The signature is a member of that declaration rather than
a second resource, so a cached copy is at worst *old* and never *mismatched* —
the old body and the old signature travel together and still verify. The self
report is served with `max-age=3600`, the resolution of the model behind it, so
the window is at most an hour (the first, pre-signing deployment was cached for
a day). A request with a query string (`?start=…`) or an unusual
`Accept-Encoding` reaches the process and shows the current state.

> **A service that still used `railway.json`.** Since 2027-01-01 Railway applies
> only the settings saved on the service. Compare them with
> [Service settings](#service-settings) and set any that are missing.

> **Do this before citing the deployment.** `SELF_METHODOLOGY_URI` is a
> mandatory member of a document you are publishing. Make sure it resolves
> publicly, since readers follow it: check that the default URL actually
> resolves once you have pushed, or override it.

---

## Custom domain

A `*.up.railway.app` hostname works, but a domain you control reads better in a
citation, and lets you serve the gateway's own report from a stable origin.

1. Railway → your service → **Settings → Networking → Custom Domain** → enter
   e.g. `sustainability.example.org`.
2. Railway shows a target hostname such as
   `abc123.up.railway.app`. At your DNS provider create:

   | Type | Name | Value |
   |---|---|---|
   | `CNAME` | `sustainability` | `abc123.up.railway.app` |

   For an **apex** domain (`example.org` with no label), a plain `CNAME` is not
   permitted by DNS. Use your provider's `ALIAS`/`ANAME`/flattened-CNAME record
   type (Cloudflare, Route 53, DNSimple and others all offer one), pointing at
   the same target.
3. Wait for propagation. Railway shows the domain as **Active** and issues a
   Let's Encrypt certificate automatically — no configuration and no manual
   renewal. The draft requires the declaration to be published and retrieved
   over HTTPS (a MUST); this is how that is satisfied.
4. If you use Cloudflare in front, set the record to **DNS only (grey cloud)**
   until Railway reports the domain Active, then re-enable the proxy if you want
   it. Proxying before issuance can stall certificate validation.

> **Do not** put the gateway behind a path rewrite that strips the
> `/{domain}` prefix, and do not let a CDN cache-key on the query string alone:
> this service deliberately returns the identical Basic response for every
> query string, so a query-keyed cache would multiply entries for no benefit.

---

## Verify the deployment

Set `BASE` to your public URL, then run all of this. The expected output is
shown in [GUIDE.md](GUIDE.md#verifying-a-deployment).

```bash
BASE=https://sustainability.example.org

# 1. Health
curl -sS "$BASE/healthz"

# 2. Headers on a subject document — the ones a reviewer will check
curl -sSI "$BASE/wikimedia.org/.well-known/sustainability-data"

# 3. The document itself
curl -sS "$BASE/wikimedia.org/.well-known/sustainability-data" | jq .

# 4. Conditional GET must yield 304
ETAG=$(curl -sSI "$BASE/wikimedia.org/.well-known/sustainability-data" \
       | awk 'tolower($1)=="etag:"{print $2}' | tr -d '\r')
curl -sS -o /dev/null -w '%{http_code}\n' \
     -H "If-None-Match: $ETAG" \
     "$BASE/wikimedia.org/.well-known/sustainability-data"      # -> 304

# 5. HEAD must match GET
curl -sSI -X HEAD "$BASE/wikimedia.org/.well-known/sustainability-data"

# 6. A non-GET/HEAD method must be 405 with Allow
curl -sSI -X POST "$BASE/wikimedia.org/.well-known/sustainability-data"

# 7. Unknown subject must be 404
curl -sS -o /dev/null -w '%{http_code}\n' \
     "$BASE/nobody.example/.well-known/sustainability-data"      # -> 404

# 8. Unsupported query parameters must be IGNORED, not an error
curl -sS -o /dev/null -w '%{http_code}\n' \
     "$BASE/wikimedia.org/.well-known/sustainability-data?start=2019-01-01T00:00:00Z&granularity=hourly"
                                                                 # -> 200

# 9. The gateway's own report
curl -sS "$BASE/.well-known/sustainability-data" | jq .

# 10. The repository's own conformance battery, root endpoint (includes the signature check)
npx -y -p sustainability-wellknown-consumer sustainability-fetch "$BASE" --strict --verify-attestation

# 11. The same battery, every subject (uses this repo's script)
npm run conformance -- "$BASE"

# 12. The self report's Extended service: the months, a month, a range before go-live (an empty array)
curl -sS "$BASE/.well-known/sustainability-data?granularity=monthly" | jq 'map(.period)'
curl -sS "$BASE/.well-known/sustainability-data?start=2026-08-01T00:00:00Z&end=2026-09-01T00:00:00Z&granularity=monthly" | jq 'map(.period)'
curl -sS -w '\n%{http_code}\n' "$BASE/.well-known/sustainability-data?start=2026-01-01T00:00:00Z&end=2026-06-01T00:00:00Z"   # -> [] and 200

# 13. The embedded signature and the attestation. The draft defines ONE resource: the
#     signature is the declaration's own `signed` member, so there is no second
#     URL to fetch, and the old .jws path is a plain 404.
curl -sS "$BASE/.well-known/sustainability-data" | jq -r '.signed | split(".")[0] | @base64d'
curl -sS -o /dev/null -w '%{http_code}\n' "$BASE/.well-known/sustainability-data.jws"          # -> 404
npx -y -p sustainability-wellknown-consumer sustainability-fetch "$BASE" --verify --verify-attestation >/dev/null

# 13b. The query procedure and the upstream chain
curl -sS -o /dev/null -w '%{http_code}\n' "$BASE/.well-known/sustainability-data?granularity=monthly&granularity=daily"  # -> 200, ignored
curl -sS -o /dev/null -w '%{http_code}\n' "$BASE/.well-known/sustainability-data?target=/anything"          # -> 200 and []
npx -y -p sustainability-wellknown-consumer sustainability-fetch "$BASE/tenant-demo.example" --upstream >/dev/null

# 13c. The public validator and its badge
curl -sS "$BASE/validate?origin=https://andreibesleaga.com" | jq '{status, format, signature, period}'
curl -sS "$BASE/badge/andreibesleaga.com.svg" | head -c 300

# 14. Rate limiting: a burst from one client ends in 429 + Retry-After
for i in $(seq 1 650); do curl -sS -o /dev/null -w '%{http_code}\n' -I "$BASE/healthz-not/"; done | sort | uniq -c

# 15. In a browser: open $BASE and click every link in the table at the end of
#     "HTTP behaviour". Each row names the status and media type a click should show.
```

---

## Operating it

- **Adding a subject**: add `data/<domain>.json`, add its provenance row to
  `data/README.md`, run `npm test`, push. Railway redeploys; the file is picked
  up at startup. No code change. Read
  [GUIDE.md § Adding a subject](GUIDE.md#adding-a-subject) first — the honesty
  rules are not optional.
- **Rollback**: Railway → **Deployments** → the previous successful deploy →
  **Redeploy**.
- **Logs**: one JSON object per request on stdout
  (`{"ts":…,"event":"request","method":…,"path":…,"status":…,"bytes":…,"ms":…}`).
- **Shutdown**: Railway sends `SIGTERM` on redeploy; the process stops accepting
  connections, drains in-flight requests, and exits (10 s ceiling).
- **Cost**: one always-on replica of a small Node process. Serverless is left off
  in the service settings so a cited URL is never cold — turn it on if you would
  rather trade first-byte latency for cost.

## Published image (ghcr.io)

The same `Dockerfile` Railway builds is also built, smoke-tested (`/healthz` and the
well-known document's media type) and pushed by the repository workflow
`.github/workflows/publish-github-packages.yml` to
`ghcr.io/andreibesleaga/sustainability-wellknown-gateway` (tags: the git tag, `latest`
from `main`, and the short commit sha). Railway keeps building from source; the image is
for reviewers who want to run the gateway without cloning:

```bash
docker run --rm -p 8080:8080 ghcr.io/andreibesleaga/sustainability-wellknown-gateway:latest
curl -si http://localhost:8080/.well-known/sustainability-data | head -5
```

