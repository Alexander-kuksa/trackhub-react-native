# Daively for React Native

Version **0.1.5** requires exactly **iOS 3.1.6** and **Android 3.0.10**.
The TypeScript API uses a Codegen TurboModule. Native SDKs own installation
identity, signatures, session lifecycle, durable queues, consent, retries,
Play Install Referrer, Apple attribution and erasure. No billing SDK is imported.

This package targets **React Native 0.85.3 and 0.87.x, New Architecture**;
minimum iOS 15.1 and Android API 26. Use the React Native template's JDK,
Gradle and Android SDK versions. Expo requires a native development/production
build with the native configuration below; Expo Go and web are unsupported.
React Native 0.85.3 is the exact supported 0.85 patch; other 0.85 patches,
0.86.x and versions below 0.85.3 have not been certified and are not included
in the peer range. Keep React compatible with your RN release (19.2.3 in the
0.85.3 template). Legacy Architecture is unsupported.

## Installation

Remove the old package with `npm uninstall @trackhub/react-native` if installed.
Use the release archive or, when your npm registry lists 0.1.5, the package name.
Run only one of these commands, then rebuild both native targets.

```sh
npm install --save-exact https://github.com/Alexander-kuksa/trackhub-react-native/releases/download/0.1.5/daively-react-native-0.1.5.tgz
# Registry alternative
npm install --save-exact @daively/react-native@0.1.5
```

The backend must support funnel schema v1. Android no longer collects App Set ID
and requires an explicit user grant and owner enablement for GAID.

## Product-specific events

Start once after checking the [saved privacy state](#consent-and-startup).
Up to 128 pending calls share startup in memory. Calls can reject if the queue
fills or startup fails. The initial URL and the privacy stop bypass that queue.
Keep purchases and entitlements independent of analytics.

```ts
import Daively from '@daively/react-native';
import type {OrderContext} from '@daively/react-native';

// Use a fresh non-personal attempt ID per checkout and retain it through pending.
const context: OrderContext = {
  feature: 'video', placement: 'editor_export', funnel: 'web_demo',
  acquisition: 'web', variant: 'B', attempt: checkoutAttemptId,
  sku: videoProductId, paywall: 'export_2', offer: 'weekly'
};
await Daively.trackFunnelEvent('pw_shown', context, {deduplicationId: showId});
await Daively.trackFunnelEvent('purchase_cta_tapped', context, {deduplicationId: tapId});
await Daively.trackFunnelEvent('checkout_result', {...context, outcome: 'pending'});
// Only after provider verification, using an order ID, never a purchase token.
await Daively.trackPurchaseObserved(storeOrderId, videoProductId, context);
await Daively.trackFunnelEvent('generation_complete', {...context, step: 'first_result'});
```

For a second feature create another attempt and independently check store
access. Acquisition is an app label, separate from the matched web click.
Do not include personal data, tokens, raw URLs or prompts. Labels are 1–64 ASCII
letters, digits and `_.:-`, starting with a letter or digit. SKU and order allow
256 characters. Funnel metadata is internal, unlike callbackParams. Keep
the legacy placement enum for standard helpers. Use trackFunnelEvent for a
custom placement. For failure, cancellation, pending or restore send a result
event only. Do not fabricate an order or a price. Order context is complementary
to billing and does not grant access or create a conversion.

### Upgrade from the earlier package

Follow the installation steps above to avoid duplicate native modules.
Use `import Daively from '@daively/react-native'`. The default import name is
your choice; the methods are unchanged. Reinstall iOS Pods and rebuild both
native apps; a Metro reload or OTA JavaScript update is not sufficient.
Daively is the product name. Existing repository URLs, native `TrackHub` symbols,
the `TrackHubReactNative` pod and Codegen module names remain stable for compatibility.

For local artifact validation, install the supplied tarball with
`npm install /path/to/daively-react-native-0.1.5.tgz`. Registry and archive installs
use the same `@daively/react-native` import shown below. Commit your package
manager lockfile. The wrapper archive does not bundle the native SDK binaries:
a clean application build must also resolve exactly iOS **3.1.6** and Android
**3.0.10** from the native dependency sources below. A host-app canary must
verify signed delivery and the running server's destination/consent behavior
before enabling live OpenAI delivery; a wrapper build alone does not prove it.

Android: add `maven { url "https://jitpack.io" }` to your dependency repositories
and set the application's minimum SDK to 26. The package pins
`com.github.Alexander-kuksa:trackhub-android:3.0.10` and autolinks its module.
Keep the toolchain from your exact React Native template. React Native 0.85.3
uses Gradle 9.3.1, AGP 8.12.0, Kotlin 2.1.20 and compile SDK 36; no AGP 9
opt-outs are needed. For React Native 0.87, retain that template's AGP 9
Kotlin/DSL compatibility properties. Both require the Daively minimum SDK 26.

iOS: enable `use_frameworks! :linkage => :dynamic` in your Podfile (or use the
standard template's `USE_FRAMEWORKS=dynamic bundle exec pod install`), then
build the `.xcworkspace`. This release requires dynamic frameworks: with
static Pods, the transitive Google ODM binary does not reach the app linker.
Keep the standard `react_native_post_install` hook: React Native's
`spm_dependency` support attaches the exact TrackHub Swift package and its
`TrackHub`/`TrackHubGoogleODM` products. Commit `Podfile.lock` and
`Package.resolved`. Configure the Apple attribution Info.plist entries using
your app's Daively Setup instructions. Add `NSUserTrackingUsageDescription`
before explicitly requesting ATT. Neither the wrapper nor start displays ATT
or notification permission dialogs automatically.

Avoid also embedding a different copy/version of the native Daively SDK.
Firebase can coexist; use the same billing identity provider and avoid double
reporting product events if importing them from Firebase.

## Upgrade from 0.1.2 or 0.1.3

Install 0.1.5, commit the updated package-manager lockfile, reinstall iOS Pods
if you build iOS, and rebuild the native application. Android now resolves
`com.github.Alexander-kuksa:trackhub-android:3.0.10` directly; remove any test-only
Gradle override that forces an earlier version. A Metro reload or OTA JavaScript update cannot
replace the native SDK. Existing JS calls and native module names remain compatible.

Firebase does not automatically supply its app-instance ID to this wrapper.
Pass it in `firebaseAppInstanceId` at startup or call
`await Daively.updateFirebaseAppInstanceId(appInstanceId)` when it becomes available.

For an asynchronous lookup, pass a provider in the second argument to `start`.
Use the host app's Firebase Analytics integration after collecting permission.

```ts
await Daively.start(config, {
  getFirebaseAppInstanceId: async () => analytics.getAppInstanceId(),
  onFirebaseError: () => reportMetric('firebase_id_unavailable'),
});
```

The provider runs after startup with an explicit ad user data grant and any
configured PIPL grants. A later consent update can trigger it. Startup never
waits for Firebase. A manual ID takes precedence. An erasure request or a
consent change invalidates an outstanding lookup. No Firebase dependency is
bundled. Use the Analytics app instance ID, distinct from Firebase Installations
and push identifiers. Report each subscription's original order separately.
Android 3.0.10 persists the supplied ID and sends the late update after the install.

## Payload and callback safety

SDK calls accept plain JSON data. Cycles, accessors, custom objects such as `Date`,
non-finite numbers, excessive depth and oversized payloads reject before native
dispatch with a redacted error. Convert custom values before passing them, and
handle Promise rejections. Both native bridges also check size and depth before
parsing direct TurboModule calls.

Application callback errors keep their normal behavior by default. To contain
synchronous exceptions and rejected Promises from SDK event callbacks, configure:

```ts
Daively.setCallbackErrorHandler(({code, event}) => {
  reportSdkCallbackFailure({code, event});
});
```

Only the error code and event name reach this diagnostic handler. Set the handler
to `null` to restore normal propagation. This does not install a global crash
handler or recover fatal native process failures.

## Consent and startup

Keep identifier collection disabled on older Android builds that can read
App Set ID when the advertising ID is unavailable. [Google Play](https://support.google.com/googleplay/android-developer/answer/10144311)
prohibits App Set ID for ad measurement and personalization. On iOS, follow
[Apple's guidance](https://developer.apple.com/support/user-privacy-and-data-use/)
on ATT and IDFV. Never substitute another identifier for an unavailable
advertising ID to continue tracking.

The host owns the consent UI. Track Google ad user data (`adUserData`) and personalization
(`adPersonalization`) independently. Use `granted` only for an affirmative choice,
`denied` for refusal or withdrawal and `unknown` when no choice is recorded.
Neither ATT, a country code nor access to an identifier establishes permission.
See [Google's consent policy](https://www.google.com/about/company/user-consent-policy/)
and [Firebase consent mode](https://developers.google.com/tag-platform/security/guides/app-consent).
If the app uses Firebase, update its consent settings separately.

**Missing choices can allow sharing.** The December 2026 server release defaults missing
Google fields to denied for confirmed EEA, UK and Swiss traffic unless overridden.
For other or unknown locations a missing field can resolve to granted. An explicit
denial remains a denial in metadata, but the identifiers actually sent depend on
the destination and server filters. Verify both in an isolated integration test.
If permission is required, postpone the affected processing until it is available.
Defer startup if the processing cannot be isolated. Check automatic URL handling,
initial events and optional on-device measurement before enabling them.

### Withdrawal and erasure

In 0.1.5, `start` copies its configuration before the asynchronous launch URL lookup.
A change during startup can wait behind the original configuration. The in-memory
queue can fill, startup can fail and a process exit can discard a pending update.

1. Save the latest full decision and its revision in the app first. Immediately stop
   affected app operations, including calls from screen and link handlers.
2. Pass the saved choices on launch. Re-read them after startup and apply changes
   with `updateGoogleAdsConsent`. Serialize updates and check the revision again
   after each asynchronous call. Handle rejection, including `E_TRACKHUB_QUEUE_FULL`.
   Keep the latest decision for the next launch. An update cannot recall earlier sends.
3. Check other SDKs, queued work and server-side events separately. Withdrawing
   permission and requesting deletion are separate user actions.

Example for a person who withdrew **both** choices. Run this in the app's
serialized update handler after saving the withdrawal. Keep any known regional
signal. If the request rejects, retain the saved refusal for recovery.

```ts
await Daively.updateGoogleAdsConsent({
  ...savedGoogleConsent,
  adUserData: 'denied',
  adPersonalization: 'denied',
});
```

Before erasure, persist a pending flag in the app, invalidate outstanding work and
clear app-owned caches. Detach app listeners independently so a cleanup error cannot
skip the deletion request. In 0.1.5 the wrapper also removes its automatic URL
listener before calling the native deletion method. A thrown `remove()` can prevent
that call. If the request rejects, keep the block in place and reconcile via the
app's authenticated deletion process. Do not mark the request complete on rejection
or on local dispatch alone.

For callbacks, promises and storage writes, check the pending flag and a generation
captured before the operation. Discard results from an older generation, including
after confirmation. A timeout or listener removal cannot cancel every in-flight
response. Check app and SDK storage again after relaunch. If the app cannot verify
deletion, keep measurement stopped and surface the pending request for follow-up.

### Startup failure and Android first install

Keep one application-level owner. A failed start can leave partially initialized
native state.
Correct the cause and check the latest choice before a bounded retry. An in-process retry may not recover. If it fails, defer recovery to a clean
launch. Never replay events whose permission or delivery status is uncertain.

Register `onDeferredDeepLink` before startup. On Android, also call
`resolveDeferredDeepLink()` after startup and send both results through one
allowlisted, idempotent navigation handler. Handle null, timeout, a late result
and duplicates. The initial URL lookup and Play Install Referrer are independent.
A first launch can miss the deferred path. Provide a normal entry screen and keep
navigation available. iOS 3.1.6 returns null for deferred resolution.

## Start and events

Register callbacks before start. Keep the app-specific SDK key out of logs.
This example assumes the app has already checked whether startup and the
enabled features are permitted. Supply full, current CMP snapshots. The
`saved*Consent` values, `allowGoogleOdm` and `privacyState` helpers come from
the host app. Reconciliation must apply the latest complete choices and
prevent further measurement if the result is uncertain.

```ts
import Daively from '@daively/react-native';

const failures = Daively.onDeliveryFailure(failure => {
  // Final credentialsRejected after clock recovery. Update the SDK Key and
  // restart the app; do not spin in a start() retry loop.
  showIntegrationError(failure.type);
});
// App-owned guard rejects results from a previous privacy state.
const launchGeneration = privacyState.generation;
const attribution = Daively.onAttributionChanged(value => {
  if (privacyState.isCurrentAndAllowed(launchGeneration)) updateAcquisitionUI(value.network);
});

await Daively.start({
  sdkKey: APP_TRACKHUB_SDK_KEY,
  android: {collectAdvertisingId: false},
  googleAdsConsent: savedGoogleConsent,
  openAiAdsConsent: savedOpenAiConsent,
  piplConsent: savedPiplConsent,
  // Optional: environment: {testLabToken: TRACKHUB_TEST_LAB_TOKEN},
  ios: {
    appleAttributionMode: 'active', // passive when another MMP owns Apple CVs
    googleOnDeviceMeasurement: allowGoogleOdm,
  },
}, {
  // Default: capture initial URL before native start; retain one warm-link listener.
  linking: 'automatic',
  initialURLTimeoutMs: 1000,
  onLinkError: error => reportIntegrationWarning(error.message), // redacted; never log URLs
});

// Reconcile decisions made while startup was waiting. These are host helpers.
await privacyState.reconcileLatestChoices();
privacyState.requireCurrentPermission();
await Daively.setExternalIdentity('apphud', actualApphudUserId);
await Daively.trackOnboardingShown({deduplicationId: 'onboarding-v1'});
await Daively.trackPaywallShown('onboarding_placement');
await Daively.trackPurchaseCtaTapped('inapp_placement');
await Daively.trackEvent('generation_finished', {
  callbackParams: {model: 'flux', duration_ms: 850},
  deduplicationId: generationId,
});

// On teardown:
failures.remove();
attribution.remove();
```

Promises for start/tracking/configuration resolve after dispatch to the native
SDK; they do **not** confirm server delivery or ad attribution. Native SDKs
remain authoritative for full SDK Key validation, report limits and privacy
state. Initialize once during application bootstrap, before tracking events.
Do not gate rendering or navigation on attribution/SDK network results. The
initial-link preparation wait is bounded to 1000 ms by default (1–5000 ms);
failure/timeout reports `onLinkError` and proceeds with SDK startup. Late links
are still forwarded, but they are **not guaranteed to enrich the original
first-install request**. Use a test link for cold-start checks.

Concurrent/repeated `start` calls with the same configuration share one native
initialization. A changed configuration or linking owner is rejected; use the
consent/context update APIs or restart the app rather than reinitializing from
React view callbacks. This also prevents component remounts from creating a
second listener/initial URL delivery. Native persistence still owns session
and install deduplication across process/JavaScript reloads.

Sales helpers send engagement/intent (`ob_shown`, `pw_shown`,
`purchase_cta_tapped`). Onboarding drops placement; other sales events require
typed canonical placement. They do not create financial transactions.
`trackPurchaseObserved(transactionId, productId?)` only attaches device context
to an authoritative billing transaction. Trial, revenue and refund truth still
comes from the configured Apphud/RevenueCat/S2S/store source.

## Google Ads and ChatGPT Ads links

Validate the scheme, host, route and expected parameters before forwarding a
campaign link. Keep personal details and secrets out of URLs, event parameters
and logs. If a URL fails these checks, skip measurement. Preserve the original
value of an allowed click reference. Use manual linking when app-side review
is required before forwarding. The app supplies `mayMeasureLink` for these checks. Configure platform link handlers in the host.

```ts
// Use automatic Linking only if all incoming URLs are safe and permitted.
// Do NOT add another startLinking() call in a React useEffect.

// Alternative when navigation already owns Linking:
// Obtain the original initial URL in your app bootstrap/navigation entry point.
if (originalInitialUrl && mayMeasureLink(originalInitialUrl)) {
  await Daively.handleDeepLink(originalInitialUrl);
}
await Daively.start(config, {linking: 'manual'});
// In that same navigation owner's warm URL callback, forward each URL once:
if (mayMeasureLink(originalWarmUrl)) await Daively.handleDeepLink(originalWarmUrl);
```

Automatic and manual forwarding are alternative ownership choices. Do not have
React Navigation, `startLinking`, and AppDelegate forward the same click twice.
The automatic listener lives for the app bootstrap, not a screen lifetime;
`startLinking` remains available for explicit advanced ownership and returns the
existing subscription. Removing/recreating it does not replay the initial URL.
New warm URL events supersede a slower initial-URL lookup, including after timeout.

For pre-JavaScript capture, check permission and validate the campaign URL
in AppDelegate or MainActivity before passing it to the native SDK.
Use one manual owner to avoid duplicate forwarding. Configure
the host's native URL handlers; the npm package cannot configure your schemes,
Associated Domains, intent filters or ad destinations. Android Play Install Referrer is captured by the native SDK
independently of JavaScript Linking. Use the Daively measurement URL as the ad
destination so the server carries `oppref` into the Google Play referrer.

`oppref` is the OpenAI click reference. Google uses its own Google/ODM attribution
path; do not manufacture either provider's click IDs or convert `oppref` into
`gclid`/`gbraid`. A URL with both Google and OpenAI references follows the native
provider-precedence contract; avoid mixed-provider measurement links.

On iOS, opening an installed app with a Universal Link can carry `oppref`, but
the ordinary App Store download journey does **not** automatically transfer that
reference to the newly installed app. React Native does not add deferred App
Store matching. Do not promise ChatGPT iOS install attribution based solely on
a working in-app link. Native OpenAI measurement is click-through, not a
view-through or probabilistic matching mechanism.

`onDeferredDeepLink` and `resolveDeferredDeepLink()` return an opaque configured
path or null. iOS 3.1.6 returns null for deferred resolution; it does not perform
probabilistic App Store matching. Android uses the install-referrer capability.
The host validates the path against its navigation routes before
opening it. Daively does not automatically navigate or open arbitrary URLs.

`getAttribution(timeoutMs?)` and `resolveDeferredDeepLink(timeoutMs?)` reject
with `E_TRACKHUB_TIMEOUT` after 15 seconds by default (override: 1–120000 ms).
The Android resolver may wait for the first install acknowledgement. Timeouts
do not cancel native measurement. Keep the deferred-link listener registered
to receive late results; explicit resolution also emits that event, so give
navigation to one handler. An attribution/deferred lookup never blocks app startup.

## Consent, privacy and other APIs

- `updateGoogleAdsConsent`, `updatePiplConsent`: granted/denied/unknown signals;
  false and unknown remain distinct across the bridge.
- `updateOpenAiAdsConsent`: separate `measurement`, `userData`, `personalization`
  granted/denied/unknown results for OpenAI Ads. Omission is unknown. Measurement
  must be granted for OpenAI delivery; denying user data strips optional user
  matching context and denying/unknown personalization opts out of personalization.
  Google consent, ATT and PIPL do not imply OpenAI permission. PIPL can impose
  additional restrictions; follow the platform's destination-specific policy.
  Supply current host/CMP decisions. Startup with unchanged cached consent does
  not create a newer consent revision; an explicit update call does. Do not call
  that update repeatedly on each screen render or use it to restore a withdrawn grant.
- `updateFirebaseAppInstanceId`, `updateCountryCode`, `setGoogleClickIds`:
  explicitly supplied host context; no Firebase dependency or automatic CMP inference.
- `requestAppTrackingTransparency`: explicit iOS prompt; Android returns `unavailable`.
- `handleAdAttributionReengagement(originalUrl)`: iOS Apple reengagement tag
  capture; returns the tag or null. Pass it through `EventOptions.ios.conversionTag`
  with `adAttributionTarget: 'reengagement'`. Android rejects this iOS-only API.
- `updateGoogleOnDeviceMeasurementInfo`: iOS only; Android rejects with
  `E_UNSUPPORTED_PLATFORM`. Automatic native ODM is opt-in at start.
- `setPushToken`: APNs hex on iOS, FCM token on Android. iOS accepts an optional
  `production`/`sandbox` environment; Android does not use that parameter.
- `getAttribution`, `getVersions`: asynchronous snapshots.
- `setExternalIdentity(provider, null)`: clears that billing provider's binding.

```ts
// Host helpers keep a durable pending record and stop app-owned measurement.
privacyState.blockMeasurement();
try {
  await privacyState.markErasurePending();
} catch {
  // Local persistence failed. Keep measurement blocked and continue deletion.
  privacyState.showPendingWarning();
}
// A previously installed confirmation listener can request reconciliation.
// Failure to install or remove a listener must not gate this call.
try {
  await Daively.gdprForgetMe();
} catch {
  // Keep the pending state. Do not log user data or original errors.
  privacyState.requestServerReconciliation();
}
```

Keep `onErasureCompleted` separate from the URL subscription. A listener
can disappear on process exit. Reconcile outstanding requests after relaunch
even when no callback arrived. See [withdrawal and erasure](#withdrawal-and-erasure).

## Platform setup for the developer and marketer

All OpenAI CAPI keys, Google Link IDs/credentials and advertiser reporting API
keys stay in Daively server settings. Never ship them in JS, native config,
`.env` files included in an app build, or `callbackParams`/`partnerParams`.
The app-specific SDK Key is the only Daively bootstrap credential in the app.

| Destination | Developer setup | Marketer/platform setup |
| --- | --- | --- |
| Google Ads | Signed native reports, actual Google consent/PIPL, Apphud identity, raw cold/warm Google links when relevant; on iOS configure ATT and shared ODM, below | Link the correct app/account and Google Link ID; import native `first_open` and desired paid/trial actions; choose one primary measurement provider and keep comparison providers secondary |
| ChatGPT Ads | Signed native reports carrying real `oppref`, separate OpenAI consent, billing identity; verify Android referrer and explicitly account for iOS App Store handoff limitations | One OpenAI connection for the app, existing web data source Pixel ID + server CAPI key; Save/Test validates only, then save desired event mappings; linking the app can enable real install/open delivery |

For iOS Google ODM, add `$(inherited) -ObjC` to **Debug and Release** linker flags.
Use one compatible physical Google ODM runtime if Firebase or another MMP also
depends on it; inspect the resolved version and Release archive rather than
adding another binary. The npm bridge reuses native ODM; it does not implement
an independent Google matching algorithm. Configure ATT usage text and the
native wait interval, request ATT once from the host at the appropriate UX
point, and send actual consent updates. Waiting intervals are upper bounds,
not a requirement that the user leave the application open for that duration.

Choose **exactly one** Apple conversion-value writer: `active` when Daively
owns it; `passive` when AppsFlyer/Adjust/Singular or another owner writes Apple
values. Passive does not disable normal SDK events or server measurement.
Copy the Apple postback endpoint plist snippet from the specific app's Setup;
it is independent of ATT/IDFA permission and must be added to the host app.

Events are distinct from ad platform goals: Google `first_open` is the native
install/download path. Renaming a custom event to `install_confirmed` does not
turn it into a native Download. OpenAI maps native first-open to `app_installed`
and clicked openings to `app_opened`; Apphud-confirmed trial/subscription/purchase
mappings are server-side. A purchase CTA is never financial truth.

Before launch, validate the store route, first launch and signed event delivery
with a test link and an isolated destination. After launch, review reporting
from naturally occurring traffic. Never click live ads or manufacture production
events for verification.
Also test ordinary no-link launch, timeout/late referrer, duplicate initial and
warm URL delivery, process restart, unknown/denied consent and erasure. Verify
Apphud identity before the first billing webhook; do not synthesize a purchase
just to test. `succeeded` confirms API acceptance, **not attributed conversion**.
No live provider test or ad attribution is implied by the package unit/smoke tests.

Current OpenAI setup details: [Conversions API](https://developers.openai.com/ads/conversions-api)
and [supported events](https://developers.openai.com/ads/supported-events).

## Develop

```sh
npm install
npm test
npm run codegen:check
npm pack
```

`example/App.tsx` can replace App.tsx in a new React Native 0.85.3 or 0.87 app after
installing the tarball. See `VALIDATION.md` for performed build checks and limits.
The development lockfile pins RN 0.85.3; CI runs TypeScript, unit/package tests
and actual Android/iOS Codegen with both RN 0.85.3 and 0.87.1. CI Codegen is
not a substitute for the native host builds documented in `VALIDATION.md`.
The private JSON bridge never includes raw arguments in error messages.

Architecture references: [React Native TurboModules](https://reactnative.dev/docs/turbo-native-modules-introduction),
[Swift adapter](https://reactnative.dev/docs/the-new-architecture/turbo-modules-with-swift).
