---
name: app-release
description: Shipping and operating iOS and macOS apps - signing, notarization, TestFlight, App Store submission, push infrastructure, and release automation. Use when archiving or distributing a build, notarizing or packaging a Mac app as a DMG, zip, or pkg, fixing a certificate, provisioning, or signing error, setting up TestFlight, preparing an App Store submission (screenshot sizes, metadata, privacy manifests, export compliance), responding to an App Review rejection, choosing version and build numbers, setting up APNs or debugging pushes that never arrive, or automating releases with Xcode Cloud or another CI. Not for in-app feature work, UI (apple-design), local notifications (apple-frameworks), or running a build locally (xcode-loop).
---

# App release (shipping and operating)

Scope: release engineering and ops, starting at the archive. Building, testing,
and running locally is xcode-loop. In-app API usage (requesting notification
permission, handling pushes in code) belongs to the apple-frameworks
usernotifications primer; UI belongs to apple-design.

Read the reference for the decision at hand:
- Certificates, profiles, entitlements, signing errors on a Mac or a CI runner, free against paid teams → `references/signing-and-provisioning.md`
- Shipping a Mac app outside the App Store: Developer ID, hardened runtime, notarytool and stapler, DMG/zip/pkg, Gatekeeper, capabilities lost without the store, Apple silicon-only builds → `references/direct-distribution.md`
- Submitting, screenshots and metadata, App Review and rejections, privacy manifests, export compliance, phased release → `references/app-store-submission.md`
- TestFlight, beta strategy, testing the release build, version/build numbers → `references/testflight-and-versioning.md`
- APNs keys, environments, tokens, silent push, delivery debugging → `references/push-notifications.md`
- Xcode Cloud, archive/export automation, CI pipelines, the release-day checklist → `references/ci-release-automation.md`

Rules that always apply:
- Start from the exact error text: signing and upload failures usually name
  their cause past the first clause.
- The live App Review Guidelines page wins over anything written here:
  https://developer.apple.com/app-store/review/guidelines/
- Anything done twice by hand belongs in the CI reference's automation path.
- Version/build numbers are a contract with App Store Connect — follow the
  discipline in `references/testflight-and-versioning.md` before every upload.
