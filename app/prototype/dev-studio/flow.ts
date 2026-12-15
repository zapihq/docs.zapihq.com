import type { MobilePresentation, OutcomeId } from "./data";

/**
 * Shared Dev Studio model (Launchpad).
 *
 * Model:
 *   1. Pick the integration type you are building (hosted checkout, payment
 *      links, mobile SDK, custom checkout, or seamless API).
 *   2. Follow a guide tailored to that type, one step per screen, with sample
 *      keys, copyable code, explicit actions and a response before advancing.
 */

/* ── Integration catalog (the Dev Studio home) ─────────────────────────── */

export type IntegrationId =
  | "web-redirect"
  | "web-popup"
  | "web-inline"
  | "payment-links"
  | "android"
  | "ios"
  | "hybrid"
  | "custom-web"
  | "seamless";

export type IntegrationKind = "hosted" | "custom" | "seamless";

export type PreviewMode =
  "redirect" | "popup" | "inline" | "custom" | "mobile" | "api";

export type SdkKind = "js" | "android" | "ios" | "hybrid";

export type IntegrationDef = {
  id: IntegrationId;
  /** Short name shown on the catalog card. */
  name: string;
  /** Title shown in the guide. */
  guideTitle: string;
  kind: IntegrationKind;
  previewMode: PreviewMode;
  sdk: SdkKind | null;
  effort: "Low effort" | "High effort";
  effortLevel: "low" | "high";
  languages: string[];
  /** One line on the catalog card. */
  cardNote: string;
  /** Paragraph under the guide title. */
  guideDescription: string;
};

export const INTEGRATIONS: IntegrationDef[] = [
  {
    id: "web-redirect",
    name: "Redirect Checkout",
    guideTitle: "Zapi Checkout — Web Redirect",
    kind: "hosted",
    previewMode: "redirect",
    sdk: "js",
    effort: "Low effort",
    effortLevel: "low",
    languages: ["HTML", "React JS"],
    cardNote: "Send the Payer to Zapi's hosted checkout page.",
    guideDescription:
      "Send the Payer to Zapi's hosted checkout and confirm the payment on your server.",
  },
  {
    id: "web-popup",
    name: "Popup Checkout",
    guideTitle: "Zapi Checkout — Web Popup",
    kind: "hosted",
    previewMode: "popup",
    sdk: "js",
    effort: "Low effort",
    effortLevel: "low",
    languages: ["HTML", "React JS"],
    cardNote: "Open Zapi's hosted checkout in a popup over your storefront.",
    guideDescription:
      "Open Zapi's hosted checkout in a popup over your storefront.",
  },
  {
    id: "web-inline",
    name: "Inline Checkout",
    guideTitle: "Zapi Checkout — Web Inline",
    kind: "hosted",
    previewMode: "inline",
    sdk: "js",
    effort: "Low effort",
    effortLevel: "low",
    languages: ["HTML", "React JS"],
    cardNote:
      "Embed Zapi's checkout and shape it with your own HTML, CSS and JS.",
    guideDescription:
      "Mount Zapi's checkout inside your page, then shape the embed with your own HTML, CSS and JS.",
  },
  {
    id: "payment-links",
    name: "Payment Links",
    guideTitle: "Zapi Payment Links",
    kind: "hosted",
    previewMode: "redirect",
    sdk: null,
    effort: "Low effort",
    effortLevel: "low",
    languages: ["No code"],
    cardNote: "Create a link and share it with the Payer.",
    guideDescription:
      "Create a payment link, share it with the Payer and confirm the payment with webhooks.",
  },
  {
    id: "android",
    name: "Android",
    guideTitle: "Zapi Checkout — Android",
    kind: "hosted",
    previewMode: "mobile",
    sdk: "android",
    effort: "Low effort",
    effortLevel: "low",
    languages: ["Kotlin", "Java"],
    cardNote: "Open Zapi's hosted checkout from your Android app.",
    guideDescription: "Open Zapi's hosted checkout from your Android app.",
  },
  {
    id: "ios",
    name: "iOS",
    guideTitle: "Zapi Checkout — iOS",
    kind: "hosted",
    previewMode: "mobile",
    sdk: "ios",
    effort: "Low effort",
    effortLevel: "low",
    languages: ["Swift"],
    cardNote: "Open Zapi's hosted checkout from your iOS app.",
    guideDescription: "Open Zapi's hosted checkout from your iOS app.",
  },
  {
    id: "hybrid",
    name: "Hybrid",
    guideTitle: "Zapi Checkout — Hybrid",
    kind: "hosted",
    previewMode: "mobile",
    sdk: "hybrid",
    effort: "Low effort",
    effortLevel: "low",
    languages: ["Flutter", "React Native"],
    cardNote: "Use Zapi's hosted checkout in Flutter or React Native.",
    guideDescription:
      "Open Zapi's hosted checkout from Flutter or React Native.",
  },
  {
    id: "custom-web",
    name: "Custom Checkout",
    guideTitle: "Zapi Custom Checkout — Web",
    kind: "custom",
    previewMode: "custom",
    sdk: "js",
    effort: "High effort",
    effortLevel: "high",
    languages: ["HTML", "React JS"],
    cardNote:
      "Your own payment UI with Zapi Elements, written in HTML, CSS and JS.",
    guideDescription:
      "Write your own payment screen with HTML, CSS and JS. Zapi Elements collects the payment details.",
  },
  {
    id: "seamless",
    name: "Direct API (Seamless)",
    guideTitle: "Zapi Direct API (Seamless)",
    kind: "seamless",
    previewMode: "api",
    sdk: null,
    effort: "Low effort",
    effortLevel: "low",
    languages: ["Any HTTP client"],
    cardNote: "Confirm payments server to server without a hosted page.",
    guideDescription:
      "Confirm payments straight from your backend — no hosted checkout page.",
  },
];

export const INTEGRATION_MAP = Object.fromEntries(
  INTEGRATIONS.map((entry) => [entry.id, entry])
) as Record<IntegrationId, IntegrationDef>;

export function isIntegrationId(
  value: string | undefined
): value is IntegrationId {
  return Boolean(value && value in INTEGRATION_MAP);
}

export type IntegrationSectionDef = {
  id: string;
  title: string;
  description: string;
  groups: Array<{
    label?: string;
    items: IntegrationDef[];
  }>;
};

/** Catalog groups: hosted checkout, custom checkout, server-to-server. */
export const INTEGRATION_SECTIONS: IntegrationSectionDef[] = [
  {
    id: "checkout",
    title: "Let Zapi run checkout",
    description:
      "The Payer chooses telebirr, CBE Birr, M-Pesa, a bank, card or PayPal on a checkout we host.",
    groups: [
      {
        label: "On the web",
        items: INTEGRATIONS.filter((entry) => entry.id.startsWith("web-")),
      },
      {
        label: "In your app",
        items: INTEGRATIONS.filter(
          (entry) =>
            entry.id === "android" ||
            entry.id === "ios" ||
            entry.id === "hybrid"
        ),
      },
    ],
  },
  {
    id: "custom",
    title: "Build your own checkout",
    description:
      "Design the payment screen yourself with HTML, CSS and JS. Zapi handles the payment state and webhooks.",
    groups: [
      {
        items: INTEGRATIONS.filter((entry) => entry.id === "custom-web"),
      },
    ],
  },
  {
    id: "api",
    title: "Server-side solutions",
    description:
      "Create payment links or confirm payments from your backend with Node, Python, Go or any HTTP client.",
    groups: [
      {
        items: INTEGRATIONS.filter(
          (entry) => entry.id === "payment-links" || entry.id === "seamless"
        ),
      },
    ],
  },
];

export const RESOURCE_LINKS = [
  {
    title: "Accept a payment",
    note: "Quickstart guide",
    href: "/docs/guides/accept-a-payment",
  },
  {
    title: "Test mode",
    note: "Test keys and fixtures",
    href: "/docs/guides/test-mode",
  },
  {
    title: "Receive webhooks",
    note: "Signatures, retries and dedupe",
    href: "/docs/guides/receive-webhooks",
  },
  {
    title: "API reference",
    note: "Endpoints and schemas",
    href: "/docs/api-reference",
  },
  {
    title: "Go live",
    note: "Checklist before launch",
    href: "/docs/guides/go-live",
  },
];

export const SERVER_SDKS = [
  "Node.js",
  "Python",
  "PHP",
  "Go",
  "Java",
  ".NET",
  "Flutter",
];

/* ── Per-integration step sequence (the guide) ─────────────────────────── */

export type StepKey =
  "setup" | "sdk" | "create" | "checkout" | "pay" | "confirm" | "webhooks";

export type FlowRole = "Config" | "Client" | "Server";

export type FlowStepDef = {
  key: StepKey;
  /** Short stepper label. */
  label: string;
  role: FlowRole;
  /** Micro-tag shown in the stepper and step eyebrow. */
  roleNote: string;
  title: string;
  blurb: string;
  /** Label for the primary button that moves on after this step is done. */
  nextLabel: string;
};

const NEXT_LABELS: Record<StepKey, string> = {
  setup: "Initialize SDK",
  sdk: "Create a payment",
  create: "Open checkout",
  checkout: "Confirm the payment",
  pay: "Confirm the payment",
  confirm: "Webhooks",
  webhooks: "Run another payment",
};

function checkoutTitleFor(mode: PreviewMode): { title: string; blurb: string } {
  switch (mode) {
    case "redirect":
      return {
        title: "Load the hosted checkout",
        blurb:
          "Send the Payer to the checkout URL. Proceed to Pay opens it for this test.",
      };
    case "popup":
      return {
        title: "Open the popup checkout",
        blurb: "Open the checkout URL in a popup over your storefront.",
      };
    case "inline":
      return {
        title: "Build your inline checkout",
        blurb:
          "Edit the HTML, CSS and JS around ZapiCheckout.mount, then test the embedded checkout live.",
      };
    case "custom":
      return {
        title: "Build your custom checkout",
        blurb:
          "Edit the HTML, CSS and JS for your own payment UI, wired to Zapi Elements.",
      };
    case "mobile":
      return {
        title: "Open the mobile checkout",
        blurb:
          "Open the checkout URL in your app with the presentation you choose.",
      };
    case "api":
      return {
        title: "Pay the payment",
        blurb: "Send the confirmation call with synthetic Payer details.",
      };
  }
}

function sdkTitleFor(integration: IntegrationDef): {
  title: string;
  blurb: string;
} {
  switch (integration.sdk) {
    case "js":
      return {
        title: "Initialize the SDK",
        blurb: "Add Zapi.js to your page and initialize it in test mode.",
      };
    case "android":
      return {
        title: "Initialize the SDK",
        blurb:
          "Add the Android SDK from Gradle and initialize it in test mode.",
      };
    case "ios":
      return {
        title: "Initialize the SDK",
        blurb:
          "Add the iOS SDK with Swift Package Manager or CocoaPods and initialize it in test mode.",
      };
    case "hybrid":
      return {
        title: "Initialize the SDK",
        blurb:
          "Add the mobile SDK to your Flutter or React Native app and initialize it in test mode.",
      };
    default:
      return {
        title: "Initialize the SDK",
        blurb:
          "Add the SDK for this integration and initialize it in test mode.",
      };
  }
}

export function getIntegrationSteps(
  integration: IntegrationDef
): FlowStepDef[] {
  const base: FlowStepDef[] = [
    {
      key: "setup",
      label: "Setup",
      role: "Config",
      roleNote: "Config",
      title: "Set up test mode",
      blurb: "Use the prefilled test key. No signup, no KYC, no real money.",
      nextLabel: NEXT_LABELS.setup,
    },
  ];

  if (integration.id === "payment-links") {
    return [
      { ...base[0], nextLabel: "Create link" },
      {
        key: "create",
        label: "Create link",
        role: "Server",
        roleNote: "Server side",
        title: "Create a payment link",
        blurb:
          "Set an amount and description. Zapi returns a shareable checkout link.",
        nextLabel: "Share link",
      },
      {
        key: "checkout",
        label: "Open checkout",
        role: "Client",
        roleNote: "Shared link",
        title: "Share the checkout link",
        blurb:
          "Send the link to the Payer. Proceed to Pay opens it for this test.",
        nextLabel: NEXT_LABELS.checkout,
      },
      {
        key: "confirm",
        label: "Confirm payment",
        role: "Server",
        roleNote: "Server side",
        title: "Confirm the payment",
        blurb: "Fetch the payment from your server and show the final status.",
        nextLabel: NEXT_LABELS.confirm,
      },
      {
        key: "webhooks",
        label: "Webhooks",
        role: "Server",
        roleNote: "Server side · webhook",
        title: "Receive webhooks",
        blurb:
          "Trigger the webhook Zapi sends for this payment and verify its signature.",
        nextLabel: NEXT_LABELS.webhooks,
      },
    ];
  }

  if (integration.kind === "seamless") {
    const payCopy = checkoutTitleFor("api");
    return [
      base[0],
      {
        key: "create",
        label: "Create payment",
        role: "Server",
        roleNote: "Server side",
        title: "Create a payment",
        blurb:
          "Create the payment from your server with confirm set to false. Zapi returns the payment id and checkout URL.",
        nextLabel: "Pay payment",
      },
      {
        key: "pay",
        label: "Pay payment",
        role: "Client",
        roleNote: "Client side · API call",
        title: payCopy.title,
        blurb:
          "Send the confirmation call with the Payer's details. In test mode any synthetic details work.",
        nextLabel: NEXT_LABELS.pay,
      },
      {
        key: "confirm",
        label: "Confirm payment",
        role: "Server",
        roleNote: "Server side",
        title: "Confirm the payment",
        blurb: "Fetch the payment from your server and show the final status.",
        nextLabel: NEXT_LABELS.confirm,
      },
      {
        key: "webhooks",
        label: "Webhooks",
        role: "Server",
        roleNote: "Server side · webhook",
        title: "Receive webhooks",
        blurb:
          "Trigger the webhook Zapi sends for this payment and verify its signature.",
        nextLabel: NEXT_LABELS.webhooks,
      },
    ];
  }

  const sdkCopy = sdkTitleFor(integration);
  const checkoutCopy = checkoutTitleFor(integration.previewMode);
  const createBlurb =
    integration.kind === "custom"
      ? "Pick the rail your custom UI will collect, add the amount and reference, and create the payment."
      : "Add the amount and reference. Zapi returns a payment id and checkout URL — the Payer chooses the payment method on checkout.";

  return [
    base[0],
    {
      key: "sdk",
      label: "Initialize SDK",
      role: "Client",
      roleNote: "Client side",
      title: sdkCopy.title,
      blurb: sdkCopy.blurb,
      nextLabel: NEXT_LABELS.sdk,
    },
    {
      key: "create",
      label: "Create payment",
      role: "Server",
      roleNote: "Server side",
      title: "Create a payment",
      blurb: createBlurb,
      nextLabel: NEXT_LABELS.create,
    },
    {
      key: "checkout",
      label: "Open checkout",
      role: "Client",
      roleNote: "Client side",
      title: checkoutCopy.title,
      blurb: checkoutCopy.blurb,
      nextLabel: NEXT_LABELS.checkout,
    },
    {
      key: "confirm",
      label: "Confirm payment",
      role: "Server",
      roleNote: "Server side",
      title: "Confirm the payment",
      blurb: "Fetch the payment from your server and show the final status.",
      nextLabel: NEXT_LABELS.confirm,
    },
    {
      key: "webhooks",
      label: "Webhooks",
      role: "Server",
      roleNote: "Server side · webhook",
      title: "Receive webhooks",
      blurb:
        "Trigger the webhook Zapi sends for this payment and verify its signature.",
      nextLabel: NEXT_LABELS.webhooks,
    },
  ];
}

/* ── Gating helpers ─────────────────────────────────────────────────────── */

export type CompletionMap = Record<StepKey, boolean>;

export function emptyCompletion(): CompletionMap {
  return {
    setup: false,
    sdk: false,
    create: false,
    checkout: false,
    pay: false,
    confirm: false,
    webhooks: false,
  };
}

export function isStepReachable(
  key: StepKey,
  steps: FlowStepDef[],
  completion: CompletionMap
): boolean {
  for (const step of steps) {
    if (step.key === key) return true;
    if (!completion[step.key]) return false;
  }
  return false;
}

export function nextStepDef(
  key: StepKey,
  steps: FlowStepDef[]
): FlowStepDef | null {
  const index = steps.findIndex((step) => step.key === key);
  if (index < 0 || index === steps.length - 1) return null;
  return steps[index + 1];
}

export function previousStepDef(
  key: StepKey,
  steps: FlowStepDef[]
): FlowStepDef | null {
  const index = steps.findIndex((step) => step.key === key);
  if (index <= 0) return null;
  return steps[index - 1];
}

/* ── SDK setup content ──────────────────────────────────────────────────── */

export type SdkOption = {
  id: string;
  label: string;
  sourceLabel: string;
  source: string;
  code: string;
};

export type SdkConfig = {
  heading: string;
  note: string;
  options: SdkOption[];
};

export const SDK_CONFIGS: Record<SdkKind, SdkConfig> = {
  js: {
    heading: "Zapi.js",
    note: "Load Zapi.js once, then initialize it in test mode.",
    options: [
      {
        id: "cdn",
        label: "CDN URL",
        sourceLabel: "SDK source",
        source: "https://js.zapihq.com/v1/zapi.js",
        code: `<script src="https://js.zapihq.com/v1/zapi.js"></script>
<script>
  const zapi = Zapi.init({ mode: "test" });
</script>`,
      },
      {
        id: "npm",
        label: "NPM package",
        sourceLabel: "Package",
        source: "npm install @zapi/js",
        code: `import Zapi from "@zapi/js";

const zapi = Zapi.init({ mode: "test" });`,
      },
    ],
  },
  android: {
    heading: "Zapi Android SDK",
    note: "Add the SDK from Gradle, then initialize it in test mode.",
    options: [
      {
        id: "gradle",
        label: "Gradle",
        sourceLabel: "Package",
        source: 'implementation("dev.zapi:zapi-android:1.0.0")',
        code: `// build.gradle.kts
dependencies {
  implementation("dev.zapi:zapi-android:1.0.0")
}

// CheckoutActivity.kt
val zapi = ZapiCheckout.configure(mode = "test")`,
      },
    ],
  },
  ios: {
    heading: "Zapi iOS SDK",
    note: "Add the SDK with Swift Package Manager or CocoaPods, then initialize it in test mode.",
    options: [
      {
        id: "spm",
        label: "Swift Package",
        sourceLabel: "Package URL",
        source: "https://github.com/zapihq/zapi-ios",
        code: `import ZapiCheckout

let zapi = ZapiCheckout.configure(mode: "test")`,
      },
      {
        id: "pods",
        label: "CocoaPods",
        sourceLabel: "Pod",
        source: "pod 'ZapiCheckout', '~> 1.0'",
        code: `# Podfile
pod 'ZapiCheckout', '~> 1.0'

# CheckoutView.swift
import ZapiCheckout
let zapi = ZapiCheckout.configure(mode: "test")`,
      },
    ],
  },
  hybrid: {
    heading: "Zapi mobile SDK",
    note: "Add the SDK to your Flutter or React Native app, then initialize it in test mode.",
    options: [
      {
        id: "flutter",
        label: "Flutter",
        sourceLabel: "Package",
        source: "flutter pub add zapi_checkout",
        code: `import 'package:zapi_checkout/zapi_checkout.dart';

final zapi = ZapiCheckout.configure(mode: 'test');`,
      },
      {
        id: "react-native",
        label: "React Native",
        sourceLabel: "Package",
        source: "npm install @zapi/react-native",
        code: `import ZapiCheckout from "@zapi/react-native";

const zapi = ZapiCheckout.configure({ mode: "test" });`,
      },
    ],
  },
};

/* ── Client code for the Load Checkout step ─────────────────────────────── */

export function buildOpenCheckoutSnippet(
  integration: IntegrationDef,
  opts: {
    checkoutUrl: string;
    checkoutMode?: "sheet" | "fullscreen";
    mobilePresentation?: MobilePresentation;
  }
): string {
  const url = opts.checkoutUrl;
  const mobilePresentation = opts.mobilePresentation ?? "bottom-sheet";
  if (integration.id === "payment-links") {
    return `// Share this checkout link with the Payer
const paymentLink = ${JSON.stringify(url)};`;
  }
  switch (integration.previewMode) {
    case "redirect":
      return `// Redirect the Payer to Zapi's hosted checkout
window.location.assign(${JSON.stringify(url)});`;
    case "popup":
      return `// Open Zapi's hosted checkout in a popup
const popup = window.open(
  ${JSON.stringify(url)},
  "zapi_checkout",
  "width=460,height=720"
);`;
    case "inline":
      return `<!-- Mount Zapi's hosted checkout in a container -->
<div id="zapi-checkout"></div>
<script>
  ZapiCheckout.mount("#zapi-checkout", {
    checkoutUrl: ${JSON.stringify(url)},
    headerless: false,
  });
</script>`;
    case "custom":
      return `// Render your own payment UI with Zapi.js Elements
const checkout = Zapi.elements.create("payment", {
  checkoutUrl: ${JSON.stringify(url)},
});
checkout.mount("#payment-form");`;
    case "mobile": {
      const androidPresentation =
        mobilePresentation === "bottom-sheet"
          ? "bottom_sheet"
          : mobilePresentation;
      const iosPresentation =
        mobilePresentation === "bottom-sheet"
          ? ".bottomSheet"
          : mobilePresentation === "fullscreen"
            ? ".fullscreen"
            : ".page";
      if (integration.sdk === "android") {
        return `ZapiCheckout.open(
  this,
  checkoutUrl = ${JSON.stringify(url)},
  presentation = ${JSON.stringify(androidPresentation)},
)`;
      }
      if (integration.sdk === "ios") {
        return `ZapiCheckout.open(
  checkoutUrl: URL(string: ${JSON.stringify(url)})!,
  presentation: ${iosPresentation}
)`;
      }
      return `await ZapiCheckout.open({
  checkoutUrl: ${JSON.stringify(url)},
  presentation: ${JSON.stringify(mobilePresentation)},
});`;
    }
    case "api":
      return "";
  }
}

export function getOpenCheckoutSteps(
  integration: IntegrationDef,
  mobilePresentation: MobilePresentation = "bottom-sheet"
): string[] {
  if (integration.id === "payment-links") {
    return [
      "Create the link and send it to the Payer",
      "Payer opens the link and chooses a rail on Zapi's hosted checkout",
      "Payer approves on their phone or in their app",
      "Zapi returns the Payer to your return_url",
    ];
  }
  switch (integration.previewMode) {
    case "redirect":
      return [
        "Add Zapi.js and initialize it in test mode",
        "Send the Payer to the payment's checkout_url",
        "Payer chooses a rail and approves on their phone or in their app",
        "Zapi returns the Payer to your return_url",
      ];
    case "popup":
      return [
        "Add Zapi.js and initialize it in test mode",
        "Open checkout_url in a popup over your storefront",
        "Payer chooses a rail and approves on their phone or in their app",
        "Zapi returns the Payer to your page",
      ];
    case "inline":
      return [
        "Add Zapi.js and initialize it in test mode",
        "Mount checkout_url into #zapi-checkout on your page",
        "Shape the page and checkout with your own HTML, CSS and JS",
        "Payer pays in the embed; Zapi sends the webhook",
      ];
    case "custom":
      return [
        "Add Zapi.js and initialize it in test mode",
        "Create the Elements payment form and mount it",
        "Style the fields and button with your own HTML, CSS and JS",
        "Payer pays; Zapi sends the webhook",
      ];
    case "mobile":
      return [
        "Add the mobile SDK and initialize it in test mode",
        mobilePresentation === "bottom-sheet"
          ? "Open checkout_url as a bottom sheet over your app"
          : mobilePresentation === "fullscreen"
            ? "Open checkout_url as a full-screen checkout"
            : "Push checkout_url as a page in your app",
        "Payer chooses a rail and approves on their phone",
        mobilePresentation === "page"
          ? "Pop the page in your result callback"
          : mobilePresentation === "fullscreen"
            ? "Close the full-screen checkout in your result callback"
            : "Close the sheet in your result callback",
      ];
    case "api":
      return [
        "Send POST /v1/payments/{payment_id}/confirm with the Payer's details",
        "Zapi starts the payment and returns its status",
        "Payer approves on their phone or in their bank app",
        "Confirm the final state from your server",
      ];
  }
}

/* ── Step 4 / seamless pay actions ──────────────────────────────────────── */

/** Second action in checkout/pay: complete the Payer's attempt for the outcome. */
export const PAYER_ACTION_LABELS: Record<OutcomeId, string> = {
  success: "Approve payment",
  insufficient_funds: "Decline · insufficient funds",
  invalid_pin: "Decline · wrong PIN",
  timed_out: "Let the prompt time out",
  cancelled: "Cancel the payment",
  dropped_after_pin: "Approve, then drop the return URL",
  provider_unavailable: "Fail · rail unavailable",
};

export function payerActionLabel(outcome: OutcomeId): string {
  return PAYER_ACTION_LABELS[outcome];
}
