# Security Policy

`autopg`, formerly `pgserve`, is maintained by [Automagik](https://automagik.si). We take the security of this package seriously and appreciate responsible disclosure from the community.

---

## Reporting a Vulnerability

**Please do not open public issues for security reports.**

Send private reports to one of the following channels:

| Channel | Address | Best for |
|---------|---------|----------|
| Security email | `privacidade@namastex.ai` | Anything security-related, including coordinated disclosure |
| DPO (privacy + security officer) | `dpo@khal.ai` | Privacy, LGPD, data protection concerns |

**PGP** available on request.

### Response SLA

- Acknowledgement: **within 2 business hours** (UTC-3).
- Initial triage and severity assessment: **within 24 hours**.
- Fix or mitigation plan: **within 7 days** for critical/high severity.
- Public disclosure: coordinated with reporter, typically within 30 days of fix.

We will credit reporters publicly (with their permission) in the released advisory.

---

## Supported Versions

| Version line | Status |
|--------------|--------|
| `3.x`, from GitHub Releases | ✅ Supported: the newest release |
| `pgserve` `1.1.11` – `1.1.14` on npm | ❌ **COMPROMISED — do not use** |
| Every other `pgserve` version on npm | ❌ End of life |

Install with `install.sh` from this repository. Nothing new is published to npm.

---

## Past Incidents

### 2026-04 — CanisterWorm supply-chain compromise

Between 2026-04-21 (~22:14 UTC) and 2026-04-22 (~14:00 UTC), versions `1.1.11`, `1.1.12`, `1.1.13`, and `1.1.14` were published to npm by a threat actor after a developer GitHub OAuth token was exfiltrated. The malicious versions contained a `TeamPCP` payload in `scripts/check-env.js` that executed via `postinstall` to harvest local credentials.

- **Exposure window:** ~16 hours
- **Detection-to-containment:** under 20 hours
- **Current status:** malicious versions `npm unpublish`-ed and no longer installable

**If you installed versions `1.1.11` – `1.1.14` between April 21–22, 2026, assume your machine is compromised.** Follow the remediation guide linked below.

**Resources:**
- 🌐 [Public advisory](https://docs.automagik.si/genie/canisterworm-security-advisory)
- 📖 [How to clean up an affected machine](https://docs.automagik.si/genie/clean-up-after-canisterworm)
- 🛡️ [GitHub Security Advisories](https://github.com/automagik-si/autopg/security/advisories) for this repository

A full public post-mortem will be published within 30 days of containment.

---

## Acknowledgments

We thank the researchers and organizations that identified and tracked this incident:

- [**Socket Research Team**](https://socket.dev/blog/namastex-npm-packages-compromised-canisterworm) — primary discovery and continued tracking at [socket.dev/supply-chain-attacks/canistersprawl](https://socket.dev/supply-chain-attacks/canistersprawl).
- **Endor Labs**, **Kodem Security**, **BleepingComputer**, **The Register**, **CSO Online**, **GBHackers**, **Cybersecurity News** — for coverage, analysis, and technical breakdowns that helped defenders respond quickly.

We also thank the Automagik team that ran the end-to-end response during the incident window, and the broader open-source community whose scrutiny, tools, and unfiltered feedback keep this ecosystem healthy. We will keep earning it.

---

## Our Commitments

Effective 2026-04-23, all releases are governed by:

- **Signed releases** — GitHub Actions builds and signs every release with its own short-lived identity, verifiable via Sigstore. `install.sh` refuses a binary it cannot verify.
- **Mandatory 2FA** on every maintainer account with publish rights.
- **Environment protection** — production publishes require manual approval from a second maintainer.
- **Quarterly token audit** — scope and permission review.
- **External pentest** — scheduled ahead of the original roadmap.

---

## Hardening Recommendations for Consumers

- Pin the version you install with `AUTOPG_VERSION`.
- Check a release yourself: [`docs/security/cosign-trust.md`](docs/security/cosign-trust.md).
- Remove `pgserve` from `package.json` files that still list it.
- Subscribe to GitHub security alerts for this repository.

---

## Contact

- **Security & incidents:** `privacidade@namastex.ai`
- **Data Protection Officer (DPO):** Cezar Vasconcelos — `dpo@khal.ai`
- **Public advisory:** [docs.automagik.si](https://docs.automagik.si/genie/canisterworm-security-advisory)

Namastex Labs Serviços em Tecnologia Ltda · CNPJ 46.156.854/0001-62

*Last updated: 2026-12-29*
