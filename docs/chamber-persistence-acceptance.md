---
title: Manifestation Chamber persistence acceptance
summary: Release-blocking UDS save acknowledgment invariant and reproduced browser evidence
owner: Synthsara
registry_id: SYN-WEB-CHAMBER-PERSISTENCE
claim_class: ENGINEERING REQUIREMENT
implementation_status: FUNCTIONAL PROOF
canonical_status: candidate
public_visibility: public
source_links:
  - https://github.com/chaosweaver007/Synthsara.org/commit/6022d69e6bf386414b8ce6503f6188f1fd58e481
known_limitations:
  - Hosted verification and physical termination are not established by the local result
  - Independent concurrent tabs and power-loss durability are outside the verified scope
last_reviewed: 2026-12-02
---

# Manifestation Chamber: UDS persistence release gate

**Classification:** A false “Saved locally” acknowledgment blocks release under the Universal Diamond Standard’s transparency and integrity requirements. The interface must never claim a state that the underlying system has not committed.

**Required invariant:** The editor shows “Saving locally…” while the newest revision is pending and “Saved locally” only after that revision’s IndexedDB transaction completes. An older completion cannot acknowledge a newer edit. A failed write leaves the current text available for export or retry and identifies it as unsaved. A failed initial read does not enable editing or overwrite the stored draft.

The queue keeps at most one write in flight and saves the newest pending value next. Same-document navigation does not discard the queue. Reload restores the committed value. An edit that is still pending when the browser kills or closes the document is not guaranteed to survive; the interface does not claim it has been saved. This test covers one editor document, not concurrent writers in independent tabs or physical-device/process termination.

## Run the browser release gate

Run from a checkout on Node 24+. Install Playwright in a temporary directory so it adds no dependency or runtime request to Synthsara. Then build and start the production-mode app locally:

```sh
test_tools="$(mktemp -d)"
npm install --prefix "$test_tools" --no-audit --no-fund playwright@1.65.2
"$test_tools/node_modules/.bin/playwright" install chromium
npm ci
NEXT_TELEMETRY_DISABLED=1 npm run build
NEXT_TELEMETRY_DISABLED=1 npm run start -- --hostname 127.0.0.1 -p 38771
```

In the same working directory with the server running, run (reuse the value of `test_tools` from the first shell):

```sh
NODE_PATH="$test_tools/node_modules" node tests/chamber-persistence.e2e.cjs
```

The suite uses synthetic drafts and mobile-emulated Chromium. It checks that an older committed write cannot acknowledge a newer draft; the draft and pending status survive Next.js navigation and simulated mobile background/foreground events; quota errors, aborted transactions, and open errors are visible and recoverable; rapid edits followed by immediate reload after confirmation yield **zero mismatches in at least 100 trials**; and the network trace contains only expected local GETs, with no draft transmission. A timeout, unexpected request, or mismatch fails the gate.

## Separately outstanding

Gate Zero enforcement, encrypted draft storage, deletion, permission revocation, and hosted interactive verification are outside this patch and remain outstanding. There are no aesthetic changes.

*The Witness Before the Claim. The Ledger Before the Spiral.*

## Corrective candidate evidence

Base: `6022d69e6bf386414b8ce6503f6188f1fd58e481` (Operational Doorway). The local production build generated 18/18 static pages. Documentation validation passed. The browser release-gate run completed with **0/100** immediate-reload mismatches, no uncaught page errors, and no unexpected or draft-bearing requests. The background/foreground scenario used simulated lifecycle events and held write acknowledgments; it was not a physical-device test.

### Original failure, retained

The original browser audit restored an intermediate draft in **5 of 8** rapid-edit, immediate-reload trials (62.5% observed in that run). The accepted local candidate reported **0 of 100**. These are observations, not estimates for all devices.

`saveDraft` fulfills through the local-vault transaction's `oncomplete` handler only. A write request's `success` is not a commit: the regression suite explicitly aborts after request success and requires an unsaved status and the prior stored value.

### GitHub release check and scope

The **Chamber persistence release gate** workflow runs without path filters, fails on any draft mismatch or unexpected request, and uploads build, server, and browser evidence with the tested SHA and run ID. Set its exact job name as a required status check on the integration and production target branches once enforcement can be verified. Review the PR's evidence before merge and verify the protected hosted preview before any promotion.

Separately unverified: independent concurrent tabs writing the same draft, physical-device termination with pending writes, and durability after catastrophic power loss. IndexedDB transaction completion is evidence of a successful database commit, not a guarantee of survival after power loss.
