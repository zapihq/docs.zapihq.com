"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
} from "react";
import {
  AppWindow,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  Code2,
  KeyRound,
  Layers,
  Link2,
  ListChecks,
  LockKeyhole,
  PanelsTopLeft,
  RefreshCw,
  Smartphone,
  Tablet,
  Terminal,
  Upload,
  Webhook,
} from "lucide-react";

import {
  API_BASE,
  DEFAULT_CHECKOUT_THEME,
  DEFAULT_DESCRIPTION,
  DEFAULT_IDEMPOTENCY_KEY,
  DEFAULT_REFERENCE,
  MOBILE_PRESENTATIONS,
  OUTCOMES,
  OUTCOME_MAP,
  RAILS,
  RAIL_GROUPS,
  RAIL_MAP,
  SNIPPET_LANGUAGES,
  TEST_KEY_DEFAULT,
  buildEventEnvelope,
  buildPaymentSnapshot,
  buildSnippet,
  checkoutUrlFor,
  eventTypeForOutcome,
  failureForOutcome,
  formatAmount,
  formatSantim,
  outcomeDescriptionForRail,
  outcomeLabelForRail,
  outcomeSeverityForPayment,
  parseAmountInput,
  statusForOutcome,
  toAmountInput,
  type CheckoutMode,
  type CheckoutTheme,
  type MobilePresentation,
  type OutcomeId,
  type PaymentSnapshot,
  type Rail,
  type RailId,
  type SnippetLanguage,
} from "./data";
import {
  INTEGRATION_MAP,
  INTEGRATION_SECTIONS,
  RESOURCE_LINKS,
  SDK_CONFIGS,
  SERVER_SDKS,
  buildOpenCheckoutSnippet,
  emptyCompletion,
  getIntegrationSteps,
  getOpenCheckoutSteps,
  isIntegrationId,
  isStepReachable,
  nextStepDef,
  previousStepDef,
  type CompletionMap,
  type IntegrationDef,
  type IntegrationId,
  type StepKey,
} from "./flow";
import {
  CheckoutCodeStudio,
  CheckoutPreview,
  CodeBlock,
  CopyButton,
  JsonBlock,
  RailLogo,
  SdkLogo,
  SignaturePanel,
  StatusPill,
  SwatchPicker,
  WebhookEventCard,
  ZapiLogo,
  statusTone,
  type CheckoutPreviewMode,
  type StudioDraft,
  type Tone,
} from "./ui";

type CheckoutStatus =
  "idle" | "processing" | "succeeded" | "failed" | "cancelled";
type KitTab = "checklist" | "sdks";
type CreatedPayment = { id: string; snapshot: PaymentSnapshot };
type CreateErrors = { amount?: string; reference?: string };

const WEBHOOK_ENDPOINT = "https://hooks.addismarket.et/zapi";

const DOC_RESOURCES = RESOURCE_LINKS.filter(
  (resource) =>
    !/refund/i.test(resource.title) && !/refund/i.test(resource.href)
);

const CREATE_ONWARD: StepKey[] = [
  "create",
  "checkout",
  "pay",
  "confirm",
  "webhooks",
];
const CHECKOUT_ONWARD: StepKey[] = ["checkout", "pay", "confirm", "webhooks"];
const PAY_ONWARD: StepKey[] = ["pay", "confirm", "webhooks"];

const PAYMENT_STATES: Array<{
  id: "succeeded" | "processing" | "failed" | "cancelled";
  label: string;
}> = [
  { id: "succeeded", label: "Succeeded" },
  { id: "processing", label: "Processing" },
  { id: "failed", label: "Failed" },
  { id: "cancelled", label: "Cancelled" },
];

const CHECKLIST_ITEMS = [
  {
    id: "keys",
    title: "Move to live keys",
    note: "Rotate test keys before launch.",
  },
  {
    id: "verify",
    title: "Verify signatures",
    note: "Check Zapi-Signature on the raw body.",
  },
  {
    id: "dedupe",
    title: "Dedupe on event id",
    note: "Record processed evt ids.",
  },
  {
    id: "fetch",
    title: "Fetch before fulfilling",
    note: "Confirm the Payment before shipping.",
  },
] as const;

function isRailId(value?: string): value is RailId {
  return Boolean(value && value in RAIL_MAP);
}

function isOutcomeId(value?: string): value is OutcomeId {
  return Boolean(value && value in OUTCOME_MAP);
}

function initialAmountInput(params: Record<string, string>): string {
  const raw = params.amount;
  if (raw && /^\d+$/.test(raw)) {
    const santim = Number(raw);
    if (Number.isSafeInteger(santim) && santim >= 1)
      return toAmountInput(santim);
  }
  return "1000";
}

function randomHex(length: number): string {
  let out = "";
  while (out.length < length) {
    out += Math.floor(Math.random() * 0xffffffff)
      .toString(16)
      .padStart(8, "0");
  }
  return out.slice(0, length);
}

function scrollTop(): void {
  if (typeof window !== "undefined") window.scrollTo({ top: 0 });
}

function checkoutStatusForOutcome(outcome: OutcomeId): CheckoutStatus {
  const status = statusForOutcome(outcome);
  if (status === "succeeded") return "succeeded";
  if (status === "cancelled") return "cancelled";
  if (status === "failed") return "failed";
  return "processing";
}

function checkoutStatusLabel(status: CheckoutStatus): string {
  switch (status) {
    case "idle":
      return "Idle";
    case "processing":
      return "Processing";
    case "succeeded":
      return "Succeeded";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
  }
}

function checkoutStatusTone(status: CheckoutStatus): Tone {
  if (status === "idle") return "neutral";
  if (status === "processing") return "info";
  if (status === "succeeded") return "ok";
  if (status === "failed") return "danger";
  return "neutral";
}

function integrationIcon(id: IntegrationId): typeof ArrowUpRight {
  switch (id) {
    case "web-redirect":
      return ArrowUpRight;
    case "web-popup":
      return AppWindow;
    case "web-inline":
      return PanelsTopLeft;
    case "android":
      return Smartphone;
    case "ios":
      return Tablet;
    case "hybrid":
      return Layers;
    case "custom-web":
      return Code2;
    case "payment-links":
      return Link2;
    case "seamless":
      return Terminal;
  }
}

function previewModeFor(integration: IntegrationDef): CheckoutPreviewMode {
  return integration.previewMode === "api"
    ? "redirect"
    : integration.previewMode;
}

function snippetCheckoutModeFor(
  integration: IntegrationDef | null
): CheckoutMode {
  if (!integration || integration.previewMode === "api") return "redirect";
  return integration.previewMode;
}

function homeModeLabel(integration: IntegrationDef): string {
  if (integration.id === "payment-links") return "Payment link";
  switch (integration.previewMode) {
    case "redirect":
      return "Redirect";
    case "popup":
      return "Popup";
    case "inline":
      return "Inline embed";
    case "custom":
      return "Custom UI";
    case "mobile":
      return "Mobile";
    case "api":
      return "Direct API";
  }
}

function techLabelFor(integration: IntegrationDef): string {
  if (integration.id === "custom-web") return "Zapi.js Elements";
  if (integration.id === "payment-links") return "Payment link";
  switch (integration.sdk) {
    case "js":
      return "Zapi.js";
    case "android":
      return "Android SDK";
    case "ios":
      return "iOS SDK";
    case "hybrid":
      return "Flutter · React Native";
    default:
      return "HTTP API";
  }
}

function hasConfirmField(code: string): boolean {
  return /confirm["']?\s*(?::|=>)/i.test(code);
}

function ensureSeamlessConfirm(
  language: SnippetLanguage,
  code: string
): string {
  if (language === "cURL" || hasConfirmField(code)) return code;
  switch (language) {
    case "Go":
      return code.replace(
        /(\n\s*Description:\s+zapi\.String\([^\n]+\),)/,
        "$1\n\t\t\tConfirm:       zapi.Bool(false),"
      );
    case "Java":
      return code.replace(
        /(\n\s*\.description\([^\n]+\))/,
        "$1\n        .confirm(false)"
      );
    case ".NET":
      return code.replace(
        /(\n\s*Description = [^\n]+,)/,
        "$1\n        Confirm = false,"
      );
    case "Flutter":
      return code.replace(
        /(\n\s*description: [^\n]+,)/,
        "$1\n  confirm: false,"
      );
    default:
      return code;
  }
}

function buildVerifyRequest(paymentId: string, testKey: string): string {
  return `curl -X GET ${API_BASE}/payments/${paymentId} \\
  -H "Authorization: Bearer ${testKey}"`;
}

function buildPayConfirmRequest(
  paymentId: string,
  testKey: string,
  rail: Rail
): string {
  const body = {
    payment_method: rail.apiMethod,
    phone: rail.persona.handle,
  };
  return `curl -X POST ${API_BASE}/payments/${paymentId}/confirm \\
  -H "Authorization: Bearer ${testKey}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(body, null, 2)}'`;
}

function HomeDiagram({ integration }: { integration: IntegrationDef }) {
  const methodLogos = RAILS.slice(0, 3).map((entry) => (
    <span key={entry.id} className="lp-dia-method">
      <Image
        unoptimized
        loading="eager"
        src={entry.logo}
        alt=""
        width={160}
        height={64}
        className="lp-dia-method-logo"
      />
    </span>
  ));
  if (integration.id === "payment-links") {
    return (
      <div className="lp-dia lp-dia-link">
        <div className="lp-dia-link-card">
          <div className="lp-dia-merchant">
            <ZapiLogo className="lp-dia-mark" />
            <div>
              <strong>Addis Market</strong>
              <span>Payment link · Test mode</span>
            </div>
          </div>
          <div className="lp-dia-link-row">
            <span>Amount due</span>
            <strong>1,000 ETB</strong>
          </div>
          <div className="lp-dia-link-url">
            <Link2 size={12} aria-hidden="true" />
            <code>pay.zapihq.com/pay_9f2c1a</code>
          </div>
          <div className="lp-dia-pay">
            Share payment link
            <ArrowRight size={14} aria-hidden="true" />
          </div>
        </div>
        <div className="lp-dia-link-foot">
          <Link2 size={13} aria-hidden="true" />
          Payer picks a rail at checkout
        </div>
      </div>
    );
  }
  switch (integration.previewMode) {
    case "redirect":
      return (
        <div className="lp-dia lp-dia-redirect">
          <div className="lp-dia-browser">
            <div className="lp-dia-bar">
              <span className="lp-dia-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="lp-dia-url">
                <LockKeyhole size={10} aria-hidden="true" />
                pay.zapihq.com/pay_9f2c1a
              </span>
            </div>
            <div className="lp-dia-checkout">
              <div className="lp-dia-merchant">
                <ZapiLogo className="lp-dia-mark" />
                <div>
                  <strong>Addis Market</strong>
                  <span>Test mode</span>
                </div>
              </div>
              <div className="lp-dia-amount">
                <span>Everyday essentials</span>
                <strong>1,000 ETB</strong>
              </div>
              <div className="lp-dia-methods">{methodLogos}</div>
              <div className="lp-dia-pay">
                Pay 1,000 ETB
                <ArrowRight size={14} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      );
    case "popup":
      return (
        <div className="lp-dia lp-dia-popup">
          <div className="lp-dia-browser">
            <div className="lp-dia-bar">
              <span className="lp-dia-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="lp-dia-url">addismarket.et</span>
            </div>
            <div className="lp-dia-store" aria-hidden="true">
              <div className="lp-dia-store-row">
                <ZapiLogo className="lp-dia-mark" />
                <span className="lp-dia-line" />
                <span className="lp-dia-line is-short" />
              </div>
              <div className="lp-dia-store-grid">
                <div className="lp-dia-store-copy">
                  <span className="lp-dia-kicker">New season</span>
                  <strong>Goods for the week</strong>
                  <span className="lp-dia-line" />
                  <span className="lp-dia-line is-short" />
                </div>
                <div className="lp-dia-store-art" />
              </div>
            </div>
          </div>
          <div className="lp-dia-popup-card">
            <div className="lp-dia-popup-head">
              <span>
                <LockKeyhole size={10} aria-hidden="true" />
                Secure checkout
              </span>
              <span className="lp-dia-tag">Test mode</span>
            </div>
            <div className="lp-dia-popup-body">
              <div className="lp-dia-methods">{methodLogos}</div>
              <div className="lp-dia-pay">
                Pay 1,000 ETB
                <ArrowRight size={14} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      );
    case "inline":
      return (
        <div className="lp-dia lp-dia-inline">
          <div className="lp-dia-browser">
            <div className="lp-dia-bar">
              <span className="lp-dia-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="lp-dia-url">addismarket.et/checkout</span>
            </div>
            <div className="lp-dia-split">
              <div className="lp-dia-side">
                <span className="lp-dia-kicker">Order order_1042</span>
                <strong>Everyday essentials</strong>
                <span className="lp-dia-line" />
                <span className="lp-dia-line is-short" />
                <div className="lp-dia-total">
                  <span>Total</span>
                  <strong>1,000 ETB</strong>
                </div>
              </div>
              <div className="lp-dia-embed">
                <div className="lp-dia-embed-head">
                  <span>Checkout</span>
                  <span className="lp-dia-tag">Embedded</span>
                </div>
                <div className="lp-dia-methods">{methodLogos}</div>
                <div className="lp-dia-pay">
                  Pay 1,000 ETB
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    case "custom":
      return (
        <div className="lp-dia lp-dia-custom">
          <div className="lp-dia-browser">
            <div className="lp-dia-bar">
              <span className="lp-dia-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="lp-dia-url">bunahouse.et/checkout</span>
            </div>
            <div className="lp-dia-split">
              <div className="lp-dia-side">
                <span className="lp-dia-kicker">Coffee subscription</span>
                <strong>Buna House</strong>
                <span className="lp-dia-line" />
                <span className="lp-dia-line is-short" />
                <div className="lp-dia-total">
                  <span>Total</span>
                  <strong>1,000 ETB</strong>
                </div>
              </div>
              <div className="lp-dia-custom-card">
                <div className="lp-dia-embed-head">
                  <span>Express checkout</span>
                  <span className="lp-dia-tag">Custom UI</span>
                </div>
                <div className="lp-dia-field">
                  <span>Phone</span>
                  <i />
                </div>
                <div className="lp-dia-field">
                  <span>PIN</span>
                  <i />
                </div>
                <div className="lp-dia-pay">
                  Pay 1,000 ETB
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    case "mobile": {
      const mobilePlatform = integration.sdk === "ios" ? "ios" : "android";
      return (
        <div className={`lp-dia lp-dia-mobile lp-dia-phone-${mobilePlatform}`}>
          <div className="lp-dia-phone">
            <div className="lp-dia-phone-screen">
              <div className="lp-dia-phone-status">
                <span>9:41</span>
                <span className="lp-dia-phone-cam" aria-hidden="true" />
                <span className="lp-dia-phone-status-right" aria-hidden="true">
                  <i />
                  <i />
                </span>
              </div>
              <div className="lp-dia-phone-app" aria-hidden="true">
                <div className="lp-dia-phone-app-row">
                  <ZapiLogo className="lp-dia-phone-app-logo" />
                  <div>
                    <strong>Addis Market</strong>
                    <span>addismarket.et</span>
                  </div>
                </div>
                <div className="lp-dia-phone-bag">
                  <span>Your bag</span>
                  <strong>1,000 ETB</strong>
                </div>
              </div>
              <div className="lp-dia-phone-sheet">
                <span className="lp-dia-phone-handle" aria-hidden="true" />
                <div className="lp-dia-phone-sheet-head">
                  <span>Pay Addis Market</span>
                  <span className="lp-dia-tag">Test mode</span>
                </div>
                <div className="lp-dia-phone-total">
                  <span>Everyday essentials</span>
                  <strong>1,000 ETB</strong>
                </div>
                <div className="lp-dia-phone-rails">
                  {RAILS.slice(0, 3).map((entry) => (
                    <span
                      key={entry.id}
                      className={`lp-dia-phone-rail ${
                        entry.id === "telebirr" ? "is-active" : ""
                      }`}
                    >
                      <Image
                        unoptimized
                        loading="eager"
                        src={entry.logo}
                        alt=""
                        width={140}
                        height={56}
                        className="lp-dia-phone-rail-logo"
                        style={
                          {
                            "--rail-logo-scale": entry.logoScale ?? 1,
                          } as CSSProperties
                        }
                      />
                    </span>
                  ))}
                </div>
                <div className="lp-dia-pay">
                  Pay 1,000 ETB
                  <ArrowRight size={13} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
    case "api":
      return (
        <div className="lp-dia lp-dia-api">
          <div className="lp-dia-api-flow">
            <div className="lp-dia-api-row">
              <span className="lp-dia-verb">POST</span>
              <code>/v1/payments</code>
              <span className="lp-dia-api-code">200</span>
            </div>
            <span className="lp-dia-api-arrow" aria-hidden="true" />
            <div className="lp-dia-api-row">
              <span className="lp-dia-verb is-accent">POST</span>
              <code>/v1/payments/:id/confirm</code>
              <span className="lp-dia-api-code">200</span>
            </div>
            <span className="lp-dia-api-arrow" aria-hidden="true" />
            <div className="lp-dia-api-row">
              <span className="lp-dia-verb is-ok">EVENT</span>
              <code>payment.success</code>
              <span className="lp-dia-api-code">200</span>
            </div>
          </div>
          <div className="lp-dia-api-foot">
            <Webhook size={13} aria-hidden="true" />
            Server-to-server API
          </div>
        </div>
      );
  }
}

export function VariantB({ params }: { params: Record<string, string> }) {
  const [hoveredId, setHoveredId] = useState<IntegrationId>("web-redirect");
  const [selected, setSelected] = useState<IntegrationDef | null>(() =>
    isIntegrationId(params.integration)
      ? INTEGRATION_MAP[params.integration]
      : null
  );
  const [stepKey, setStepKey] = useState<StepKey>("setup");
  const [completion, setCompletion] = useState<CompletionMap>(() =>
    emptyCompletion()
  );
  const [testKey, setTestKey] = useState(TEST_KEY_DEFAULT);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [sdkOptionId, setSdkOptionId] = useState<string>(() =>
    selected?.sdk ? (SDK_CONFIGS[selected.sdk].options[0]?.id ?? "") : ""
  );

  const [railId, setRailId] = useState<RailId>(() =>
    isRailId(params.rail) ? params.rail : "telebirr"
  );
  const [amountInput, setAmountInput] = useState(() =>
    initialAmountInput(params)
  );
  const [reference, setReference] = useState(
    params.reference ?? DEFAULT_REFERENCE
  );
  const [description, setDescription] = useState(DEFAULT_DESCRIPTION);
  const [outcome, setOutcome] = useState<OutcomeId>(() =>
    isOutcomeId(params.outcome) ? params.outcome : "success"
  );
  const [activeLang, setActiveLang] = useState<SnippetLanguage>(
    SNIPPET_LANGUAGES[0]
  );
  const [created, setCreated] = useState<CreatedPayment | null>(null);
  const [createErrors, setCreateErrors] = useState<CreateErrors>({});

  const [launched, setLaunched] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState<CheckoutStatus>("idle");
  const [verified, setVerified] = useState(false);
  const [webhookReceived, setWebhookReceived] = useState(false);

  const [theme, setTheme] = useState<CheckoutTheme>(DEFAULT_CHECKOUT_THEME);
  const [mobilePresentation, setMobilePresentation] =
    useState<MobilePresentation>("bottom-sheet");
  const [duplicateWebhook, setDuplicateWebhook] = useState(false);
  const [dedupeById, setDedupeById] = useState(true);
  const [selectedDelivery, setSelectedDelivery] = useState(0);

  const [kitTab, setKitTab] = useState<KitTab>("checklist");
  const [studioDrafts, setStudioDrafts] = useState<Record<string, StudioDraft>>(
    {}
  );
  const stepsListRef = useRef<HTMLOListElement | null>(null);
  const promptTimerRef = useRef<number | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const amountSantim = parseAmountInput(amountInput) ?? 0;
  const selectedId = selected?.id ?? null;
  const activeHome = INTEGRATION_MAP[hoveredId];

  useEffect(() => {
    const url = new URL(window.location.href);
    const search = url.searchParams;
    search.delete("variant");
    if (selectedId) search.set("integration", selectedId);
    else search.delete("integration");
    search.set("rail", railId);
    search.set("outcome", outcome);
    if (amountSantim > 0) search.set("amount", String(amountSantim));
    else search.delete("amount");
    if (reference) search.set("reference", reference);
    else search.delete("reference");
    search.delete("step");
    search.delete("mode");
    window.history.replaceState(
      null,
      "",
      `${url.pathname}?${search.toString()}${url.hash}`
    );
  }, [selectedId, railId, outcome, amountSantim, reference]);

  useEffect(() => {
    return () => {
      if (promptTimerRef.current !== null) {
        window.clearTimeout(promptTimerRef.current);
        promptTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const list = stepsListRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>('[aria-current="step"]');
    if (!active) return;
    const listRect = list.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (
      activeRect.left >= listRect.left &&
      activeRect.right <= listRect.right
    ) {
      return;
    }
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const target =
      list.scrollLeft +
      (activeRect.left - listRect.left) -
      (listRect.width - activeRect.width) / 2;
    list.scrollTo({
      left: Math.max(0, target),
      behavior: reduce ? "auto" : "smooth",
    });
  }, [stepKey, selectedId]);

  function buildShareUrl(): string {
    const url = new URL(window.location.href);
    const search = url.searchParams;
    search.delete("variant");
    if (selectedId) search.set("integration", selectedId);
    else search.delete("integration");
    search.set("rail", railId);
    search.set("outcome", outcome);
    if (amountSantim > 0) search.set("amount", String(amountSantim));
    else search.delete("amount");
    if (reference) search.set("reference", reference);
    else search.delete("reference");
    search.delete("step");
    search.delete("mode");
    return `${url.origin}${url.pathname}?${search.toString()}`;
  }

  function resetAllRunState(): void {
    setCreated(null);
    setCreateErrors({});
    setLaunched(false);
    setCheckoutStatus("idle");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
  }

  function clearCompletionFrom(keys: StepKey[]): void {
    setCompletion((prev) => {
      const next = { ...prev };
      for (const key of keys) next[key] = false;
      return next;
    });
  }

  function chooseIntegration(def: IntegrationDef): void {
    setSelected(def);
    setStepKey("setup");
    setCompletion(emptyCompletion());
    resetAllRunState();
    setSetupError(null);
    setSdkOptionId(def.sdk ? (SDK_CONFIGS[def.sdk].options[0]?.id ?? "") : "");
    scrollTop();
  }

  function backToHome(): void {
    setSelected(null);
    setStepKey("setup");
    setCompletion(emptyCompletion());
    resetAllRunState();
    setSetupError(null);
    setSdkOptionId("");
    scrollTop();
  }

  function renderHeader() {
    return (
      <header className="lp-header">
        <Link
          className="ds-brand lp-brand"
          href="/prototype/dev-studio"
          aria-label="Zapi Dev Studio"
          onClick={(event) => {
            if (selected) {
              event.preventDefault();
              backToHome();
            }
          }}
        >
          <ZapiLogo className="ds-brand-logo" />
          <span className="ds-brand-name">Zapi</span>
          <span className="ds-brand-slash" aria-hidden="true" />
          <span className="ds-brand-sub">Dev Studio</span>
        </Link>
        <div className="lp-header-right">
          <StatusPill tone="ok" pulse>
            Test mode
          </StatusPill>
          <CopyButton
            value={buildShareUrl}
            iconOnly
            title="Copy session link"
            label="Copy session link"
          />
        </div>
      </header>
    );
  }

  if (!selected) {
    return (
      <div className="ds-app lp">
        {renderHeader()}
        <main className="lp-home">
          <section className="lp-home-intro" aria-labelledby="lp-home-title">
            <div>
              <span className="lp-home-kicker">Launchpad · test mode</span>
              <h1 id="lp-home-title">Dev Studio</h1>
            </div>
            <p>Choose how you want to accept payments.</p>
          </section>

          <div className="lp-home-workbench">
            <section className="lp-home-picker" aria-label="Integration types">
              {INTEGRATION_SECTIONS.map((section) => (
                <div className="lp-pick-section" key={section.id}>
                  <div className="lp-pick-section-head">{section.title}</div>
                  {section.groups.map((group) => (
                    <div
                      className={`lp-pick-group ${
                        group.label ? "" : "is-flat"
                      }`}
                      key={`${section.id}-${group.label ?? group.items[0]?.id}`}
                    >
                      {group.label ? (
                        <span className="lp-pick-group-label">
                          {group.label}
                        </span>
                      ) : null}
                      <div className="lp-pick-rows">
                        {group.items.map((entry) => {
                          const Icon = integrationIcon(entry.id);
                          const previewing = hoveredId === entry.id;
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              className={`lp-pick-row ${
                                previewing ? "is-previewing" : ""
                              }`}
                              onMouseEnter={() => setHoveredId(entry.id)}
                              onFocus={() => setHoveredId(entry.id)}
                              onClick={() => chooseIntegration(entry)}
                            >
                              <span className="lp-pick-icon" aria-hidden="true">
                                <Icon size={16} />
                              </span>
                              <span className="lp-pick-copy">
                                <span className="lp-pick-name">
                                  {entry.name}
                                </span>
                                <span className="lp-pick-note">
                                  {entry.cardNote}
                                </span>
                              </span>
                              <ArrowRight
                                size={15}
                                className="lp-pick-arrow"
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </section>

            <aside
              className="lp-home-preview"
              aria-label={`${activeHome.name} preview`}
            >
              <div className="lp-home-preview-head">
                <span className="lp-home-preview-label">
                  <span className="lp-preview-dot" aria-hidden="true" />
                  Live preview
                </span>
                <span className="lp-home-mode">
                  {homeModeLabel(activeHome)}
                </span>
              </div>
              <div
                className={`lp-home-stage ${
                  activeHome.previewMode === "mobile" ? "is-mobile" : ""
                }`}
                key={activeHome.id}
              >
                <HomeDiagram integration={activeHome} />
              </div>
              <div className="lp-home-summary">
                <div className="lp-home-summary-top">
                  <h2>{activeHome.name}</h2>
                  <span className="lp-home-tech">
                    {techLabelFor(activeHome)}
                  </span>
                </div>
                <div className="lp-home-flow-line">
                  {getIntegrationSteps(activeHome)
                    .map((step) => step.label)
                    .join(" → ")}
                </div>
                <button
                  type="button"
                  className="lp-primary-btn lp-home-open"
                  onClick={() => chooseIntegration(activeHome)}
                >
                  Open {activeHome.name} guide
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </aside>
          </div>
        </main>
      </div>
    );
  }

  const integration = selected;
  const isHosted = integration.kind === "hosted";
  const isPaymentLinks = integration.id === "payment-links";
  const steps = getIntegrationSteps(integration);
  const stepDef = steps.find((entry) => entry.key === stepKey) ?? steps[0];
  const stepIndex = Math.max(
    steps.findIndex((entry) => entry.key === stepKey),
    0
  );
  const completedCount = steps.filter((entry) => completion[entry.key]).length;
  const previousStep = previousStepDef(stepKey, steps);
  const rail = RAIL_MAP[railId];
  const finalStatus = statusForOutcome(outcome);
  const sdkConfig = integration.sdk ? SDK_CONFIGS[integration.sdk] : null;
  const sdkOption = sdkConfig
    ? (sdkConfig.options.find((option) => option.id === sdkOptionId) ??
      sdkConfig.options[0])
    : null;
  const checkoutUrl = created
    ? (created.snapshot.checkout_url ?? checkoutUrlFor(created.id))
    : "";
  const createStepNumber =
    steps.findIndex((entry) => entry.key === "create") + 1;

  const finalPayment: PaymentSnapshot | null = created
    ? buildPaymentSnapshot({
        id: created.id,
        railId,
        amountSantim: created.snapshot.amount,
        reference: created.snapshot.reference ?? undefined,
        description: created.snapshot.description ?? undefined,
        outcome,
        status: finalStatus,
      })
    : null;
  const paymentEvent =
    created && finalPayment
      ? buildEventEnvelope({
          type: eventTypeForOutcome(outcome),
          payment: finalPayment,
        })
      : null;
  const createRailId: RailId | null = isHosted ? null : railId;
  const snippetState = {
    railId: createRailId,
    amountSantim: amountSantim > 0 ? amountSantim : 100000,
    reference,
    description,
    testKey,
    idempotencyKey: DEFAULT_IDEMPOTENCY_KEY,
    confirm: integration.kind === "seamless" ? false : true,
    checkoutMode: snippetCheckoutModeFor(integration),
    paymentId: created?.id,
  };
  const rawServerSnippet = buildSnippet(activeLang, snippetState);
  const serverSnippet =
    integration.kind === "seamless" && activeLang !== "cURL"
      ? ensureSeamlessConfirm(activeLang, rawServerSnippet)
      : rawServerSnippet;
  const verifyRequest = created ? buildVerifyRequest(created.id, testKey) : "";
  const payConfirmRequest = created
    ? buildPayConfirmRequest(created.id, testKey, rail)
    : "";

  const previewMode = previewModeFor(integration);
  const studioCheckout = previewMode === "inline" || previewMode === "custom";
  const themeJson = JSON.stringify(
    {
      appearance: {
        accent: theme.accent,
        mode: "light",
        corner_radius: 12,
        merchant_name: theme.merchantName,
        merchant_url: theme.merchantUrl,
        merchant_logo: theme.merchantLogo ? "uploaded" : null,
      },
      ...(previewMode === "mobile"
        ? { mobile_presentation: mobilePresentation }
        : {}),
    },
    null,
    2
  );

  const deliveries = duplicateWebhook ? [200, 200] : [200];
  const safeDelivery = Math.min(selectedDelivery, deliveries.length - 1);
  const dedupeWarn = duplicateWebhook && !dedupeById;
  const dedupeNote = duplicateWebhook
    ? dedupeById
      ? `Duplicate ignored by event id — delivery 2 of ${
          paymentEvent?.id ?? "this event"
        } returns 200 without updating the Payment again.`
      : "Would process twice — guard with event.id; without dedupe both deliveries update the Payment."
    : dedupeById
      ? "Dedupe on evt id is armed. Turn on Deliver duplicate to replay this event."
      : "Dedupe is off. Turn on Deliver duplicate to see why event.id matters.";

  function resetFromCheckout(): void {
    clearPromptTimer();
    setLaunched(false);
    setCheckoutStatus("idle");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    clearCompletionFrom(CHECKOUT_ONWARD);
  }

  function invalidatePayment(): void {
    clearPromptTimer();
    setCreated(null);
    setCreateErrors({});
    setLaunched(false);
    setCheckoutStatus("idle");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    clearCompletionFrom(CREATE_ONWARD);
  }

  function changeTestKey(value: string): void {
    setTestKey(value);
    setSetupError(null);
    setCompletion(emptyCompletion());
    resetAllRunState();
  }

  function generateTestKey(): void {
    setTestKey(`sk_test_${randomHex(12)}`);
    setSetupError(null);
    setCompletion(emptyCompletion());
    resetAllRunState();
  }

  function changeRail(id: RailId): void {
    if (id === railId) return;
    setRailId(id);
    invalidatePayment();
  }

  function changeAmount(value: string): void {
    setAmountInput(value);
    invalidatePayment();
  }

  function changeReference(value: string): void {
    setReference(value);
    invalidatePayment();
  }

  function changeDescription(value: string): void {
    setDescription(value);
    invalidatePayment();
  }

  function handleCreatePayment(): void {
    clearPromptTimer();
    const nextErrors: CreateErrors = {};
    if (!amountSantim) {
      nextErrors.amount = "Enter an amount like 1000 or 1250.50.";
    }
    if (!reference.trim()) {
      nextErrors.reference = "Add an order reference.";
    }
    setCreateErrors(nextErrors);
    if (nextErrors.amount || nextErrors.reference) return;

    const id = `pay_${randomHex(6)}`;
    const snapshot = buildPaymentSnapshot({
      id,
      railId: isHosted ? null : railId,
      amountSantim,
      reference: reference.trim(),
      description: description.trim() || undefined,
      status:
        integration.kind === "seamless"
          ? "requires_confirmation"
          : "processing",
    });
    setCreated({ id, snapshot });
    setCreateErrors({});
    setLaunched(false);
    setCheckoutStatus("idle");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    setCompletion((prev) => ({
      ...prev,
      create: true,
      checkout: false,
      pay: false,
      confirm: false,
      webhooks: false,
    }));
  }

  function launchCheckout(): void {
    if (!created) return;
    resetFromCheckout();
    setLaunched(true);
  }

  function clearPromptTimer(): void {
    if (promptTimerRef.current !== null) {
      window.clearTimeout(promptTimerRef.current);
      promptTimerRef.current = null;
    }
  }

  function sendPrompt(): void {
    if (checkoutStatus !== "idle") return;
    if (!launched) setLaunched(true);
    clearPromptTimer();
    setCheckoutStatus("processing");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    setCompletion((prev) => ({
      ...prev,
      checkout: false,
      confirm: false,
      webhooks: false,
    }));
    promptTimerRef.current = window.setTimeout(() => {
      promptTimerRef.current = null;
      setCheckoutStatus(checkoutStatusForOutcome(outcome));
      setCompletion((prev) => ({
        ...prev,
        checkout: true,
        confirm: false,
        webhooks: false,
      }));
    }, 1200);
  }

  function handleSelectPayerRail(id: RailId): void {
    clearPromptTimer();
    setRailId(id);
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    clearCompletionFrom(["confirm", "webhooks"]);
  }

  function runAnotherTest(): void {
    clearPromptTimer();
    setCheckoutStatus("idle");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    clearCompletionFrom(CHECKOUT_ONWARD);
  }

  function handlePayViaApi(): void {
    if (!created) return;
    clearPromptTimer();
    setLaunched(true);
    setCheckoutStatus(checkoutStatusForOutcome(outcome));
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    setCompletion((prev) => ({
      ...prev,
      pay: true,
      confirm: false,
      webhooks: false,
    }));
  }

  function runAnotherTestPay(): void {
    clearPromptTimer();
    setLaunched(false);
    setCheckoutStatus("idle");
    setVerified(false);
    setWebhookReceived(false);
    setDuplicateWebhook(false);
    setDedupeById(true);
    setSelectedDelivery(0);
    clearCompletionFrom(PAY_ONWARD);
  }

  function selectOutcome(id: OutcomeId): void {
    if (checkoutStatus === "processing") return;
    if (stepKey === "pay" && (launched || checkoutStatus !== "idle")) {
      runAnotherTestPay();
      setOutcome(id);
      return;
    }
    if (checkoutStatus !== "idle") runAnotherTest();
    setOutcome(id);
  }

  function updateTheme(patch: Partial<CheckoutTheme>): void {
    setTheme((prev) => ({ ...prev, ...patch }));
    resetFromCheckout();
  }

  function handleMerchantLogo(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateTheme({ merchantLogo: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  function handleRunAnotherPayment(): void {
    resetAllRunState();
    setCompletion((prev) => {
      const next = emptyCompletion();
      next.setup = prev.setup;
      next.sdk = prev.sdk;
      return next;
    });
    setStepKey("create");
    scrollTop();
  }

  function resetFromStep(key: StepKey): void {
    const targetIndex = steps.findIndex((step) => step.key === key);
    if (targetIndex < 0) return;
    clearCompletionFrom(steps.slice(targetIndex).map((step) => step.key));
    if (key === "setup" || key === "sdk") {
      clearPromptTimer();
      setCreated(null);
      setCreateErrors({});
      setLaunched(false);
      setCheckoutStatus("idle");
      setVerified(false);
      setWebhookReceived(false);
      setDuplicateWebhook(false);
      setDedupeById(true);
      setSelectedDelivery(0);
      if (key === "setup") setSetupError(null);
      return;
    }
    if (key === "create") {
      invalidatePayment();
      return;
    }
    if (key === "checkout" || key === "pay") {
      resetFromCheckout();
      return;
    }
    if (key === "confirm") {
      setVerified(false);
      setWebhookReceived(false);
      setDuplicateWebhook(false);
      setDedupeById(true);
      setSelectedDelivery(0);
      return;
    }
    if (key === "webhooks") {
      setWebhookReceived(false);
      setDuplicateWebhook(false);
      setDedupeById(true);
      setSelectedDelivery(0);
    }
  }

  function goToStep(key: StepKey): void {
    const targetIndex = steps.findIndex((step) => step.key === key);
    if (targetIndex < 0) return;
    if (targetIndex > 0 && !isStepReachable(key, steps, completion)) return;
    const currentIndex = steps.findIndex((step) => step.key === stepKey);
    if (targetIndex < currentIndex) resetFromStep(key);
    setStepKey(key);
    scrollTop();
  }

  function handleBack(): void {
    if (!previousStep) return;
    resetFromStep(previousStep.key);
    setStepKey(previousStep.key);
    scrollTop();
  }

  function handlePrimary(): void {
    switch (stepKey) {
      case "setup": {
        const trimmed = testKey.trim();
        if (!trimmed) {
          setSetupError("Enter a test key to continue.");
          return;
        }
        if (!trimmed.startsWith("sk_test_")) {
          setSetupError("Use a test key that starts with sk_test_.");
          return;
        }
        setSetupError(null);
        setCompletion((prev) => ({ ...prev, setup: true }));
        const next = steps[1];
        if (next) {
          setStepKey(next.key);
          scrollTop();
        }
        return;
      }
      case "sdk": {
        setCompletion((prev) => ({ ...prev, sdk: true }));
        setStepKey("create");
        scrollTop();
        return;
      }
      case "create": {
        if (!created) {
          handleCreatePayment();
          return;
        }
        const next = nextStepDef("create", steps);
        if (next) {
          setStepKey(next.key);
          scrollTop();
        }
        return;
      }
      case "checkout": {
        if (!created) return;
        if (studioCheckout) {
          if (completion.checkout) {
            setStepKey("confirm");
            scrollTop();
          }
          return;
        }
        if (!launched) {
          launchCheckout();
          return;
        }
        if (completion.checkout) {
          setStepKey("confirm");
          scrollTop();
        }
        return;
      }
      case "pay": {
        if (!created) return;
        if (!launched) {
          handlePayViaApi();
          return;
        }
        if (completion.pay) {
          setStepKey("confirm");
          scrollTop();
        }
        return;
      }
      case "confirm": {
        if (!created) return;
        if (!verified) {
          setVerified(true);
          setCompletion((prev) => ({ ...prev, confirm: true }));
          return;
        }
        setStepKey("webhooks");
        scrollTop();
        return;
      }
      case "webhooks": {
        if (!created) return;
        if (!webhookReceived) {
          setDuplicateWebhook(false);
          setDedupeById(true);
          setSelectedDelivery(0);
          setWebhookReceived(true);
          setCompletion((prev) => ({ ...prev, webhooks: true }));
          return;
        }
        handleRunAnotherPayment();
        return;
      }
      default:
        return;
    }
  }

  function primaryLabel(): string {
    switch (stepKey) {
      case "setup": {
        const next = steps[1];
        return `Next: ${next?.label ?? stepDef.nextLabel}`;
      }
      case "sdk":
        return `Continue: ${stepDef.nextLabel}`;
      case "create":
        return created
          ? `Continue: ${stepDef.nextLabel}`
          : isPaymentLinks
            ? "Create payment link"
            : "Create payment";
      case "checkout":
        if (studioCheckout) {
          if (completion.checkout) return `Continue: ${stepDef.nextLabel}`;
          return checkoutStatus === "processing"
            ? "Waiting for Payer…"
            : "Pay in checkout to continue";
        }
        if (!launched) return "Proceed to Pay";
        return completion.checkout
          ? `Continue: ${stepDef.nextLabel}`
          : "Complete the payment in checkout";
      case "pay":
        if (!launched) return "Pay via API";
        return completion.pay
          ? `Continue: ${stepDef.nextLabel}`
          : "Complete the payment to continue";
      case "confirm":
        return verified ? `Continue: ${stepDef.nextLabel}` : "Verify payment";
      case "webhooks":
        if (!webhookReceived) return "Try Now: Receive webhook";
        return "Run another payment";
      default:
        return stepDef.nextLabel;
    }
  }

  function primaryDisabled(): boolean {
    switch (stepKey) {
      case "checkout":
        if (!created) return true;
        if (studioCheckout) return !completion.checkout;
        return launched && !completion.checkout;
      case "pay":
        if (!created) return true;
        return launched && !completion.pay;
      case "confirm":
      case "webhooks":
        return !created;
      default:
        return false;
    }
  }

  function footerHint(): string | null {
    switch (stepKey) {
      case "create":
        return created
          ? isPaymentLinks
            ? "Payment link created."
            : "Payment created."
          : null;
      case "checkout":
        if (studioCheckout) {
          if (completion.checkout) return null;
          return checkoutStatus === "processing"
            ? "Waiting for the Payer response…"
            : "Press Pay in the preview to continue.";
        }
        return launched && !completion.checkout
          ? "Press Pay in checkout to apply this Payer action."
          : null;
      case "pay":
        return launched && !completion.pay
          ? "Complete the Payer action."
          : null;
      default:
        return null;
    }
  }

  function renderMissingPayment() {
    return (
      <section className="lp-panel lp-empty-panel">
        <p className="lp-empty">
          {isPaymentLinks
            ? "No Payment link yet. Create one in the Create link step first."
            : "No Payment yet. Create one in the Create payment step first."}
        </p>
        <button
          type="button"
          className="lp-secondary-btn"
          onClick={() => goToStep("create")}
        >
          {isPaymentLinks ? "Go to Create link" : "Go to Create payment"}
        </button>
      </section>
    );
  }

  function renderSetup() {
    return (
      <div className="lp-setup-layout">
        <section className="lp-panel lp-key-panel" aria-label="Test key">
          <div className="lp-panel-head">
            <div>
              <span className="lp-micro-label">Environment</span>
              <h2 className="lp-panel-title">Test mode credentials</h2>
            </div>
            <StatusPill tone="ok">livemode: false</StatusPill>
          </div>

          <div className="lp-field-block">
            <label className="lp-field-label" htmlFor="lp-env">
              Environment
            </label>
            <input
              id="lp-env"
              className="lp-input lp-input-readonly"
              readOnly
              value="Test mode"
            />
          </div>

          <div className="lp-field-block">
            <div className="lp-field-label-row">
              <label className="lp-field-label" htmlFor="lp-test-key">
                Test key
              </label>
              <div className="lp-key-tools">
                <button
                  type="button"
                  className="lp-text-btn"
                  onClick={generateTestKey}
                  title="Generate a new test key"
                >
                  <RefreshCw size={12} aria-hidden="true" />
                  Generate key
                </button>
              </div>
            </div>
            <div className="lp-key-input-wrap">
              <KeyRound size={15} aria-hidden="true" />
              <input
                id="lp-test-key"
                className="lp-input lp-input-mono"
                value={testKey}
                onChange={(event) => changeTestKey(event.target.value)}
                placeholder="sk_test_..."
                spellCheck={false}
                autoComplete="off"
                aria-invalid={Boolean(setupError)}
                aria-describedby={
                  setupError ? "lp-setup-error" : "lp-setup-hint"
                }
              />
            </div>
            {setupError ? (
              <p id="lp-setup-error" className="lp-form-error" role="alert">
                {setupError}
              </p>
            ) : (
              <p id="lp-setup-hint" className="lp-field-hint">
                Starts with <code>sk_test_</code>. Editing resets the guide.
              </p>
            )}
          </div>
        </section>

        <section className="lp-panel" aria-label="Connection details">
          <div className="lp-panel-head">
            <div>
              <span className="lp-micro-label">Connection</span>
              <h2 className="lp-panel-title">API &amp; webhook</h2>
            </div>
          </div>

          <div className="lp-field-block">
            <span className="lp-field-label">API URL</span>
            <div className="lp-endpoint-row">
              <code>{API_BASE}</code>
              <CopyButton value={API_BASE} iconOnly title="Copy API URL" />
            </div>
          </div>

          <div className="lp-field-block">
            <label className="lp-field-label" htmlFor="lp-api-version">
              API version
            </label>
            <input
              id="lp-api-version"
              className="lp-input lp-input-readonly"
              readOnly
              value="2026-12-15 (Latest)"
            />
          </div>

          <div className="lp-field-block">
            <span className="lp-field-label">Webhook endpoint</span>
            <div className="lp-endpoint-row">
              <code>{WEBHOOK_ENDPOINT}</code>
              <CopyButton
                value={WEBHOOK_ENDPOINT}
                iconOnly
                title="Copy webhook endpoint"
              />
            </div>
          </div>
        </section>
      </div>
    );
  }

  function renderSdk() {
    if (!sdkConfig || !sdkOption) {
      return (
        <section className="lp-panel">
          <p className="lp-empty">No SDK needed. Continue to Create payment.</p>
        </section>
      );
    }
    return (
      <div className="lp-sdk-layout">
        <section className="lp-panel" aria-label="SDK package source">
          <div className="lp-panel-head">
            <div>
              <span className="lp-micro-label">Client side</span>
              <h2 className="lp-panel-title">{sdkConfig.heading}</h2>
              <p className="lp-panel-sub">{sdkConfig.note}</p>
            </div>
          </div>

          <div className="lp-field-block">
            <span className="lp-field-label">Package</span>
            <div
              className="lp-segment"
              role="tablist"
              aria-label="SDK package option"
            >
              {sdkConfig.options.map((option) => {
                const active = option.id === sdkOption.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`lp-segment-btn ${active ? "is-active" : ""}`}
                    onClick={() => setSdkOptionId(option.id)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lp-field-block">
            <span className="lp-field-label">{sdkOption.sourceLabel}</span>
            <div className="lp-endpoint-row">
              <code>{sdkOption.source}</code>
              <CopyButton
                value={sdkOption.source}
                iconOnly
                title="Copy package source"
                label="Copy package source"
              />
            </div>
          </div>

          <div className="lp-field-block">
            <label className="lp-field-label" htmlFor="lp-sdk-env">
              Environment
            </label>
            <input
              id="lp-sdk-env"
              className="lp-input lp-input-readonly"
              readOnly
              value="Test mode"
            />
          </div>
        </section>

        <section
          className="lp-panel lp-code-panel"
          aria-label="SDK initialization code"
        >
          <div className="lp-code-head">
            <div>
              <span className="lp-micro-label">Initialize</span>
              <h2 className="lp-panel-title">{sdkOption.label}</h2>
            </div>
            <CopyButton
              value={sdkOption.code}
              iconOnly
              title="Copy code"
              label="Copy code"
            />
          </div>
          <CodeBlock code={sdkOption.code} language="code" maxHeight={330} />
          <p className="lp-code-foot">
            Fixture contract · method names illustrative.
          </p>
        </section>
      </div>
    );
  }

  function renderCreate() {
    return (
      <div className="lp-stack">
        <section className="lp-panel" aria-label="Payment request fields">
          <div className="lp-panel-head">
            <div>
              <span className="lp-micro-label">
                {isPaymentLinks
                  ? "Server side · Payment link"
                  : "Server side · POST /v1/payments"}
              </span>
              <h2 className="lp-panel-title">
                {isPaymentLinks
                  ? "Build the payment link"
                  : "Build the Payment"}
              </h2>
            </div>
            <span className="lp-estimate">
              <strong>{amountSantim ? formatAmount(amountSantim) : "—"}</strong>
              <span>{isHosted ? "Rail chosen on checkout" : rail.name}</span>
            </span>
          </div>

          {!isHosted && (
            <div className="lp-field-block">
              <span className="lp-field-label" id="lp-rail-label">
                Payment method
              </span>
              <div
                className="lp-rail-groups"
                role="group"
                aria-labelledby="lp-rail-label"
              >
                {RAIL_GROUPS.map((group) => (
                  <div className="lp-rail-group" key={group}>
                    <div className="lp-rail-group-head">
                      <span className="lp-rail-group-label">{group}</span>
                      <span className="lp-rail-group-count">
                        {RAILS.filter((entry) => entry.group === group).length}
                      </span>
                    </div>
                    <div className="lp-rail-grid">
                      {RAILS.filter((entry) => entry.group === group).map(
                        (entry) => {
                          const active = entry.id === railId;
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              className={`lp-rail-btn ${active ? "is-active" : ""}`}
                              aria-label={entry.name}
                              title={entry.name}
                              aria-pressed={active}
                              onClick={() => changeRail(entry.id)}
                            >
                              <Image
                                unoptimized
                                loading="eager"
                                src={entry.logo}
                                alt=""
                                width={160}
                                height={64}
                                className="lp-rail-logo"
                                style={
                                  {
                                    "--rail-logo-scale": entry.logoScale ?? 1,
                                  } as CSSProperties
                                }
                              />
                              {active && (
                                <span
                                  className="lp-rail-check"
                                  aria-hidden="true"
                                >
                                  <Check size={9} strokeWidth={3.2} />
                                </span>
                              )}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="lp-form-grid">
            <div className="lp-field-block">
              <label className="lp-field-label" htmlFor="lp-amount">
                Amount
              </label>
              <div className="lp-amount-input">
                <input
                  id="lp-amount"
                  value={amountInput}
                  onChange={(event) => changeAmount(event.target.value)}
                  inputMode="decimal"
                  aria-invalid={Boolean(createErrors.amount)}
                />
                <span>ETB</span>
              </div>
              <div className="lp-field-hint">
                {createErrors.amount ? (
                  <span className="lp-error">{createErrors.amount}</span>
                ) : amountSantim ? (
                  <>
                    Sends <code>amount: {formatSantim(amountSantim)}</code>{" "}
                    santim · {formatAmount(amountSantim)}
                  </>
                ) : (
                  "Enter an amount like 1000 or 1250.50."
                )}
              </div>
            </div>

            <div className="lp-field-block">
              <label className="lp-field-label" htmlFor="lp-reference">
                Reference
              </label>
              <input
                id="lp-reference"
                className="lp-input"
                value={reference}
                onChange={(event) => changeReference(event.target.value)}
                placeholder="order_1042"
                aria-invalid={Boolean(createErrors.reference)}
              />
              {createErrors.reference && (
                <div className="lp-field-hint">
                  <span className="lp-error">{createErrors.reference}</span>
                </div>
              )}
            </div>

            <div className="lp-field-block">
              <label className="lp-field-label" htmlFor="lp-description">
                Description
              </label>
              <input
                id="lp-description"
                className="lp-input"
                value={description}
                onChange={(event) => changeDescription(event.target.value)}
                placeholder="Everyday essentials"
              />
            </div>
          </div>
        </section>

        <div className="lp-create-grid">
          <section
            className="lp-panel lp-code-panel"
            aria-label="Server request code"
          >
            <div className="lp-code-head">
              <div
                className="lp-code-tabs"
                role="tablist"
                aria-label="Server request language"
              >
                {SNIPPET_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={activeLang === lang}
                    className={`lp-code-tab ${activeLang === lang ? "is-active" : ""}`}
                    onClick={() => setActiveLang(lang)}
                  >
                    <SdkLogo name={lang} className="lp-code-tab-logo" />
                    <span>{lang === "Node" ? "Node.js" : lang}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="lp-code-block">
              <CodeBlock code={serverSnippet} language="code" maxHeight={320} />
              <CopyButton
                value={serverSnippet}
                iconOnly
                title="Copy code"
                label="Copy code"
                className="lp-code-copy-float"
              />
            </div>
            <p className="lp-code-foot">
              Fixture contract · method names illustrative.{" "}
              {integration.kind === "seamless"
                ? "confirm: false holds the Payment in requires_confirmation."
                : null}
            </p>
          </section>

          <section
            className="lp-panel lp-response-panel"
            aria-label={
              isPaymentLinks
                ? "Create payment link response"
                : "Create payment response"
            }
          >
            <div className="lp-panel-head">
              <div>
                <span className="lp-micro-label">Response</span>
                <h2 className="lp-panel-title">
                  {isPaymentLinks ? "Payment link created" : "Payment created"}
                </h2>
              </div>
              {created ? (
                <StatusPill tone="ok">200 OK</StatusPill>
              ) : (
                <StatusPill tone="neutral">Not sent yet</StatusPill>
              )}
            </div>
            {created ? (
              <>
                <div className="lp-response-meta">
                  <span className="lp-status-code">200</span>
                  <span>OK</span>
                  <span>POST /v1/payments</span>
                  <StatusPill
                    tone={
                      created.snapshot.status === "requires_confirmation"
                        ? "warn"
                        : "info"
                    }
                  >
                    {created.snapshot.status}
                  </StatusPill>
                </div>
                <div className="lp-created-strip">
                  <div className="lp-created-field lp-created-url">
                    <span className="lp-micro-label">checkout_url</span>
                    <div className="lp-url-row">
                      <code title={checkoutUrl}>{checkoutUrl}</code>
                      <CopyButton
                        value={checkoutUrl}
                        iconOnly
                        title="Copy checkout_url"
                        label="Copy checkout URL"
                      />
                    </div>
                  </div>
                </div>
                <JsonBlock value={created.snapshot} maxHeight={260} />
              </>
            ) : (
              <div className="lp-empty">
                Press{" "}
                <strong>
                  {isPaymentLinks ? "Create payment link" : "Create payment"}
                </strong>{" "}
                to see the <code>200 OK</code> response and{" "}
                <code>checkout_url</code>.
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  function renderCheckoutPreLaunch() {
    if (!created) return renderMissingPayment();
    const clientSnippet = buildOpenCheckoutSnippet(integration, {
      checkoutUrl,
      mobilePresentation,
    });
    const activePresentation =
      MOBILE_PRESENTATIONS.find((item) => item.id === mobilePresentation) ??
      MOBILE_PRESENTATIONS[0];
    return (
      <div className="lp-stack">
        <section
          className="lp-panel lp-created-card"
          aria-label="Payment summary"
        >
          <div className="lp-created-fields">
            <div className="lp-created-field lp-created-url">
              <span className="lp-micro-label">checkout_url</span>
              <div className="lp-url-row">
                <code title={checkoutUrl}>{checkoutUrl}</code>
                <CopyButton
                  value={checkoutUrl}
                  iconOnly
                  title="Copy checkout_url"
                  label="Copy checkout URL"
                />
              </div>
            </div>
          </div>
          <StatusPill
            tone={
              created.snapshot.status === "requires_confirmation"
                ? "warn"
                : "info"
            }
          >
            {created.snapshot.status}
          </StatusPill>
        </section>

        <div className="lp-checkout-setup-grid">
          <div className="lp-col">
            <section
              className="lp-panel lp-theme-panel"
              aria-label="Checkout theme"
            >
              <div className="lp-panel-head">
                <div>
                  <span className="lp-micro-label">Appearance</span>
                  <h2 className="lp-panel-title">Checkout theme</h2>
                </div>
                <CopyButton
                  value={themeJson}
                  iconOnly
                  title="Copy theme JSON"
                />
              </div>
              <div className="lp-theme-grid">
                <div className="lp-field-block">
                  <span className="lp-field-label">Accent</span>
                  <SwatchPicker
                    value={theme.accent}
                    onChange={(accent) => updateTheme({ accent })}
                  />
                </div>
                <div className="lp-field-block lp-theme-wide">
                  <label className="lp-field-label" htmlFor="lp-merchant-name">
                    Merchant name
                  </label>
                  <input
                    id="lp-merchant-name"
                    className="lp-input"
                    value={theme.merchantName}
                    onChange={(event) =>
                      updateTheme({ merchantName: event.target.value })
                    }
                    placeholder="Addis Market"
                  />
                </div>
                <div className="lp-field-block lp-theme-wide">
                  <label className="lp-field-label" htmlFor="lp-merchant-url">
                    Website
                  </label>
                  <input
                    id="lp-merchant-url"
                    className="lp-input"
                    value={theme.merchantUrl}
                    onChange={(event) =>
                      updateTheme({ merchantUrl: event.target.value })
                    }
                    placeholder="addismarket.et"
                  />
                </div>
                <div className="lp-field-block lp-theme-wide">
                  <span className="lp-field-label">Merchant logo</span>
                  <div className="lp-logo-field">
                    <span
                      className={`lp-logo-preview ${
                        theme.merchantLogo ? "has-logo" : ""
                      }`}
                      aria-hidden="true"
                    >
                      {theme.merchantLogo ? (
                        <Image
                          unoptimized
                          src={theme.merchantLogo}
                          alt=""
                          width={36}
                          height={36}
                        />
                      ) : (
                        <ZapiLogo />
                      )}
                    </span>
                    <label className="lp-logo-upload">
                      <Upload size={13} aria-hidden="true" />
                      {theme.merchantLogo ? "Change logo" : "Upload logo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleMerchantLogo}
                      />
                    </label>
                    {theme.merchantLogo && (
                      <button
                        type="button"
                        className="lp-logo-remove"
                        onClick={() => updateTheme({ merchantLogo: null })}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="lp-field-hint">
                    PNG, JPG, WebP or SVG. Zapi logo is shown without one.
                  </div>
                </div>
                {previewMode === "mobile" && (
                  <div className="lp-field-block lp-theme-wide">
                    <span className="lp-field-label">Mobile presentation</span>
                    <div
                      className="lp-segment"
                      role="tablist"
                      aria-label="Mobile checkout presentation"
                    >
                      {MOBILE_PRESENTATIONS.map((option) => {
                        const active = option.id === mobilePresentation;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            className={`lp-segment-btn ${
                              active ? "is-active" : ""
                            }`}
                            onClick={() => setMobilePresentation(option.id)}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="lp-field-hint">
                      {activePresentation?.note}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="lp-col">
            <section
              className="lp-panel lp-code-panel"
              aria-label="Client snippet"
            >
              <div className="lp-code-head">
                <div>
                  <span className="lp-micro-label">
                    {isPaymentLinks ? "Shared link" : "Client side"}
                  </span>
                  <h2 className="lp-panel-title">
                    {isPaymentLinks ? "Share link" : "Open checkout"}
                  </h2>
                </div>
                <CopyButton
                  value={clientSnippet}
                  iconOnly
                  title="Copy code"
                  label="Copy code"
                />
              </div>
              <CodeBlock code={clientSnippet} language="code" maxHeight={290} />
              <p className="lp-code-foot">
                {isPaymentLinks ? "Shareable checkout link" : "From"}{" "}
                {!isPaymentLinks && <code>checkout_url</code>}
                {!isPaymentLinks && " · "}
                {created.id} · {formatAmount(created.snapshot.amount)}
                {isHosted ? "" : ` · ${rail.name}`}
              </p>
            </section>

            <section className="lp-panel" aria-label="Checkout steps">
              <div className="lp-panel-head">
                <div>
                  <span className="lp-micro-label">Steps</span>
                  <h2 className="lp-panel-title">Checkout flow</h2>
                </div>
              </div>
              <ol className="lp-flow-steps">
                {getOpenCheckoutSteps(integration, mobilePresentation).map(
                  (text, index) => (
                    <li key={`${index}-${text}`}>
                      <span className="lp-flow-step-num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span>{text}</span>
                    </li>
                  )
                )}
              </ol>
            </section>
          </div>
        </div>
      </div>
    );
  }

  function renderPayerControls(wide: boolean) {
    return (
      <aside
        className={`lp-panel lp-payer-controls ${
          wide ? "lp-payer-controls-wide" : ""
        }`}
        aria-label="Payer action"
      >
        <div className="lp-payer-head">
          <span className="lp-micro-label">Payer action</span>
          <StatusPill
            tone={checkoutStatusTone(checkoutStatus)}
            pulse={checkoutStatus === "processing"}
          >
            {checkoutStatusLabel(checkoutStatus)}
          </StatusPill>
        </div>
        <p className="lp-payer-hint">
          {!launched ? (
            studioCheckout ? (
              <>
                <strong>1.</strong> Pick an outcome. <strong>2.</strong> Press
                Pay in the preview.
              </>
            ) : (
              <>
                <strong>1.</strong> Pick an outcome. <strong>2.</strong> Press
                Proceed to Pay, then press Pay in checkout.
              </>
            )
          ) : checkoutStatus === "idle" ? (
            <>
              Pick an outcome, then press Pay in checkout. The pre-filled phone,
              card or email approves automatically.
            </>
          ) : checkoutStatus === "processing" ? (
            "Completing with the test Payer…"
          ) : (
            "Outcome applied. Continue to confirm, or pick another Payer action to try again."
          )}
        </p>
        <div
          className="lp-outcome-list"
          role="group"
          aria-label="Payer outcome"
        >
          {OUTCOMES.map((item) => {
            const active = item.id === outcome;
            return (
              <button
                key={item.id}
                type="button"
                className={`lp-outcome ${active ? "is-active" : ""}`}
                aria-pressed={active}
                disabled={checkoutStatus === "processing"}
                onClick={() => selectOutcome(item.id)}
              >
                <span
                  className={`lp-outcome-dot lp-outcome-${outcomeSeverityForPayment(
                    item.id
                  )}`}
                  aria-hidden="true"
                />
                <span className="lp-outcome-label">
                  {outcomeLabelForRail(item.id, rail)}
                </span>
              </button>
            );
          })}
        </div>
        <p className="lp-outcome-desc">
          {outcomeDescriptionForRail(outcome, rail)}
        </p>
        {completion.checkout && (
          <p className="lp-settled-note" role="status">
            Settled as {checkoutStatusLabel(checkoutStatus)}. Continue to
            confirm.
          </p>
        )}
      </aside>
    );
  }

  function renderStudioCheckout(kind: "inline" | "custom") {
    if (!created) return renderMissingPayment();
    const summaryTone: Tone = launched
      ? checkoutStatusTone(checkoutStatus)
      : created.snapshot.status === "requires_confirmation"
        ? "warn"
        : "info";
    const summaryStatus = launched
      ? checkoutStatusLabel(checkoutStatus)
      : created.snapshot.status;
    const draftKey = `${integration.id}:${created.id}`;
    return (
      <div className="lp-studio-layout">
        <section
          className="lp-panel lp-created-card lp-studio-summary"
          aria-label="Payment summary"
        >
          <div className="lp-created-fields">
            <div className="lp-created-field lp-created-url">
              <span className="lp-micro-label">checkout_url</span>
              <div className="lp-url-row">
                <code title={checkoutUrl}>{checkoutUrl}</code>
                <CopyButton
                  value={checkoutUrl}
                  iconOnly
                  title="Copy checkout_url"
                  label="Copy checkout URL"
                />
              </div>
            </div>
          </div>
          <StatusPill tone={summaryTone}>{summaryStatus}</StatusPill>
        </section>
        <div className="lp-studio-wrap">
          <CheckoutCodeStudio
            kind={kind}
            checkoutUrl={checkoutUrl}
            amountSantim={created.snapshot.amount}
            description={created.snapshot.description ?? ""}
            reference={created.snapshot.reference ?? reference}
            merchantName={theme.merchantName}
            railId={railId}
            launched={launched}
            status={checkoutStatus}
            outcome={outcome}
            onPrompt={sendPrompt}
            onSelectRail={handleSelectPayerRail}
            draft={studioDrafts[draftKey]}
            onDraftChange={(draft) =>
              setStudioDrafts((prev) => ({ ...prev, [draftKey]: draft }))
            }
          />
        </div>
        {renderPayerControls(true)}
      </div>
    );
  }

  function renderCheckoutLive() {
    if (!created) return renderMissingPayment();
    return (
      <div className="lp-pay-layout">
        <div className="lp-preview-col">
          <div className="lp-preview-caption">
            <span className="lp-micro-label">
              {integration.name} · live preview
            </span>
            <span>
              {formatAmount(created.snapshot.amount)} · {rail.name}
            </span>
          </div>
          <CheckoutPreview
            mode={previewMode}
            railId={railId}
            amountSantim={created.snapshot.amount}
            description={created.snapshot.description ?? DEFAULT_DESCRIPTION}
            reference={created.snapshot.reference ?? reference}
            theme={theme}
            status={checkoutStatus}
            outcome={outcome}
            checkoutUrl={checkoutUrl}
            mobilePresentation={mobilePresentation}
            mobilePlatform={
              integration.sdk === "ios"
                ? "ios"
                : integration.sdk === "android"
                  ? "android"
                  : "hybrid"
            }
            onSelectRail={handleSelectPayerRail}
            onPrimaryAction={sendPrompt}
            className={
              previewMode === "mobile" ? "lp-mobile-preview" : undefined
            }
          />
        </div>
        {renderPayerControls(true)}
      </div>
    );
  }

  function renderCheckout() {
    if (!created) return renderMissingPayment();
    if (previewMode === "inline" || previewMode === "custom") {
      return renderStudioCheckout(previewMode);
    }
    return launched ? renderCheckoutLive() : renderCheckoutPreLaunch();
  }

  function renderPay() {
    if (!created) return renderMissingPayment();
    const terminal =
      checkoutStatus === "succeeded" ||
      checkoutStatus === "failed" ||
      checkoutStatus === "cancelled";
    const failure = failureForOutcome(outcome);
    return (
      <div className="lp-pay-api-grid">
        <section
          className="lp-panel lp-code-panel"
          aria-label="Confirm request"
        >
          <div className="lp-code-head">
            <div>
              <span className="lp-micro-label">Client side · API call</span>
              <h2 className="lp-panel-title">Confirm the payment</h2>
            </div>
            <CopyButton
              value={payConfirmRequest}
              iconOnly
              title="Copy code"
              label="Copy code"
            />
          </div>
          <CodeBlock code={payConfirmRequest} language="code" maxHeight={280} />
          <p className="lp-code-foot">
            POST <code>/v1/payments/{created.id}/confirm</code> ·{" "}
            {formatAmount(created.snapshot.amount)} · {rail.name}
          </p>
        </section>

        <section
          className="lp-panel lp-api-action-panel"
          aria-label="Payer action"
        >
          <div className="lp-payer-head">
            <span className="lp-micro-label">Payer action</span>
            <StatusPill
              tone={launched ? checkoutStatusTone(checkoutStatus) : "neutral"}
              pulse={checkoutStatus === "processing"}
            >
              {launched ? checkoutStatusLabel(checkoutStatus) : "Not started"}
            </StatusPill>
          </div>

          <p className="lp-payer-hint">
            {!launched ? (
              <>
                Pick the Payer outcome, then choose <strong>Pay via API</strong>
                .
              </>
            ) : (
              "Outcome applied with synthetic test details. Pick another Payer action to try again, or continue to confirm."
            )}
          </p>
          <div
            className="lp-outcome-list"
            role="group"
            aria-label="Payer outcome"
          >
            {OUTCOMES.map((item) => {
              const active = item.id === outcome;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`lp-outcome ${active ? "is-active" : ""}`}
                  aria-pressed={active}
                  disabled={checkoutStatus === "processing"}
                  onClick={() => selectOutcome(item.id)}
                >
                  <span
                    className={`lp-outcome-dot lp-outcome-${outcomeSeverityForPayment(
                      item.id
                    )}`}
                    aria-hidden="true"
                  />
                  <span className="lp-outcome-label">
                    {outcomeLabelForRail(item.id, rail)}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="lp-outcome-desc">
            {outcomeDescriptionForRail(outcome, rail)}
          </p>
          {launched && terminal && (
            <div className="lp-terminal-card" role="status">
              <div className="lp-terminal-head">
                <StatusPill tone={statusTone(finalStatus)}>
                  {checkoutStatusLabel(checkoutStatus)}
                </StatusPill>
                <span className="lp-terminal-amount">
                  {formatAmount(created.snapshot.amount)} · {rail.name}
                </span>
              </div>
              <strong className="lp-terminal-title">
                {checkoutStatus === "succeeded"
                  ? "Payment succeeded"
                  : checkoutStatus === "failed"
                    ? "Payment failed"
                    : "Payment cancelled"}
              </strong>
              {failure.code && (
                <code className="lp-terminal-code">{failure.code}</code>
              )}
              {outcome === "dropped_after_pin" &&
                checkoutStatus === "succeeded" && (
                  <p className="lp-terminal-note">
                    Data dropped after PIN — payment.success still arrived by
                    webhook.
                  </p>
                )}
            </div>
          )}
        </section>
      </div>
    );
  }

  function renderConfirm() {
    if (!created || !finalPayment) return renderMissingPayment();
    return (
      <div className="lp-confirm-layout">
        <div className="lp-col">
          <section
            className="lp-panel"
            aria-label="Server verification request"
          >
            <div className="lp-panel-head">
              <div>
                <span className="lp-micro-label">Server side</span>
                <h2 className="lp-panel-title">Fetch the Payment</h2>
              </div>
              <CopyButton
                value={verifyRequest}
                iconOnly
                title="Copy code"
                label="Copy code"
              />
            </div>
            <CodeBlock code={verifyRequest} language="code" wrap />
          </section>

          <section className="lp-panel" aria-label="Payment states">
            <div className="lp-panel-head">
              <div>
                <span className="lp-micro-label">Payment states</span>
                <h2 className="lp-panel-title">Status</h2>
              </div>
              {verified ? (
                <StatusPill tone={statusTone(finalStatus)}>
                  {finalStatus}
                </StatusPill>
              ) : (
                <StatusPill tone="neutral">Not fetched</StatusPill>
              )}
            </div>
            <div className="lp-states-strip" role="list">
              {PAYMENT_STATES.map((state) => {
                const active = finalStatus === state.id;
                return (
                  <div
                    key={state.id}
                    role="listitem"
                    className={`lp-state ${active ? "is-active" : ""}`}
                  >
                    <span className="lp-state-dot" aria-hidden="true" />
                    <span>{state.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="lp-panel-note">
              {outcomeLabelForRail(outcome, rail)} · {rail.name}
            </p>
          </section>
        </div>

        <section
          className="lp-panel lp-response-panel"
          aria-label="Verified Payment response"
        >
          <div className="lp-panel-head">
            <div>
              <span className="lp-micro-label">Response</span>
              <h2 className="lp-panel-title">Final Payment</h2>
            </div>
            {verified ? (
              <StatusPill tone="ok">200 OK</StatusPill>
            ) : (
              <StatusPill tone="neutral">Not fetched</StatusPill>
            )}
          </div>
          {verified ? (
            <>
              <JsonBlock value={finalPayment} maxHeight={360} />
              <p className="lp-panel-note">
                Final status <code>{finalPayment.status}</code> ·{" "}
                <code>{eventTypeForOutcome(outcome)}</code>
              </p>
            </>
          ) : (
            <div className="lp-empty">
              Verify payment to fetch the final status from Zapi.
            </div>
          )}
        </section>
      </div>
    );
  }

  function renderWebhooks() {
    if (!created || !paymentEvent) return renderMissingPayment();
    return (
      <div className="lp-stack">
        <section
          className="lp-panel lp-webhook-note"
          aria-label="Webhook endpoint"
        >
          <div className="lp-panel-head">
            <div>
              <span className="lp-micro-label">Webhook</span>
              <h2 className="lp-panel-title">Endpoint</h2>
            </div>
            <StatusPill tone="ok">Test mode</StatusPill>
          </div>
          <div className="lp-endpoint-row">
            <code>{WEBHOOK_ENDPOINT}</code>
            <CopyButton
              value={WEBHOOK_ENDPOINT}
              iconOnly
              title="Copy webhook endpoint"
            />
          </div>
          <p className="lp-webhook-copy">
            Notify URL must be set while creating the payment (step{" "}
            {createStepNumber}) to receive webhooks. Event{" "}
            <code>{paymentEvent.type}</code> · signed with{" "}
            <code>Zapi-Signature</code>.
          </p>
        </section>

        {!webhookReceived ? (
          <section
            className="lp-panel lp-webhook-empty"
            aria-label="Webhook inbox"
          >
            <span className="lp-webhook-empty-icon" aria-hidden="true">
              <Webhook size={22} />
            </span>
            <p className="lp-empty">
              Trigger the webhook for this payment to see the event Zapi sends.
            </p>
          </section>
        ) : (
          <div className="lp-webhook-grid">
            <section
              className="lp-panel lp-inbox-panel"
              aria-label="Webhook inbox"
            >
              <div className="lp-panel-head">
                <div>
                  <span className="lp-micro-label">Webhook inbox</span>
                  <h2 className="lp-panel-title">Delivered</h2>
                </div>
                <StatusPill tone="ok">200 OK</StatusPill>
              </div>
              <WebhookEventCard
                event={paymentEvent}
                deliveries={deliveries}
                selectedDelivery={safeDelivery}
                onSelectDelivery={setSelectedDelivery}
              />

              <div className="lp-dedupe-box">
                <div className="lp-dedupe-controls">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={duplicateWebhook}
                    className="lp-switch"
                    onClick={() => {
                      setDuplicateWebhook((value) => !value);
                      setSelectedDelivery(0);
                    }}
                  >
                    <span className="lp-switch-track" aria-hidden="true">
                      <span className="lp-switch-thumb" />
                    </span>
                    Deliver duplicate
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={dedupeById}
                    className="lp-switch"
                    onClick={() => setDedupeById((value) => !value)}
                  >
                    <span className="lp-switch-track" aria-hidden="true">
                      <span className="lp-switch-thumb" />
                    </span>
                    Dedupe on evt id
                  </button>
                </div>
                <p
                  className={`lp-dedupe-note ${dedupeWarn ? "is-warn" : "is-ok"}`}
                  role="status"
                >
                  {dedupeNote}
                </p>
              </div>
            </section>

            <section
              className="lp-panel lp-sig-panel"
              aria-label="Webhook signature"
            >
              <div className="lp-panel-head">
                <div>
                  <span className="lp-micro-label">Signature</span>
                  <h2 className="lp-panel-title">Verify the signature</h2>
                </div>
              </div>
              <SignaturePanel event={paymentEvent} compact />
            </section>
          </div>
        )}
        {webhookReceived && renderGoLiveKit()}
      </div>
    );
  }

  function renderChecklistTab() {
    const done = CHECKLIST_ITEMS.filter((item) => checkedItems[item.id]).length;
    return (
      <div className="lp-kit-body">
        <div className="lp-kit-body-head">
          <span className="lp-micro-label">Checklist</span>
          <span className="lp-count">
            {done} of {CHECKLIST_ITEMS.length} checked
          </span>
        </div>
        <div className="lp-checklist">
          {CHECKLIST_ITEMS.map((item) => (
            <label className="lp-checklist-item" key={item.id}>
              <input
                type="checkbox"
                checked={Boolean(checkedItems[item.id])}
                onChange={(event) =>
                  setCheckedItems((prev) => ({
                    ...prev,
                    [item.id]: event.target.checked,
                  }))
                }
              />
              <span>
                <strong>{item.title}</strong>
                <span>{item.note}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  function renderSdkTab() {
    return (
      <div className="lp-kit-body">
        <div className="lp-kit-body-head">
          <span className="lp-micro-label">Server SDKs</span>
        </div>
        <div className="lp-sdk-grid">
          {SERVER_SDKS.map((sdk) => (
            <span key={sdk} className="lp-sdk-card">
              <span className="lp-sdk-mark" aria-hidden="true">
                <SdkLogo name={sdk} className="lp-sdk-logo" />
              </span>
              <span className="lp-sdk-name">{sdk}</span>
            </span>
          ))}
        </div>

        <div className="lp-kit-body-head lp-kit-resources-head">
          <span className="lp-micro-label">Resources</span>
        </div>
        <div className="lp-resource-list">
          {DOC_RESOURCES.map((resource) => (
            <Link
              key={resource.href}
              href={resource.href}
              className="lp-resource-link"
            >
              <span className="lp-resource-icon" aria-hidden="true">
                <BookOpen size={13} />
              </span>
              <span className="lp-resource-copy">
                <strong>{resource.title}</strong>
                <span>{resource.note}</span>
              </span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  function renderGoLiveKit() {
    return (
      <section className="lp-panel lp-kit-panel" aria-label="Go-live kit">
        <div className="lp-panel-head">
          <div>
            <span className="lp-micro-label">Go-live kit · optional</span>
            <h2 className="lp-panel-title">Take it to production</h2>
          </div>
          <BookOpen size={17} aria-hidden="true" />
        </div>
        <div className="lp-kit-tabs" role="tablist" aria-label="Go-live kit">
          <button
            type="button"
            role="tab"
            aria-selected={kitTab === "checklist"}
            className={`lp-kit-tab ${kitTab === "checklist" ? "is-active" : ""}`}
            onClick={() => setKitTab("checklist")}
          >
            <ListChecks size={14} aria-hidden="true" />
            Checklist
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={kitTab === "sdks"}
            className={`lp-kit-tab ${kitTab === "sdks" ? "is-active" : ""}`}
            onClick={() => setKitTab("sdks")}
          >
            <Code2 size={14} aria-hidden="true" />
            SDK &amp; resources
          </button>
        </div>
        <div className="lp-kit-panel-body" role="tabpanel">
          {kitTab === "checklist" && renderChecklistTab()}
          {kitTab === "sdks" && renderSdkTab()}
        </div>
      </section>
    );
  }

  function renderStepBody() {
    switch (stepKey) {
      case "setup":
        return renderSetup();
      case "sdk":
        return renderSdk();
      case "create":
        return renderCreate();
      case "checkout":
        return renderCheckout();
      case "pay":
        return renderPay();
      case "confirm":
        return renderConfirm();
      case "webhooks":
        return renderWebhooks();
      default:
        return null;
    }
  }

  return (
    <div className="ds-app lp">
      {renderHeader()}
      <div className="lp-shell">
        <aside className="lp-sidebar" aria-label="Integration guide">
          <button type="button" className="lp-all-link" onClick={backToHome}>
            <ChevronLeft size={15} aria-hidden="true" />
            All integrations
          </button>
          <div className="lp-progress-card">
            <div className="lp-guide-head">
              <span className="lp-micro-label">Integration guide</span>
              <h2 className="lp-guide-title">{integration.guideTitle}</h2>
              <p className="lp-guide-desc">{integration.guideDescription}</p>
            </div>
            <div className="lp-progress-head">
              <span className="lp-micro-label">Progress</span>
              <span className="lp-progress-count">
                {completedCount} of {steps.length} complete
              </span>
            </div>
            <div className="lp-progress-track" aria-hidden="true">
              <span
                style={{
                  width: `${
                    steps.length ? (completedCount / steps.length) * 100 : 0
                  }%`,
                }}
              />
            </div>
            <nav aria-label="Guide steps">
              <ol className="lp-steps" ref={stepsListRef}>
                {steps.map((flowStep, index) => {
                  const active = flowStep.key === stepKey;
                  const complete = completion[flowStep.key];
                  const reachable =
                    flowStep.key === steps[0].key ||
                    isStepReachable(flowStep.key, steps, completion);
                  const locked = !reachable;
                  const prev = index > 0 ? steps[index - 1] : null;
                  return (
                    <li key={flowStep.key}>
                      <button
                        type="button"
                        className={`lp-step ${active ? "is-active" : ""} ${
                          complete ? "is-complete" : ""
                        } ${locked ? "is-locked" : ""}`}
                        aria-current={active ? "step" : undefined}
                        disabled={locked}
                        title={
                          locked
                            ? `Complete ${prev?.label ?? "the previous step"} first`
                            : undefined
                        }
                        onClick={() => goToStep(flowStep.key)}
                      >
                        <span className="lp-step-num" aria-hidden="true">
                          {complete ? <Check size={13} /> : index + 1}
                        </span>
                        <span className="lp-step-copy">
                          <span className="lp-step-label">
                            {flowStep.label}
                          </span>
                          <span className="lp-step-role">
                            {flowStep.roleNote}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        </aside>

        <main className="lp-workspace">
          <header
            className="lp-step-head"
            key={`head-${integration.id}-${stepKey}`}
          >
            <span className="lp-step-eyebrow">
              Step {stepIndex + 1} of {steps.length}{" "}
              <span aria-hidden="true">·</span> {stepDef.roleNote}
            </span>
            <h1>{stepDef.title}</h1>
            <p>{stepDef.blurb}</p>
          </header>
          <div className="lp-step-body" key={`${integration.id}-${stepKey}`}>
            {renderStepBody()}
          </div>
          <footer className="lp-step-footer">
            <button
              type="button"
              className="lp-secondary-btn lp-back-btn"
              onClick={handleBack}
              disabled={!previousStep}
            >
              <ChevronLeft size={15} aria-hidden="true" />
              Back
            </button>
            {footerHint() && (
              <span className="lp-footer-hint">{footerHint()}</span>
            )}
            <button
              type="button"
              className="lp-primary-btn"
              onClick={handlePrimary}
              disabled={primaryDisabled()}
            >
              <span className="lp-primary-label" key={primaryLabel()}>
                {primaryLabel()}
              </span>
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
