export type RailGroup = "Wallets" | "Banks" | "Cards" | "International";

export type RailId =
  | "telebirr"
  | "cbebirr"
  | "mpesa"
  | "cbe"
  | "boa"
  | "awash"
  | "visa"
  | "mastercard"
  | "paypal";

export type OutcomeId =
  | "success"
  | "insufficient_funds"
  | "invalid_pin"
  | "timed_out"
  | "cancelled"
  | "dropped_after_pin"
  | "provider_unavailable";

export type PaymentStatus =
  "requires_confirmation" | "processing" | "succeeded" | "failed" | "cancelled";

export type EventType =
  | "payment.processing"
  | "payment.success"
  | "payment.failed"
  | "payment.cancelled"
  | "refund.success"
  | "refund.failed"
  | "payout.processing"
  | "payout.success"
  | "payout.failed"
  | "payout.cancelled";

export type OutcomeSeverity = "ok" | "warn" | "danger" | "neutral";

export type Persona = {
  name: string;
  handle: string;
  detail: string;
};

export type Rail = {
  id: RailId;
  name: string;
  short: string;
  group: RailGroup;
  apiMethod: string;
  logo: string;
  flow: string;
  flowDetail: string;
  limit: string;
  phoneHint: string;
  persona: Persona;
  logoScale?: number;
};

export type Outcome = {
  id: OutcomeId;
  label: string;
  description: string;
  severity: OutcomeSeverity;
};

export const RAILS: Rail[] = [
  {
    id: "telebirr",
    name: "telebirr",
    short: "telebirr",
    group: "Wallets",
    apiMethod: "telebirr",
    logo: "/prototype/dev-studio/brands/telebirr.png",
    flow: "USSD push → PIN on phone",
    flowDetail:
      "Payer gets a push prompt on their telebirr phone and approves with their wallet PIN. The PIN never touches your API.",
    limit: "Up to 75,000 ETB per payment (indicative)",
    phoneHint: "+251 9xx xxx xxx",
    persona: {
      name: "Mekdes Alemu",
      handle: "0900000000",
      detail: "telebirr wallet · Ethio Telecom",
    },
    logoScale: 1.15,
  },
  {
    id: "cbebirr",
    name: "CBE Birr",
    short: "CBE Birr",
    group: "Wallets",
    apiMethod: "cbebirr",
    logo: "/prototype/dev-studio/brands/cbebirr.svg",
    flow: "App push → PIN in CBE Birr",
    flowDetail:
      "Payer approves in the CBE Birr app or USSD prompt. CBE credentials stay with CBE and are never posted to Zapi.",
    limit: "Up to 150,000 ETB per payment (indicative)",
    phoneHint: "+251 9xx xxx xxx",
    persona: {
      name: "Abebe Tesfaye",
      handle: "0900000000",
      detail: "CBE Birr wallet",
    },
  },
  {
    id: "mpesa",
    name: "M-Pesa",
    short: "M-Pesa",
    group: "Wallets",
    apiMethod: "mpesa",
    logo: "/prototype/dev-studio/brands/mpesa.svg",
    flow: "STK push → M-Pesa PIN",
    flowDetail:
      "Payer gets an STK prompt in the M-Pesa app and enters their PIN on the phone. Safaricom numbers start with 2517.",
    limit: "20 – 75,000 ETB per payment (indicative)",
    phoneHint: "+251 7xx xxx xxx",
    persona: {
      name: "Hanna Girma",
      handle: "0700000000",
      detail: "M-Pesa wallet · Safaricom Ethiopia",
    },
    logoScale: 1.1,
  },
  {
    id: "cbe",
    name: "CBE",
    short: "CBE",
    group: "Banks",
    apiMethod: "cbe",
    logo: "/prototype/dev-studio/brands/cbe.png",
    flow: "Bank app approval",
    flowDetail:
      "Payer approves the debit in the CBE mobile banking app. The bank password is never entered on the merchant site.",
    limit: "Bank limit set at onboarding",
    phoneHint: "+251 9xx xxx xxx",
    persona: {
      name: "Yonas Tadesse",
      handle: "0900000000",
      detail: "CBE bank account",
    },
    logoScale: 1.3,
  },
  {
    id: "boa",
    name: "BOA",
    short: "BOA",
    group: "Banks",
    apiMethod: "boa",
    logo: "/prototype/dev-studio/brands/boa.png",
    flow: "Bank app approval",
    flowDetail:
      "Payer approves in the BOA app. Zapi resolves the bank callback into one payment state.",
    limit: "Bank limit set at onboarding",
    phoneHint: "+251 9xx xxx xxx",
    persona: {
      name: "Selam Bekele",
      handle: "0900000000",
      detail: "BOA account",
    },
  },
  {
    id: "awash",
    name: "Awash Bank",
    short: "Awash",
    group: "Banks",
    apiMethod: "awash",
    logo: "/prototype/dev-studio/brands/awash.png",
    flow: "Bank app / USSD approval",
    flowDetail:
      "Payer approves in Awash Bank's app or USSD menu. A dropped return URL does not mean the payment failed.",
    limit: "Bank limit set at onboarding",
    phoneHint: "+251 9xx xxx xxx",
    persona: {
      name: "Dawit Mekonnen",
      handle: "0900000000",
      detail: "Awash Bank account",
    },
    logoScale: 1.1,
  },
  {
    id: "visa",
    name: "Visa",
    short: "Visa",
    group: "Cards",
    apiMethod: "card",
    logo: "/prototype/dev-studio/brands/visa.png",
    flow: "3-D Secure card form",
    flowDetail:
      "Card details are entered on Zapi's hosted surface and never touch your server. Test cards only in test mode.",
    limit: "10 – 500,000 ETB per payment (indicative)",
    phoneHint: "Test card · 4242 4242 4242 4242",
    persona: {
      name: "Samuel Desta",
      handle: "4242 •••• •••• 4242",
      detail: "Visa test card · 3-D Secure",
    },
    logoScale: 1.3,
  },
  {
    id: "mastercard",
    name: "Mastercard",
    short: "Mastercard",
    group: "Cards",
    apiMethod: "card",
    logo: "/prototype/dev-studio/brands/mastercard.svg",
    flow: "3-D Secure card form",
    flowDetail:
      "Card details are entered on Zapi's hosted surface and never touch your server. Test cards only in test mode.",
    limit: "10 – 500,000 ETB per payment (indicative)",
    phoneHint: "Test card · 5555 5555 5555 4444",
    persona: {
      name: "Samuel Desta",
      handle: "5555 •••• •••• 4444",
      detail: "Mastercard test card · 3-D Secure",
    },
    logoScale: 1.15,
  },
  {
    id: "paypal",
    name: "PayPal",
    short: "PayPal",
    group: "International",
    apiMethod: "paypal",
    logo: "/prototype/dev-studio/brands/paypal.svg",
    flow: "Redirect → approve at PayPal",
    flowDetail:
      "Payer leaves for PayPal, approves, and comes back. Zapi still reports one payment state and one event stream.",
    limit: "International rail · enabled at onboarding",
    phoneHint: "test buyer · alula@zapihq.com",
    persona: {
      name: "Sara Hailu",
      handle: "alula@zapihq.com",
      detail: "PayPal test buyer",
    },
  },
];

export const RAIL_MAP: Record<RailId, Rail> = Object.fromEntries(
  RAILS.map((rail) => [rail.id, rail])
) as Record<RailId, Rail>;

export const RAIL_GROUPS: RailGroup[] = [
  "Wallets",
  "Banks",
  "Cards",
  "International",
];

export const OUTCOMES: Outcome[] = [
  {
    id: "success",
    label: "Success",
    description:
      "Payer approves on their phone or wallet app. The webhook payment.success is your source of truth.",
    severity: "ok",
  },
  {
    id: "insufficient_funds",
    label: "Insufficient funds",
    description:
      "Wallet or account balance is too low. Payment ends failed with insufficient_funds.",
    severity: "danger",
  },
  {
    id: "invalid_pin",
    label: "Wrong PIN",
    description:
      "Payer enters the wrong wallet or bank PIN on their phone. The provider declines it.",
    severity: "danger",
  },
  {
    id: "timed_out",
    label: "Timed out",
    description:
      "Payer closes the app or ignores the prompt until expires_at. Payment ends failed with timed_out.",
    severity: "warn",
  },
  {
    id: "cancelled",
    label: "Payer cancelled",
    description:
      "Payer taps cancel on the checkout page. Payment ends cancelled, not failed.",
    severity: "neutral",
  },
  {
    id: "dropped_after_pin",
    label: "Data drops after PIN",
    description:
      "Return URL never fires after approval. Payment still succeeds and the webhook arrives later.",
    severity: "warn",
  },
  {
    id: "provider_unavailable",
    label: "Rail unavailable",
    description:
      "The bank or wallet is temporarily unavailable. Payment ends failed with provider_unavailable.",
    severity: "danger",
  },
];

export const OUTCOME_MAP: Record<OutcomeId, Outcome> = Object.fromEntries(
  OUTCOMES.map((outcome) => [outcome.id, outcome])
) as Record<OutcomeId, Outcome>;

export function outcomeLabelForRail(outcome: OutcomeId, rail: Rail): string {
  if (outcome === "invalid_pin") {
    if (rail.group === "Cards") return "3-D Secure failed";
    if (rail.id === "paypal") return "PayPal declined";
    return "Wrong PIN";
  }
  return OUTCOME_MAP[outcome].label;
}

export function outcomeDescriptionForRail(
  outcome: OutcomeId,
  rail: Rail
): string {
  if (outcome === "invalid_pin") {
    if (rail.group === "Cards")
      return "Payer fails 3-D Secure on the card step. Zapi emits payment.failed with provider_declined.";
    if (rail.id === "paypal")
      return "PayPal declines the approval. Zapi emits payment.failed with provider_declined.";
    return `Payer enters the wrong ${rail.short} PIN on their phone. The PIN never reaches your server.`;
  }
  if (outcome === "dropped_after_pin" && rail.group === "Cards") {
    return "Payer finishes 3-D Secure and closes the tab. The return URL never fires, but payment.success still arrives by webhook.";
  }
  return OUTCOME_MAP[outcome].description;
}

export function statusForOutcome(outcome: OutcomeId): PaymentStatus {
  switch (outcome) {
    case "success":
    case "dropped_after_pin":
      return "succeeded";
    case "cancelled":
      return "cancelled";
    case "insufficient_funds":
    case "invalid_pin":
    case "timed_out":
    case "provider_unavailable":
      return "failed";
  }
}

export function failureForOutcome(outcome: OutcomeId): {
  code: string | null;
  message: string | null;
} {
  switch (outcome) {
    case "success":
    case "dropped_after_pin":
      return { code: null, message: null };
    case "insufficient_funds":
      return {
        code: "insufficient_funds",
        message: "The payer's wallet or bank account has insufficient funds.",
      };
    case "invalid_pin":
      return {
        code: "provider_declined",
        message:
          "The provider declined the payment after payer authentication.",
      };
    case "timed_out":
      return {
        code: "timed_out",
        message: "The checkout expired before the payer approved.",
      };
    case "cancelled":
      return {
        code: "payer_cancelled",
        message: "The payer cancelled the checkout.",
      };
    case "provider_unavailable":
      return {
        code: "provider_unavailable",
        message: "The provider is temporarily unavailable.",
      };
  }
}

export function eventTypeForOutcome(outcome: OutcomeId): EventType {
  switch (outcome) {
    case "success":
    case "dropped_after_pin":
      return "payment.success";
    case "cancelled":
      return "payment.cancelled";
    default:
      return "payment.failed";
  }
}

export function outcomeSeverityForPayment(outcome: OutcomeId): OutcomeSeverity {
  if (outcome === "success" || outcome === "dropped_after_pin") return "ok";
  if (outcome === "cancelled") return "neutral";
  if (outcome === "timed_out") return "warn";
  return "danger";
}

export const TEST_KEY_DEFAULT = "sk_test_9f2c1a4b7d";
export const WEBHOOK_SECRET_DEFAULT = "whsec_test_7d2m4p9x3k";
export const DEFAULT_IDEMPOTENCY_KEY = "req_9x8h2m";
export const DEFAULT_AMOUNT_SANTIM = 100000;
export const DEFAULT_REFERENCE = "order_1042";
export const DEFAULT_DESCRIPTION = "Everyday essentials";
export const DEFAULT_PAYMENT_ID = "pay_9f2c1a";
export const DEFAULT_EVENT_ID = "evt_3k8m1p";
export const API_BASE = "https://api.zapihq.com/v1";
export const CHECKOUT_ORIGIN = "https://pay.zapihq.com";
export const WEBHOOK_TIMESTAMP = String(
  Math.floor(Date.parse("2026-12-15T12:16:04Z") / 1000)
);

export function checkoutUrlFor(paymentId: string): string {
  return `${CHECKOUT_ORIGIN}/${paymentId}`;
}

export function formatAmount(santim: number): string {
  const hasCents = santim % 100 !== 0;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(santim / 100);
  return `${formatted} ETB`;
}

export function formatSantim(santim: number): string {
  return new Intl.NumberFormat("en-US").format(santim);
}

export function parseAmountInput(value: string): number | null {
  const cleaned = value.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const santim = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  if (!Number.isSafeInteger(santim) || santim < 1) return null;
  return santim;
}

export function toAmountInput(santim: number): string {
  return santim % 100 === 0 ? String(santim / 100) : (santim / 100).toFixed(2);
}

export type PaymentSnapshot = {
  id: string;
  object: "payment";
  amount: number;
  currency: "ETB";
  status: PaymentStatus;
  /** Null on hosted payments until the Payer picks a rail on checkout. */
  payment_method: string | null;
  reference: string | null;
  description: string | null;
  metadata: Record<string, string>;
  checkout_url: string | null;
  expires_at: string;
  failure_code: string | null;
  failure_message: string | null;
  created: string;
  livemode: boolean;
};

export function buildPaymentSnapshot(opts: {
  id?: string;
  /** Omit on hosted Checkout payments until the Payer picks a method. */
  railId?: RailId | null;
  amountSantim: number;
  reference?: string;
  description?: string;
  outcome?: OutcomeId;
  status?: PaymentStatus;
  created?: string;
  expiresAt?: string;
  includeCheckoutUrl?: boolean;
}): PaymentSnapshot {
  const rail = opts.railId ? RAIL_MAP[opts.railId] : null;
  const outcome = opts.outcome ?? "success";
  const status = opts.status ?? statusForOutcome(outcome);
  const failure = failureForOutcome(outcome);
  const final =
    status === "succeeded" || status === "failed" || status === "cancelled";
  const id = opts.id ?? DEFAULT_PAYMENT_ID;
  const includeCheckoutUrl = opts.includeCheckoutUrl ?? !final;
  return {
    id,
    object: "payment",
    amount: opts.amountSantim,
    currency: "ETB",
    status,
    payment_method: rail ? rail.apiMethod : null,
    reference: opts.reference ?? null,
    description: opts.description ?? null,
    metadata: { store: "Addis Market" },
    checkout_url: includeCheckoutUrl ? checkoutUrlFor(id) : null,
    expires_at: opts.expiresAt ?? "2026-12-15T12:30:02Z",
    failure_code: failure.code,
    failure_message: failure.message,
    created: opts.created ?? "2026-12-15T12:15:02Z",
    livemode: false,
  };
}

export type RefundSnapshot = {
  id: string;
  object: "refund";
  payment: string;
  amount: number;
  currency: "ETB";
  status: "pending" | "succeeded" | "failed";
  reason: string | null;
  description: string | null;
  metadata: Record<string, string>;
  failure_code: string | null;
  created: string;
  livemode: false;
};

export type EventSnapshot = {
  id: string;
  object: "event";
  type: EventType;
  created: string;
  livemode: false;
  data: { object: PaymentSnapshot | RefundSnapshot };
};

export function buildRefundSnapshot(opts: {
  id?: string;
  paymentId: string;
  amountSantim: number;
  status?: "pending" | "succeeded" | "failed";
  reason?: string | null;
  created?: string;
}): RefundSnapshot {
  return {
    id: opts.id ?? "refnd_4k1q7c",
    object: "refund",
    payment: opts.paymentId,
    amount: opts.amountSantim,
    currency: "ETB",
    status: opts.status ?? "succeeded",
    reason: opts.reason ?? "requested_by_payer",
    description: null,
    metadata: {},
    failure_code: null,
    created: opts.created ?? "2026-12-15T12:17:10Z",
    livemode: false,
  };
}

export function buildEventEnvelope(opts: {
  type: EventType;
  payment: PaymentSnapshot;
  id?: string;
  created?: string;
}): EventSnapshot {
  return {
    id: opts.id ?? DEFAULT_EVENT_ID,
    object: "event",
    type: opts.type,
    created: opts.created ?? "2026-12-15T12:16:04Z",
    livemode: false,
    data: { object: opts.payment },
  };
}

export function buildRefundEventEnvelope(opts: {
  type: "refund.success" | "refund.failed";
  refund: RefundSnapshot;
  id?: string;
  created?: string;
}): EventSnapshot {
  return {
    id: opts.id ?? "evt_7q2n5r",
    object: "event",
    type: opts.type,
    created: opts.created ?? "2026-12-15T12:17:12Z",
    livemode: false,
    data: { object: opts.refund },
  };
}

export type RequestBody = {
  amount: number;
  currency: "ETB";
  payment_method?: string;
  reference?: string;
  description?: string;
  confirm?: boolean;
};

export function buildRequestBody(opts: {
  /** Omit for hosted Checkout: the Payer picks the method on checkout. */
  railId?: RailId | null;
  amountSantim: number;
  reference?: string;
  description?: string;
  confirm?: boolean;
}): RequestBody {
  const body: RequestBody = {
    amount: opts.amountSantim,
    currency: "ETB",
  };
  if (opts.railId) body.payment_method = RAIL_MAP[opts.railId].apiMethod;
  if (opts.reference) body.reference = opts.reference;
  if (opts.description) body.description = opts.description;
  if (opts.confirm === false) body.confirm = false;
  return body;
}

export function buildHeaders(
  testKey: string,
  idempotencyKey: string
): Record<string, string> {
  return {
    Authorization: `Bearer ${testKey}`,
    "Idempotency-Key": idempotencyKey,
    "Content-Type": "application/json",
  };
}

export type PaymentLinkSnapshot = {
  id: string;
  url: string;
  amount: number;
  currency: "ETB";
  description: string;
  methods: RailId[];
  expiresAt: string;
  status: "active" | "paid" | "expired";
  created: string;
};

export function buildPaymentLink(opts: {
  id?: string;
  amountSantim: number;
  description: string;
  methods: RailId[];
}): PaymentLinkSnapshot {
  const id = opts.id ?? "pay_4m7k2d";
  return {
    id,
    url: checkoutUrlFor(id),
    amount: opts.amountSantim,
    currency: "ETB",
    description: opts.description || "Payment link",
    methods: opts.methods,
    expiresAt: "2026-12-22T12:15:02Z",
    status: "active",
    created: "2026-12-15T12:15:02Z",
  };
}

export const TRACE_FIXTURES: Array<{
  id: string;
  railId: RailId;
  amountSantim: number;
  reference: string;
  outcome: OutcomeId;
  time: string;
}> = [
  {
    id: "pay_9f2c1a",
    railId: "telebirr",
    amountSantim: 100000,
    reference: "order_1042",
    outcome: "success",
    time: "12:15",
  },
  {
    id: "pay_7d4e02",
    railId: "cbebirr",
    amountSantim: 45000,
    reference: "order_1043",
    outcome: "dropped_after_pin",
    time: "11:48",
  },
  {
    id: "pay_43b1c9",
    railId: "mpesa",
    amountSantim: 250000,
    reference: "order_1044",
    outcome: "timed_out",
    time: "11:22",
  },
  {
    id: "pay_8a01fe",
    railId: "visa",
    amountSantim: 120000,
    reference: "order_1045",
    outcome: "success",
    time: "10:57",
  },
  {
    id: "pay_5c2b77",
    railId: "paypal",
    amountSantim: 340000,
    reference: "order_1046",
    outcome: "provider_unavailable",
    time: "10:31",
  },
  {
    id: "pay_6e9a10",
    railId: "awash",
    amountSantim: 600000,
    reference: "order_1047",
    outcome: "insufficient_funds",
    time: "09:54",
  },
];

export const CHECKOUT_MODES = [
  {
    id: "redirect",
    label: "Redirect",
    blurb: "Send the payer to Zapi's hosted checkout page.",
  },
  {
    id: "popup",
    label: "Popup",
    blurb: "Open hosted checkout in a modal over your storefront.",
  },
  {
    id: "inline",
    label: "Inline",
    blurb: "Embed checkout in a panel on your page, header optional.",
  },
  {
    id: "custom",
    label: "Custom",
    blurb: "Your own payment UI wired to the same Zapi payment state.",
  },
  {
    id: "mobile",
    label: "Mobile",
    blurb:
      "Open checkout from your mobile app as a sheet, full screen or page.",
  },
] as const;

export type CheckoutMode = (typeof CHECKOUT_MODES)[number]["id"];

export const ACCENT_SWATCHES = [
  { id: "indigo", label: "Clearing indigo", hex: "#4338ca" },
  { id: "teal", label: "Teal", hex: "#0c7669" },
  { id: "clay", label: "Clay", hex: "#a8481f" },
  { id: "plum", label: "Plum", hex: "#743a8c" },
] as const;

export const MERCHANTS = [
  {
    id: "addis-market",
    name: "Addis Market",
    item: "Everyday essentials",
    url: "addismarket.et",
  },
  {
    id: "buna-house",
    name: "Buna House",
    item: "Coffee subscription",
    url: "bunahouse.et",
  },
  {
    id: "kuriftu-books",
    name: "Kuriftu Books",
    item: "Book bundle",
    url: "kuriftubooks.et",
  },
] as const;

export type MobilePresentation = "bottom-sheet" | "fullscreen" | "page";

export type CheckoutTheme = {
  accent: string;
  mode: "light" | "dark";
  merchantName: string;
  merchantUrl: string;
  merchantLogo: string | null;
};

export const DEFAULT_CHECKOUT_THEME: CheckoutTheme = {
  accent: "#4338ca",
  mode: "light",
  merchantName: MERCHANTS[0].name,
  merchantUrl: MERCHANTS[0].url,
  merchantLogo: null,
};

export const MOBILE_PRESENTATIONS: Array<{
  id: MobilePresentation;
  label: string;
  note: string;
}> = [
  {
    id: "bottom-sheet",
    label: "Bottom sheet",
    note: "Slides up over your app with a handle and rounded top corners.",
  },
  {
    id: "fullscreen",
    label: "Full screen",
    note: "Covers the whole app screen with a close control.",
  },
  {
    id: "page",
    label: "Page",
    note: "Pushes onto your navigation stack with a back arrow.",
  },
];

export const SNIPPET_LANGUAGES = [
  "cURL",
  "Node",
  "Python",
  "PHP",
  "Go",
  "Java",
  ".NET",
  "Flutter",
] as const;

export type SnippetLanguage = (typeof SNIPPET_LANGUAGES)[number];

export type SnippetState = {
  /** Null/omitted for hosted Checkout: the Payer picks the rail on checkout. */
  railId?: RailId | null;
  amountSantim: number;
  reference: string;
  description: string;
  testKey: string;
  idempotencyKey: string;
  confirm: boolean;
  checkoutMode: CheckoutMode;
  paymentId?: string;
};

function quote(value: string): string {
  return JSON.stringify(value);
}

export function buildSnippet(
  language: SnippetLanguage | "Checkout",
  state: SnippetState
): string {
  const rail = state.railId ? RAIL_MAP[state.railId] : null;
  const method = rail?.apiMethod ?? null;
  const amount = state.amountSantim;
  const ref = state.reference || "order_1042";
  const desc = state.description || "Everyday essentials";
  const checkoutUrl = checkoutUrlFor(state.paymentId ?? DEFAULT_PAYMENT_ID);
  const confirmLine = state.confirm === false ? "\n    confirm: false," : "";
  const jsMethod = method ? `\n    payment_method: ${quote(method)},` : "";
  const tsMethod = method ? `\n  payment_method: ${quote(method)},` : "";

  if (language === "Checkout") {
    switch (state.checkoutMode) {
      case "redirect":
        return `// Redirect to Zapi's hosted checkout
const payment = await zapi.payments.create({
  amount: ${amount},
  currency: "ETB",${tsMethod}
  reference: ${quote(ref)},
});

window.location.assign(payment.checkout_url);`;
      case "popup":
        return `// Popup: open hosted checkout over your storefront
const payment = await zapi.payments.create({
  amount: ${amount},
  currency: "ETB",${tsMethod}
  reference: ${quote(ref)},
});

const popup = window.open(
  payment.checkout_url,
  "zapi_checkout",
  "width=440,height=720"
);`;
      case "inline":
        return `<!-- Inline: mount hosted checkout in a container -->
<div id="zapi-checkout"></div>

<script>
  ZapiCheckout.mount("#zapi-checkout", {
    checkoutUrl: ${quote(checkoutUrl)},
    headerless: false,
  });
</script>`;
      case "custom":
        return `// Custom checkout: your UI, Zapi's payment state
const payment = await fetch("/api/zapi/payments", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    amount: ${amount},
    currency: "ETB",${jsMethod}
  }),
}).then((res) => res.json());

// Poll or wait for the webhook, then show the result.
console.log(payment.id);`;
      case "mobile":
        return `// Mobile SDK: open checkout in a sheet
import ZapiCheckout from "@zapi/mobile";

const payment = await zapi.payments.create({
  amount: ${amount},
  currency: "ETB",${tsMethod}
  reference: ${quote(ref)},
});

await ZapiCheckout.open({
  checkoutUrl: payment.checkout_url,
  presentation: "sheet",
});`;
    }
  }

  switch (language) {
    case "cURL": {
      const body = buildRequestBody({
        railId: state.railId,
        amountSantim: state.amountSantim,
        reference: state.reference,
        description: state.description,
        confirm: state.confirm,
      });
      return `curl -X POST ${API_BASE}/payments \\
  -H "Authorization: Bearer ${state.testKey}" \\
  -H "Idempotency-Key: ${state.idempotencyKey}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(body, null, 2)}'`;
    }
    case "Node":
      return `import Zapi from "@zapi/node";

const zapi = new Zapi(${quote(state.testKey)});

const payment = await zapi.payments.create(
  {
    amount: ${amount},
    currency: "ETB",${jsMethod}
    reference: ${quote(ref)},
    description: ${quote(desc)},${confirmLine}
  },
  { idempotencyKey: ${quote(state.idempotencyKey)} },
);

console.log(payment.checkout_url);`;
    case "Python":
      return `from zapi import Zapi

zapi = Zapi(${quote(state.testKey)})

payment = zapi.payments.create(
    {
        "amount": ${amount},
        "currency": "ETB",${method ? `\n        "payment_method": ${quote(method)},` : ""}
        "reference": ${quote(ref)},
        "description": ${quote(desc)},${
          state.confirm === false ? `\n        "confirm": False,` : ""
        }
    },
    idempotency_key=${quote(state.idempotencyKey)},
)

print(payment.checkout_url)`;
    case "PHP":
      return `<?php
require 'vendor/autoload.php';

use Zapi\\Client;

$zapi = new Client(${quote(state.testKey)});

$payment = $zapi->payments->create([
    'amount' => ${amount},
    'currency' => 'ETB',${method ? `\n    'payment_method' => ${quote(method)},` : ""}
    'reference' => ${quote(ref)},
    'description' => ${quote(desc)},${
      state.confirm === false ? `\n    'confirm' => false,` : ""
    }
], ['idempotency_key' => ${quote(state.idempotencyKey)}]);

echo $payment->checkout_url;`;
    case "Go":
      return `package main

import (
	"context"
	"fmt"

	"github.com/zapihq/zapi-go"
)

func main() {
	client := zapi.New(${quote(state.testKey)})

	payment, err := client.Payments.Create(
		context.Background(),
		zapi.PaymentCreateParams{
			Amount:        ${amount},
			Currency:      "ETB",${method ? `\n\t\t\tPaymentMethod: ${quote(method)},` : ""}
			Reference:     zapi.String(${quote(ref)}),
			Description:   zapi.String(${quote(desc)}),
		},
		zapi.WithIdempotencyKey(${quote(state.idempotencyKey)}),
	)
	if err != nil {
		panic(err)
	}

	fmt.Println(payment.CheckoutURL)
}`;
    case "Java":
      return `import com.zapi.ZapiClient;
import com.zapi.PaymentCreateParams;

ZapiClient zapi = new ZapiClient(${quote(state.testKey)});

Payment payment = zapi.payments().create(
    PaymentCreateParams.builder()
        .amount(${amount}L)
        .currency("ETB")${method ? `\n        .paymentMethod(${quote(method)})` : ""}
        .reference(${quote(ref)})
        .description(${quote(desc)})
        .build(),
    ${quote(state.idempotencyKey)}
);

System.out.println(payment.checkoutUrl());`;
    case ".NET":
      return `using Zapi;

var zapi = new ZapiClient(${quote(state.testKey)});

var payment = await zapi.Payments.CreateAsync(
    new PaymentCreateParams
    {
        Amount = ${amount},
        Currency = "ETB",${method ? `\n        PaymentMethod = ${quote(method)},` : ""}
        Reference = ${quote(ref)},
        Description = ${quote(desc)},
    },
    idempotencyKey: ${quote(state.idempotencyKey)}
);

Console.WriteLine(payment.CheckoutUrl);`;
    case "Flutter":
      return `import 'package:zapi/zapi.dart';

final zapi = Zapi(${quote(state.testKey)});

final payment = await zapi.payments.create(
  amount: ${amount},
  currency: 'ETB',${method ? `\n  paymentMethod: ${quote(method)},` : ""}
  reference: ${quote(ref)},
  description: ${quote(desc)},
  idempotencyKey: ${quote(state.idempotencyKey)},
);

print(payment.checkoutUrl);`;
  }
}

export const PERSONA_LIST: Persona[] = RAILS.map((rail) => ({
  ...rail.persona,
}));

export const CHECKOUT_COPY = {
  testMode: "Test mode",
  noRealMoney: "No real money moves in test mode.",
  illustrative: "Prototype fixture · values are illustrative",
} as const;
