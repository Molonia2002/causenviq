# Causenviq

An incident investigation panel for Jira and a read-only Rovo analysis action built on Atlassian Forge.

[Project story](docs/Project-Story.md) · [Narrated walkthrough](docs/Causenviq-Executive.mp4) · [Analysis rules](causenviq/src/core.js) · [Jira adapter](causenviq/ui/bridge.js)

## Try it without a Jira account

Download [the standalone preview](causenviq/Causenviq-Preview.html) using **Download raw file** and open it in a browser. It uses synthetic examples. Live Jira reads, comment posting and Rovo require a Forge installation.

1. Open the campus ACL investigation. Compare the timestamps on CR-4022 and CVQ-101.
2. In Evidence, exclude INC-8821. Check that the configuration score falls from 7/7 to 5/7. Restore the record.
3. Inspect the alternative explanations, review the pending checks and open Handover. The score represents rule weights, not probability.

## Build and test

Use Node.js 22 and npm. From the repository root run the following.

```sh
cd causenviq
npm ci
npm test
npm run build
npm run preview:build
npm run serve
```

Open http://localhost:3000 for the demo. Stop the server with Ctrl+C. The browser smoke test is separate and needs Python, Playwright and Chromium.

## Install your own development copy

Use a Jira test site with permission to install apps. Install the Forge CLI and sign in. In a fresh clone, run the following inside the causenviq folder. The checked-in manifest uses a placeholder app ID. Existing maintainers should preserve their registered manifest and skip registration.

```sh
forge register
forge lint
forge deploy -e development
forge install -e development
```

Choose Jira and your test site. Open the Causenviq issue panel on an issue, then select **Load Jira**. Use **Handover → Copy Rovo brief** in a site with Rovo enabled and select the Causenviq agent in chat. Verify references before sharing a report. The app can post a reviewed comment. It cannot change network infrastructure.

## Repository map

- [Forge manifest](causenviq/manifest.yml) defines the panel, agent, action and scopes.
- [Source](causenviq/src) contains the evidence engine and action handler. [UI](causenviq/ui) contains the interactive views and demo records.
- [Tests](causenviq/test) cover ranking, evidence handling and simulated integrations.
- [Optional Jira exercise](docs/CVQ-2-Demo.csv) contains five synthetic tasks for a separate MTU exercise. It is independent of the built-in ACL demo.
- [Gallery](docs/gallery) contains illustrations of the synthetic investigation. The video is an animated walkthrough.

Keep credentials, customer records and production manifests out of commits.

## Reproduce the demonstration

From the repository root, run `node docs/verify-demo.mjs` to print both scores and the handover. The optional artwork generator uses Sharp and Inter. Run `node docs/gallery.cjs` with Sharp available to regenerate the three gallery illustrations.
