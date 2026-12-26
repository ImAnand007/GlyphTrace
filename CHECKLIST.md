# Checklist: GlyphTrace

Checked on 25 December 2026. Update a line when it changes, and check the whole list before you publish.

5 done, 12 to do, 1 need you, 22 not needed.

## Tests and releases

| | Item | Status | Note |
|---|---|---|---|
| [ ] | CI/CD | To do | No git repository or automatic checks yet. |
| [ ] | Unit tests | To do | None yet. |
| [x] | Smoke tests | Done | The portfolio copy is opened by the portfolio test “projects”. |
| [ ] | Regression tests | To do | None yet. |
| – | Dependency audit | Not needed | Uses no packages. |
| [ ] | Tested on several devices | To do | Not tested on a real phone or tablet. |
| [ ] | Tested on slow networks | To do | Not measured. |
| – | Staging environment | Not needed | Runs only on your PC. Needed once it is online. |
| [ ] | Rollback plan for bad deploys | To do | No git history. The 24 December backup in _backup_2026-12-24 is the only way back. |

## Security

| | Item | Status | Note |
|---|---|---|---|
| – | Auth on every endpoint | Not needed | No accounts and no private endpoints. |
| [x] | Secrets kept out of the project | Done | Searched for key patterns and .env files on 25 December: none found. |
| – | Leaked keys rotated | Not needed | No leaked key was found. |
| – | Rate limiting | Not needed | No online endpoint. |
| – | Email auth (SPF, DKIM, DMARC) | Not needed | Sends no email. |

## Running it

| | Item | Status | Note |
|---|---|---|---|
| – | Logging | Not needed | No server to log. |
| [ ] | Error tracking | Needs you | Needs an account with an error tracking service, once it is online. |
| – | Alerting | Not needed | Nothing is running online. |
| – | Uptime monitoring | Not needed | Not online. |
| [ ] | Performance monitoring | To do | No measurements are kept. |
| – | Analytics | Not needed | Not online. |
| – | Spend caps and billing alerts | Not needed | Uses no paid service. |
| – | Database or data backup | Not needed | No database. |
| [x] | Restore actually tested | Done | The 24 December project backup was unpacked on 25 December: all 390 files across all projects came back. Work done after that date is not in it. |
| – | Caching | Not needed | Not online. |
| – | Custom domain and SSL | Not needed | Not online. |

## AI

| | Item | Status | Note |
|---|---|---|---|
| – | Evals | Not needed | No AI model. |
| – | Prompt injection tests | Not needed | No AI model. |
| – | Fallback when the model is down | Not needed | No AI model. |
| – | Token limits and context overflow | Not needed | No AI model. |

## Pages and people

| | Item | Status | Note |
|---|---|---|---|
| [x] | 404, 500, empty and loading states | Done | Has empty states. No 404 page: it is a single page. |
| [ ] | Accessibility | To do | Respects reduced motion. No full keyboard or screen reader check. |
| [ ] | SEO and AEO (sitemap, robots.txt, structured data) | To do | No description or structured data. Only matters if it gets its own address. |
| [ ] | OG images and favicon | To do | Has a favicon, no share image. |
| [x] | Optimised images | Done | Little to load. |
| [ ] | Privacy policy and terms | To do | Write a short privacy note before putting it online. |
| – | Cookie consent | Not needed | Sets no cookies. |
| – | People can delete their account and data | Not needed | No accounts. |
| – | Password reset | Not needed | No accounts. |
| – | Email verification | Not needed | No accounts. |
| [ ] | README | To do | None yet. |
