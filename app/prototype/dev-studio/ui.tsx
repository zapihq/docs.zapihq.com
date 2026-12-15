"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  CreditCard,
  Globe2,
  Landmark,
  LockKeyhole,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Wallet,
  X,
} from "lucide-react";

import {
  ACCENT_SWATCHES,
  DEFAULT_CHECKOUT_THEME,
  DEFAULT_PAYMENT_ID,
  checkoutUrlFor,
  RAILS,
  RAIL_GROUPS,
  RAIL_MAP,
  WEBHOOK_SECRET_DEFAULT,
  WEBHOOK_TIMESTAMP,
  eventTypeForOutcome,
  failureForOutcome,
  formatAmount,
  outcomeDescriptionForRail,
  outcomeLabelForRail,
  statusForOutcome,
  type CheckoutTheme,
  type EventSnapshot,
  type MobilePresentation,
  type OutcomeId,
  type PaymentStatus,
  type Rail,
  type RailGroup,
  type RailId,
} from "./data";

export function ZapiLogo({ className = "" }: { className?: string }) {
  return (
    <Image
      unoptimized
      loading="eager"
      src="/logo.svg"
      alt=""
      width={64}
      height={64}
      className={`ds-zapi-logo ${className}`.trim()}
    />
  );
}

const SDK_LOGO_FILES: Record<string, string> = {
  "Node.js": "nodejs",
  Node: "nodejs",
  Python: "python",
  PHP: "php",
  Go: "go",
  Java: "java",
  ".NET": "dotnet",
  Flutter: "flutter",
  cURL: "curl",
};

export function SdkLogo({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  const file = SDK_LOGO_FILES[name];
  if (!file) return null;
  return (
    <Image
      unoptimized
      loading="eager"
      src={`/prototype/dev-studio/sdk/${file}.svg`}
      alt=""
      width={20}
      height={20}
      className={`ds-sdk-logo ${className}`.trim()}
    />
  );
}

export function GroupIcon({ group }: { group: RailGroup }) {
  if (group === "Wallets") return <Wallet size={14} aria-hidden="true" />;
  if (group === "Banks") return <Landmark size={14} aria-hidden="true" />;
  if (group === "Cards") return <CreditCard size={14} aria-hidden="true" />;
  return <Globe2 size={14} aria-hidden="true" />;
}

export function RailLogo({
  rail,
  size = "md",
  className = "",
}: {
  rail: Rail;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const style = {
    "--rail-logo-scale": rail.logoScale ?? 1,
  } as CSSProperties;
  return (
    <span
      className={`ds-logo-tile ds-logo-${size} ${className}`}
      style={style}
      aria-hidden="true"
    >
      <Image
        unoptimized
        loading="eager"
        src={rail.logo}
        alt=""
        width={96}
        height={48}
        className="ds-logo-img"
      />
    </span>
  );
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  className = "",
  iconOnly = false,
  title,
}: {
  value: string | (() => string);
  label?: string;
  copiedLabel?: string;
  className?: string;
  iconOnly?: boolean;
  title?: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      const text = typeof value === "function" ? value() : value;
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className={`ds-copy-btn ${iconOnly ? "ds-copy-icon" : ""} ${className}`}
      onClick={copy}
      aria-label={copied ? copiedLabel : (title ?? label)}
      title={title ?? label}
    >
      {copied ? (
        <Check size={14} aria-hidden="true" />
      ) : (
        <Copy size={14} aria-hidden="true" />
      )}
      {!iconOnly && <span>{copied ? copiedLabel : label}</span>}
    </button>
  );
}

export function ModeToggle({
  mode,
  onToggle,
  className = "",
}: {
  mode: "light" | "dark";
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`ds-icon-btn ${className}`}
      onClick={onToggle}
      aria-label={
        mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
      }
      title={mode === "dark" ? "Light mode" : "Dark mode"}
    >
      {mode === "dark" ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <Moon size={16} aria-hidden="true" />
      )}
    </button>
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function highlightJson(raw: string): string {
  const re =
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  let out = "";
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    out += escapeHtml(raw.slice(last, match.index));
    const token = match[0];
    let cls = "j-num";
    if (token.startsWith('"')) {
      cls = /:\s*$/.test(token) ? "j-key" : "j-str";
    } else if (token === "true" || token === "false") {
      cls = "j-bool";
    } else if (token === "null") {
      cls = "j-null";
    }
    out += `<span class="${cls}">${escapeHtml(token)}</span>`;
    last = re.lastIndex;
  }
  out += escapeHtml(raw.slice(last));
  return out;
}

function highlightCode(raw: string): string {
  const re =
    /(\/\/[^\n]*|#[^\n]*|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/)|("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`)|(\b(?:const|let|await|async|import|from|new|return|function|true|false|null|undefined|using|var|package|func|type|struct|interface|class|public|static|void|final|string|int|long|bool|if|else|err|nil|print|echo|require|use|def|for|in|as|window|document|export|default)\b)|(\b\d+(?:\.\d+)?\b)/g;
  let out = "";
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    out += escapeHtml(raw.slice(last, match.index));
    const token = match[0];
    const cls = match[1]
      ? "c-com"
      : match[2]
        ? "c-str"
        : match[3]
          ? "c-kw"
          : "c-num";
    out += `<span class="${cls}">${escapeHtml(token)}</span>`;
    last = re.lastIndex;
  }
  out += escapeHtml(raw.slice(last));
  return out;
}

function spanToken(cls: string, value: string): string {
  return `<span class="${cls}">${escapeHtml(value)}</span>`;
}

function highlightHtmlTag(tag: string): string {
  const parts = /^(<\/?)([A-Za-z][\w:-]*)?([\s\S]*?)(\/?>)$/.exec(tag);
  if (!parts) return spanToken("st-punc", tag);
  let out = spanToken("st-punc", parts[1]);
  if (parts[2]) out += spanToken("st-tag", parts[2]);
  const rest = parts[3];
  const re =
    /(\s+)|("[^"]*"|'[^']*')|([A-Za-z_:@][\w:.-]*)(?=\s*=)|(=)|([^\s"'=<>`]+)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(rest))) {
    out += escapeHtml(rest.slice(last, match.index));
    if (match[1]) out += match[1];
    else if (match[2]) out += spanToken("st-str", match[2]);
    else if (match[3]) out += spanToken("st-attr", match[3]);
    else if (match[4]) out += spanToken("st-punc", match[4]);
    else if (match[5]) out += spanToken("st-str", match[5]);
    last = re.lastIndex;
  }
  out += escapeHtml(rest.slice(last));
  out += spanToken("st-punc", parts[4]);
  return out;
}

function highlightHtml(raw: string): string {
  const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?[A-Za-z][^>]*>/g;
  let out = "";
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    out += escapeHtml(raw.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("<!--")) out += spanToken("st-com", token);
    else if (token.startsWith("<!")) out += spanToken("st-meta", token);
    else out += highlightHtmlTag(token);
    last = re.lastIndex;
  }
  out += escapeHtml(raw.slice(last));
  return out;
}

function highlightCss(raw: string): string {
  const re =
    /(\/\*[\s\S]*?\*\/)|("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|(@[A-Za-z-]+)|([A-Za-z-]+)(?=\s*:)|(#[0-9a-fA-F]{3,8}\b)|(-?\b\d+(?:\.\d+)?(?:%|px|rem|em|s|ms|deg|fr|vh|vw|ch|pt)?\b)|(\.[A-Za-z_-][\w-]*|#[A-Za-z_-][\w-]*|::?[a-z-]+)|([A-Za-z-]+)(?=\s*\()|([{}();:,])/g;
  let out = "";
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    out += escapeHtml(raw.slice(last, match.index));
    const token = match[0];
    let cls = "st-val";
    if (match[1]) cls = "st-com";
    else if (match[2]) cls = "st-str";
    else if (match[3]) cls = "st-kw";
    else if (match[4]) cls = "st-prop";
    else if (match[5] || match[6]) cls = "st-num";
    else if (match[7]) cls = "st-selector";
    else if (match[8]) cls = "st-fn";
    else if (match[9]) cls = "st-punc";
    out += spanToken(cls, token);
    last = re.lastIndex;
  }
  out += escapeHtml(raw.slice(last));
  return out;
}

function highlightJs(raw: string): string {
  const re =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|(\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|await|async|import|export|from|default|class|extends|try|catch|finally|throw|typeof|instanceof|in|of|delete|void|yield|static|get|set|this|super)\b)|(\b(?:true|false|null|undefined|NaN|Infinity)\b)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)(?=\s*:)|([{}()[\];,.:?=+\-*/%<>!&|]+)/g;
  let out = "";
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    out += escapeHtml(raw.slice(last, match.index));
    const token = match[0];
    let cls = "";
    if (match[1]) cls = "st-com";
    else if (match[2]) cls = "st-str";
    else if (match[3]) cls = "st-kw";
    else if (match[4]) cls = "st-lit";
    else if (match[5]) cls = "st-num";
    else if (match[6]) cls = "st-fn";
    else if (match[7]) cls = "st-key";
    else if (match[8]) cls = "st-punc";
    out += cls ? spanToken(cls, token) : escapeHtml(token);
    last = re.lastIndex;
  }
  out += escapeHtml(raw.slice(last));
  return out;
}

function highlightStudioCode(raw: string, tab: StudioTab): string {
  if (tab === "html") return highlightHtml(raw);
  if (tab === "css") return highlightCss(raw);
  return highlightJs(raw);
}

export function CodeBlock({
  code,
  language = "code",
  maxHeight,
  className = "",
  wrap = false,
}: {
  code: string;
  language?: "json" | "code";
  maxHeight?: number | string;
  className?: string;
  wrap?: boolean;
}) {
  const html = useMemo(
    () => (language === "json" ? highlightJson(code) : highlightCode(code)),
    [code, language]
  );
  return (
    <pre
      className={`ds-code ${wrap ? "ds-code-wrap" : ""} ${className}`}
      style={maxHeight ? { maxHeight } : undefined}
      tabIndex={0}
    >
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
}

export function JsonBlock({
  value,
  maxHeight,
  className = "",
}: {
  value: unknown;
  maxHeight?: number | string;
  className?: string;
}) {
  return (
    <CodeBlock
      code={JSON.stringify(value, null, 2)}
      language="json"
      maxHeight={maxHeight}
      className={className}
    />
  );
}

export type Tone = "ok" | "warn" | "danger" | "neutral" | "info";

export function statusTone(status: PaymentStatus): Tone {
  if (status === "succeeded") return "ok";
  if (status === "failed") return "danger";
  if (status === "cancelled") return "neutral";
  if (status === "processing") return "info";
  return "warn";
}

export function statusLabel(status: PaymentStatus): string {
  switch (status) {
    case "requires_confirmation":
      return "Requires confirmation";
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

export function StatusPill({
  tone = "neutral",
  children,
  pulse = false,
}: {
  tone?: Tone;
  children: ReactNode;
  pulse?: boolean;
}) {
  return (
    <span className={`ds-pill ds-pill-${tone} ${pulse ? "ds-pill-pulse" : ""}`}>
      <span className="ds-pill-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

export function KeyChip({
  value,
  className = "",
  onRotate,
}: {
  value: string;
  className?: string;
  onRotate?: () => void;
}) {
  return (
    <span className={`ds-key-chip ${className}`}>
      <LockKeyhole size={13} aria-hidden="true" />
      <code>{value}</code>
      <CopyButton value={value} iconOnly title="Copy test key" />
      {onRotate && (
        <button
          type="button"
          className="ds-key-rotate"
          onClick={onRotate}
          title="Generate a new test key"
        >
          Rotate
        </button>
      )}
    </span>
  );
}

export async function hmacHex(
  secret: string,
  message: string
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message)
  );
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function SignaturePanel({
  event,
  secret = WEBHOOK_SECRET_DEFAULT,
  timestamp = WEBHOOK_TIMESTAMP,
  compact = false,
}: {
  event: EventSnapshot;
  secret?: string;
  timestamp?: string;
  compact?: boolean;
}) {
  const rawBody = useMemo(() => JSON.stringify(event, null, 2), [event]);
  const canonical = `${timestamp}.${rawBody}`;
  const [digest, setDigest] = useState("");

  useEffect(() => {
    let active = true;
    hmacHex(secret, canonical)
      .then((value) => {
        if (active) setDigest(value);
      })
      .catch(() => {
        if (active) setDigest("");
      });
    return () => {
      active = false;
    };
  }, [canonical, secret]);

  const headerValue = `t=${timestamp},v1=${digest || "…"}`;

  return (
    <div className={`ds-signature ${compact ? "ds-signature-compact" : ""}`}>
      <div className="ds-sig-head">
        <span className="ds-sig-title">
          <ShieldCheck size={15} aria-hidden="true" />
          Webhook signature
        </span>
        <StatusPill tone="ok">Verified locally</StatusPill>
      </div>
      <p className="ds-sig-note">
        Illustrative scheme: HMAC-SHA256 over{" "}
        <code>{"{timestamp}.{rawBody}"}</code> with the endpoint secret. Exact
        encoding is pending the API contract.
      </p>
      <div className="ds-field-row">
        <span className="ds-field-label">Zapi-Signature</span>
        <CopyButton
          value={headerValue}
          iconOnly
          title="Copy signature header"
        />
      </div>
      <CodeBlock code={headerValue} wrap className="ds-sig-header-code" />
      <div className="ds-sig-grid">
        <div>
          <span className="ds-field-label">Endpoint secret</span>
          <div className="ds-sig-secret">
            <code>{secret}</code>
            <CopyButton value={secret} iconOnly title="Copy webhook secret" />
          </div>
        </div>
        <div>
          <span className="ds-field-label">Canonical string</span>
          <CodeBlock
            code={canonical}
            wrap
            maxHeight={compact ? 200 : 260}
            className="ds-sig-canonical"
          />
        </div>
      </div>
      <div className="ds-sig-result">
        <span className="ds-field-label">Computed HMAC-SHA256</span>
        <code>{digest ? digest : "computing…"}</code>
      </div>
    </div>
  );
}

export function WebhookEventCard({
  event,
  deliveries = [200],
  selectedDelivery = 0,
  onSelectDelivery,
}: {
  event: EventSnapshot;
  deliveries?: number[];
  selectedDelivery?: number;
  onSelectDelivery?: (index: number) => void;
}) {
  return (
    <div className="ds-event-card">
      <div className="ds-event-head">
        <div>
          <span className="ds-eyebrow">Event</span>
          <div className="ds-event-type">
            <code>{event.type}</code>
            <CopyButton value={event.id} iconOnly title="Copy event id" />
          </div>
        </div>
        <StatusPill tone="ok">Delivered</StatusPill>
      </div>
      <div className="ds-event-meta">
        <span>
          <code>{event.id}</code>
        </span>
        <span>livemode: false</span>
        <span>snapshot of payment</span>
      </div>
      {deliveries.length > 0 && (
        <div
          className="ds-deliveries"
          role="tablist"
          aria-label="Webhook delivery attempts"
        >
          {deliveries.map((code, index) => (
            <button
              key={`${code}-${index}`}
              type="button"
              role="tab"
              aria-selected={selectedDelivery === index}
              className={`ds-delivery ${selectedDelivery === index ? "is-active" : ""}`}
              onClick={() => onSelectDelivery?.(index)}
            >
              <span className="ds-delivery-index">Attempt {index + 1}</span>
              <span
                className={`ds-delivery-code ${code >= 200 && code < 300 ? "ok" : "fail"}`}
              >
                {code}
              </span>
            </button>
          ))}
        </div>
      )}
      <JsonBlock value={event} maxHeight={260} />
    </div>
  );
}

type CheckoutStatus =
  "idle" | "processing" | "succeeded" | "failed" | "cancelled";

function PaymentResult({
  status,
  outcome,
  rail,
  amountSantim,
  reference,
  merchantName,
  compact = false,
}: {
  status: "succeeded" | "failed" | "cancelled";
  outcome?: OutcomeId;
  rail: Rail;
  amountSantim: number;
  reference: string;
  merchantName: string;
  compact?: boolean;
}) {
  const failure = failureForOutcome(outcome ?? "success");
  const tone =
    status === "succeeded" ? "ok" : status === "failed" ? "danger" : "neutral";
  const title =
    status === "succeeded"
      ? "Payment successful"
      : status === "failed"
        ? outcome === "timed_out"
          ? "Payment expired"
          : outcome === "provider_unavailable"
            ? "Payment unavailable"
            : outcome === "invalid_pin"
              ? "Payment declined"
              : "Payment failed"
        : "Payment cancelled";
  const summary =
    status === "succeeded"
      ? `Payment completed with ${rail.name}.`
      : status === "failed"
        ? (failure.message ?? "The payment did not go through.")
        : "Nothing was charged. The Payer closed checkout.";
  const statusLabel =
    status === "succeeded"
      ? "Paid in full"
      : status === "failed"
        ? "Failed"
        : "Cancelled";
  const reason =
    status === "succeeded"
      ? null
      : status === "failed"
        ? outcome
          ? outcomeLabelForRail(outcome, rail)
          : "Payment failed"
        : "Payer cancelled";

  return (
    <div
      className={`co-result co-result-${tone} ${compact ? "co-result-compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="co-result-visual" aria-hidden="true">
        <span className="co-result-icon">
          {status === "succeeded" ? (
            <svg viewBox="0 0 32 32" fill="none">
              <path
                className="co-check-path"
                d="M8.5 16.6l5.2 5.2L24 10.8"
                pathLength="1"
              />
            </svg>
          ) : status === "failed" ? (
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M11 11l10 10M21 11L11 21" />
            </svg>
          ) : (
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M9 16h14" />
            </svg>
          )}
        </span>
      </div>

      <h2 className="co-result-title">{title}</h2>
      <div className="co-result-amount">{formatAmount(amountSantim)}</div>
      <p className="co-result-note">{summary}</p>

      <dl className="co-result-receipt">
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`co-result-status co-result-status-${tone}`}>
              {statusLabel}
            </span>
          </dd>
        </div>
        <div>
          <dt>Payment method</dt>
          <dd>{rail.name}</dd>
        </div>
        <div>
          <dt>Reference</dt>
          <dd>
            <code>{reference}</code>
          </dd>
        </div>
        {reason && (
          <div>
            <dt>{status === "failed" ? "Reason" : "Closed by"}</dt>
            <dd>{reason}</dd>
          </div>
        )}
      </dl>

      <p className="co-result-meta">{merchantName} · Test mode</p>
    </div>
  );
}

function CheckoutProcessing({
  rail,
  amountSantim,
}: {
  rail: Rail;
  amountSantim: number;
}) {
  return (
    <div className="co-processing" role="status" aria-live="polite">
      <div className="co-processing-visual" aria-hidden="true">
        <RailLogo rail={rail} size="md" />
        <span className="co-processing-ring" />
      </div>
      <strong className="co-processing-title">Confirming payment</strong>
      <span className="co-processing-sub">
        Waiting for approval from {rail.name}…
      </span>
      <span className="co-processing-track" aria-hidden="true">
        <i />
      </span>
      <span className="co-processing-amount">{formatAmount(amountSantim)}</span>
    </div>
  );
}

function DefaultCheckout({
  railId,
  amountSantim,
  description = "",
  reference = "order_1042",
  theme = DEFAULT_CHECKOUT_THEME,
  status = "idle",
  outcome,
  onSelectRail,
  onPrimaryAction,
  interactive = false,
  compact = false,
  hideChrome = false,
  hideFooter = false,
  allowedRails,
  className = "",
}: {
  railId: RailId;
  amountSantim: number;
  description?: string;
  reference?: string;
  theme?: CheckoutTheme;
  status?: CheckoutStatus;
  outcome?: OutcomeId;
  onSelectRail?: (rail: RailId) => void;
  onPrimaryAction?: () => void;
  interactive?: boolean;
  compact?: boolean;
  hideChrome?: boolean;
  hideFooter?: boolean;
  allowedRails?: RailId[];
  className?: string;
}) {
  const effectiveRailId =
    allowedRails && allowedRails.length > 0 && !allowedRails.includes(railId)
      ? allowedRails[0]
      : railId;
  const rail = RAIL_MAP[effectiveRailId];
  const merchantName = theme.merchantName.trim() || "Addis Market";
  const merchantUrl = theme.merchantUrl.trim() || "addismarket.et";
  const merchantLogo = theme.merchantLogo ?? null;
  const terminal =
    status === "succeeded" || status === "failed" || status === "cancelled";
  const normalizedDescription = description.trim();
  const rails =
    allowedRails && allowedRails.length > 0
      ? RAILS.filter((entry) => allowedRails.includes(entry.id))
      : RAILS;
  const style = {
    "--co-accent": theme.accent,
    "--co-ink": "#171822",
    "--co-muted": "#6b6f80",
    "--co-surface": "#ffffff",
    "--co-line": "#e7e7ef",
    "--co-radius": "12px",
  } as CSSProperties;
  const helper =
    rail.group === "Cards"
      ? "This card is a test card — approves automatically on Pay."
      : rail.id === "paypal"
        ? "This email is a test email — approves automatically on Pay."
        : "This phone number is a test phone — approves automatically on Pay.";
  const cardNumber =
    rail.id === "visa" ? "4242 4242 4242 4242" : "5555 5555 5555 4444";

  return (
    <div
      className={`dc ${compact ? "dc-compact" : ""} ${
        terminal ? "is-terminal" : ""
      } ${className}`.trim()}
      style={style}
    >
      <div className="dc-page">
        {!hideChrome && (
          <header className="dc-nav">
            <div className="dc-brand">
              <span className="dc-brand-mark" aria-hidden="true">
                {merchantLogo ? (
                  <Image
                    unoptimized
                    loading="eager"
                    src={merchantLogo}
                    alt=""
                    width={32}
                    height={32}
                    className="dc-brand-logo"
                  />
                ) : (
                  <ZapiLogo className="dc-brand-zapi" />
                )}
              </span>
              <div>
                <strong>{merchantName}</strong>
                <span>{merchantUrl}</span>
              </div>
            </div>
            <span className="dc-pill">
              <i className="dc-pill-dot" aria-hidden="true" />
              Test mode
            </span>
          </header>
        )}

        {terminal ? (
          <div className="dc-terminal">
            <PaymentResult
              status={status}
              outcome={outcome}
              rail={rail}
              amountSantim={amountSantim}
              reference={reference}
              merchantName={merchantName}
              compact={compact}
            />
          </div>
        ) : (
          <>
            <section className="dc-order">
              {normalizedDescription ? (
                <span className="dc-order-desc">{normalizedDescription}</span>
              ) : null}
              <strong className="dc-order-total">
                {formatAmount(amountSantim)}
              </strong>
            </section>

            <section className="dc-card" aria-label="Payment method">
              <div className="dc-rail-picker">
                <span>Pay with</span>
                <div
                  className="dc-rails"
                  role="group"
                  aria-label="Payment method"
                >
                  {rails.map((entry) => {
                    const active = entry.id === rail.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        className={`dc-rail ${active ? "is-active" : ""}`}
                        aria-label={entry.name}
                        title={entry.name}
                        aria-pressed={active}
                        disabled={!interactive || !onSelectRail}
                        onClick={() => onSelectRail?.(entry.id)}
                      >
                        <Image
                          unoptimized
                          loading="eager"
                          src={entry.logo}
                          alt=""
                          width={160}
                          height={64}
                          className="dc-rail-logo"
                          style={
                            {
                              "--rail-logo-scale": entry.logoScale ?? 1,
                            } as CSSProperties
                          }
                        />
                        {active && (
                          <span className="dc-rail-check" aria-hidden="true">
                            <Check size={9} strokeWidth={3.2} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="dc-fields" key={rail.id}>
                {rail.group === "Cards" ? (
                  <>
                    <label className="dc-field">
                      <span>Card number</span>
                      <input readOnly value={cardNumber} />
                    </label>
                    <div className="dc-field-row">
                      <label className="dc-field">
                        <span>Expiry</span>
                        <input readOnly value="12 / 29" />
                      </label>
                      <label className="dc-field">
                        <span>CVC</span>
                        <input readOnly value="123" />
                      </label>
                    </div>
                  </>
                ) : rail.id === "paypal" ? (
                  <label className="dc-field">
                    <span>PayPal test email</span>
                    <input readOnly type="email" value={rail.persona.handle} />
                  </label>
                ) : (
                  <label className="dc-field">
                    <span>Phone</span>
                    <input readOnly value={rail.persona.handle} />
                  </label>
                )}
              </div>

              <p className="dc-helper">{helper}</p>
              <button
                type="button"
                className="dc-pay-btn"
                onClick={onPrimaryAction}
                disabled={status === "processing" || !onPrimaryAction}
              >
                {status === "processing"
                  ? "Waiting for Payer…"
                  : `Pay ${formatAmount(amountSantim)}`}
              </button>
            </section>
          </>
        )}

        {!hideFooter && (
          <footer className="dc-foot">
            <ZapiLogo className="dc-foot-mark" />
            <span>Powered by Zapi</span>
            <span className="dc-foot-sep" aria-hidden="true">
              ·
            </span>
            <span>Secure checkout</span>
          </footer>
        )}
      </div>

      {status === "processing" && (
        <CheckoutProcessing rail={rail} amountSantim={amountSantim} />
      )}
    </div>
  );
}

export function CheckoutDemo({
  railId,
  amountSantim,
  description = "Everyday essentials",
  reference = "order_1042",
  theme = DEFAULT_CHECKOUT_THEME,
  status = "idle",
  outcome,
  onSelectRail,
  onPrimaryAction,
  interactive = false,
  compact = false,
  headerless = false,
  custom = false,
  allowedRails,
  className = "",
}: {
  railId: RailId;
  amountSantim: number;
  description?: string;
  reference?: string;
  theme?: CheckoutTheme;
  status?: CheckoutStatus;
  outcome?: OutcomeId;
  onSelectRail?: (rail: RailId) => void;
  onPrimaryAction?: () => void;
  interactive?: boolean;
  compact?: boolean;
  stacked?: boolean;
  headerless?: boolean;
  custom?: boolean;
  allowedRails?: RailId[];
  className?: string;
}) {
  return (
    <DefaultCheckout
      railId={railId}
      amountSantim={amountSantim}
      description={description}
      reference={reference}
      theme={theme}
      status={status}
      outcome={outcome}
      onSelectRail={onSelectRail}
      onPrimaryAction={onPrimaryAction}
      interactive={interactive}
      compact={compact}
      hideChrome={headerless}
      hideFooter={headerless || custom}
      allowedRails={allowedRails}
      className={className}
    />
  );
}

export type CheckoutPreviewMode =
  "redirect" | "popup" | "inline" | "custom" | "mobile";

function PreviewBar({
  url,
  label,
  expanded = false,
  onToggleExpand,
}: {
  url: string;
  label: string;
  expanded?: boolean;
  onToggleExpand?: () => void;
}) {
  return (
    <div className="ds-preview-bar">
      <span className="ds-preview-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <div className="ds-preview-url">
        <LockKeyhole size={10} aria-hidden="true" />
        <span>{url}</span>
      </div>
      <span className="ds-preview-bar-label">{label}</span>
      {onToggleExpand && (
        <button
          type="button"
          className="ds-preview-expand-btn"
          onClick={onToggleExpand}
          aria-label={expanded ? "Close expanded preview" : "Expand preview"}
          title={expanded ? "Close expanded preview" : "Expand preview"}
        >
          {expanded ? (
            <Minimize2 size={12} aria-hidden="true" />
          ) : (
            <Maximize2 size={12} aria-hidden="true" />
          )}
          <span>{expanded ? "Close" : "Expand"}</span>
        </button>
      )}
    </div>
  );
}

function PreviewStorefront({
  merchantName,
  description,
  amountSantim,
  reference,
  dim = true,
}: {
  merchantName: string;
  description: string;
  amountSantim: number;
  reference: string;
  dim?: boolean;
}) {
  return (
    <div
      className={`ds-preview-store ${dim ? "is-dim" : ""}`}
      aria-hidden="true"
    >
      <div className="ds-preview-store-nav">
        <span className="ds-preview-store-brand">
          <i />
          {merchantName}
        </span>
        <span className="ds-preview-store-links">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="ds-preview-store-hero">
        <div className="ds-preview-store-copy">
          <span className="ds-preview-store-eyebrow">Order {reference}</span>
          <strong>{description}</strong>
          <span className="ds-preview-store-line" />
          <span className="ds-preview-store-line is-short" />
          <span className="ds-preview-store-total">
            {formatAmount(amountSantim)}
          </span>
        </div>
        <div className="ds-preview-store-item" />
      </div>
    </div>
  );
}

function PreviewMerchantCol({
  merchantName,
  merchantUrl: _merchantUrl,
  description,
  amountSantim,
  reference,
  note: _note,
}: {
  merchantName: string;
  merchantUrl?: string;
  description: string;
  amountSantim: number;
  reference: string;
  note?: string;
}) {
  return (
    <div className="ds-preview-merchant">
      <span className="ds-preview-merchant-eyebrow">Order {reference}</span>
      <strong className="ds-preview-merchant-name">{merchantName}</strong>
      <span className="ds-preview-merchant-desc">{description}</span>
      <div className="ds-preview-merchant-total">
        <span>Total</span>
        <strong>{formatAmount(amountSantim)}</strong>
      </div>
      <div className="ds-preview-merchant-lines" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

function PreviewPhone({
  railId,
  theme = DEFAULT_CHECKOUT_THEME,
  mobilePresentation = "bottom-sheet",
  platform = "ios",
  description = "Everyday essentials",
  amountSantim,
  reference,
  status,
  outcome,
  onSelectRail,
  onPrimaryAction,
}: {
  railId: RailId;
  theme?: CheckoutTheme;
  mobilePresentation?: MobilePresentation;
  platform?: "ios" | "android" | "hybrid";
  description?: string;
  amountSantim: number;
  reference: string;
  status: CheckoutStatus;
  outcome?: OutcomeId;
  onSelectRail?: (rail: RailId) => void;
  onPrimaryAction?: () => void;
}) {
  const demoProps = {
    railId,
    amountSantim,
    description,
    reference,
    theme,
    status,
    outcome,
    interactive: Boolean(onSelectRail),
    onSelectRail,
    onPrimaryAction,
  };
  const phoneClass = `ds-phone ds-preview-phone ds-phone-${platform}`;
  const previewClass = `ds-preview ds-preview-mobile ds-mobile-${mobilePresentation} ds-platform-${platform}`;

  if (mobilePresentation === "bottom-sheet") {
    return (
      <div className={previewClass}>
        <div className={phoneClass}>
          <div className="ds-phone-screen">
            <div className="ds-preview-sheet-app" aria-hidden="true">
              <div className="ds-preview-mco-top">
                <span>9:41</span>
                <span className="ds-preview-sheet-app-status">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <div className="ds-preview-sheet-app-bar">
                <div>
                  <strong>Discover</strong>
                  <span>Fresh picks for the week</span>
                </div>
                <span className="ds-preview-sheet-app-avatar" />
              </div>
              <div className="ds-preview-sheet-app-search" />
              <div className="ds-preview-sheet-app-grid">
                <div className="ds-preview-sheet-app-card">
                  <span className="ds-preview-sheet-app-tile is-a" />
                  <span className="ds-preview-sheet-app-line" />
                </div>
                <div className="ds-preview-sheet-app-card">
                  <span className="ds-preview-sheet-app-tile is-b" />
                  <span className="ds-preview-sheet-app-line is-short" />
                </div>
              </div>
            </div>
            <div
              className="ds-preview-sheet"
              role="group"
              aria-label="Bottom sheet checkout preview"
            >
              <span className="ds-preview-sheet-handle" aria-hidden="true" />
              <CheckoutDemo {...demoProps} compact className="dc-phone" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={previewClass}>
      <div className={phoneClass}>
        <div className="ds-phone-screen">
          <div className={`ds-preview-mco is-${mobilePresentation}`}>
            <div className="ds-preview-mco-top">
              <span>9:41</span>
              <span className="ds-preview-mco-test-spacer" />
            </div>
            <div className="ds-preview-mco-bar">
              <span className="ds-preview-mco-bar-btn" aria-hidden="true">
                {mobilePresentation === "fullscreen" ? (
                  <X size={14} />
                ) : (
                  <ChevronLeft size={15} />
                )}
              </span>
              <strong>
                {mobilePresentation === "fullscreen"
                  ? "Secure checkout"
                  : "Checkout"}
              </strong>
              <span className="ds-preview-mco-bar-spacer" />
            </div>
            <CheckoutDemo {...demoProps} compact className="dc-phone" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutPreview({
  mode,
  railId,
  amountSantim,
  description = "Everyday essentials",
  reference = "order_1042",
  theme = DEFAULT_CHECKOUT_THEME,
  status = "idle",
  outcome,
  onSelectRail,
  onPrimaryAction,
  mobilePresentation = "bottom-sheet",
  mobilePlatform = "ios",
  checkoutUrl,
  className = "",
}: {
  mode: CheckoutPreviewMode;
  railId: RailId;
  amountSantim: number;
  description?: string;
  reference?: string;
  theme?: CheckoutTheme;
  status?: CheckoutStatus;
  outcome?: OutcomeId;
  onSelectRail?: (rail: RailId) => void;
  onPrimaryAction?: () => void;
  mobilePresentation?: MobilePresentation;
  mobilePlatform?: "ios" | "android" | "hybrid";
  checkoutUrl?: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const merchantName = theme.merchantName.trim() || "Addis Market";
  const merchantUrl = theme.merchantUrl.trim() || "addismarket.et";
  const merchantLogo = theme.merchantLogo ?? null;
  const url = checkoutUrl ?? checkoutUrlFor(DEFAULT_PAYMENT_ID);
  const demoProps = {
    railId,
    amountSantim,
    description,
    reference,
    theme,
    status,
    outcome,
    interactive: Boolean(onSelectRail),
    onSelectRail,
    onPrimaryAction,
  };
  const previewLabel =
    mode === "popup"
      ? "Popup checkout"
      : mode === "redirect"
        ? "Redirect checkout"
        : mode === "inline"
          ? "Inline checkout"
          : "Custom checkout";

  function renderSurface(isExpanded: boolean, ghost = false) {
    const extra = `${className} ${ghost ? "ds-preview-ghost" : ""}`.trim();
    const toggle = () => setExpanded((value) => !value);

    if (mode === "mobile") {
      return (
        <div className={className}>
          <PreviewPhone
            railId={railId}
            theme={theme}
            mobilePresentation={mobilePresentation}
            platform={mobilePlatform}
            description={description}
            amountSantim={amountSantim}
            reference={reference}
            status={status}
            outcome={outcome}
            onSelectRail={onSelectRail}
            onPrimaryAction={onPrimaryAction}
          />
        </div>
      );
    }

    if (mode === "redirect") {
      return (
        <div className={`ds-preview ds-preview-browser ${extra}`}>
          <PreviewBar
            url={url}
            label="Redirect checkout"
            expanded={isExpanded}
            onToggleExpand={toggle}
          />
          <div className="ds-preview-browser-body">
            <CheckoutDemo {...demoProps} />
          </div>
        </div>
      );
    }

    if (mode === "popup") {
      return (
        <div
          className={`ds-preview ds-preview-browser ds-preview-popup ${extra}`}
        >
          <PreviewBar
            url={merchantUrl}
            label="Popup checkout"
            expanded={isExpanded}
            onToggleExpand={toggle}
          />
          <div className="ds-preview-popup-stage">
            <PreviewStorefront
              merchantName={merchantName}
              description={description}
              amountSantim={amountSantim}
              reference={reference}
            />
            <div className="ds-preview-popup-overlay">
              <div
                className="ds-preview-popup-modal"
                role="group"
                aria-label="Popup checkout preview"
              >
                <div className="ds-preview-popup-body">
                  <CheckoutDemo {...demoProps} />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (mode === "inline") {
      return (
        <div className={`ds-preview ds-preview-browser ${extra}`}>
          <PreviewBar
            url={`${merchantUrl}/checkout`}
            label="Inline checkout"
            expanded={isExpanded}
            onToggleExpand={toggle}
          />
          <div className="ds-preview-merchant-body">
            <PreviewMerchantCol
              merchantName={merchantName}
              merchantUrl={merchantUrl}
              description={description}
              amountSantim={amountSantim}
              reference={reference}
              note="Embedded in the page."
            />
            <div className="ds-preview-embed">
              <div className="ds-preview-embed-head">
                <span>Checkout</span>
                <span className="ds-preview-tag">Embedded</span>
              </div>
              <div className="ds-preview-frame">
                <CheckoutDemo {...demoProps} />
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={`ds-preview ds-preview-browser ${extra}`}>
        <PreviewBar
          url={`${merchantUrl}/checkout`}
          label="Custom checkout"
          expanded={isExpanded}
          onToggleExpand={toggle}
        />
        <div className="ds-preview-merchant-body ds-preview-custom-body">
          <PreviewMerchantCol
            merchantName={merchantName}
            merchantUrl={merchantUrl}
            description={description}
            amountSantim={amountSantim}
            reference={reference}
            note="Your own payment UI on Zapi's payment state."
          />
          <div className="ds-preview-custom-card">
            <div className="ds-preview-custom-head">
              <span
                className={`ds-preview-custom-mark ${
                  merchantLogo ? "has-logo" : "has-zapi"
                }`}
                aria-hidden="true"
              >
                {merchantLogo ? (
                  <Image
                    unoptimized
                    src={merchantLogo}
                    alt=""
                    width={28}
                    height={28}
                    className="ds-preview-custom-logo"
                  />
                ) : (
                  <ZapiLogo className="ds-preview-custom-logo is-zapi" />
                )}
              </span>
              <div>
                <strong>{merchantName}</strong>
                <span>Express checkout</span>
              </div>
              <span className="ds-preview-tag">Custom UI</span>
            </div>
            <div className="ds-preview-frame">
              <CheckoutDemo {...demoProps} headerless custom />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "mobile" || !expanded) return renderSurface(false);

  return (
    <>
      {renderSurface(false, true)}
      {createPortal(
        <div
          className="ds-root lp ds-preview-expand-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`${previewLabel} expanded preview`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setExpanded(false);
          }}
        >
          <div className="ds-preview-expand-window">{renderSurface(true)}</div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ── Inline / Custom HTML·CSS·JS studio ─────────────────────────────────── */

export type StudioTab = "html" | "css" | "js";

export type StudioFiles = {
  html: string;
  css: string;
  js: string;
};

export type StudioDraft = {
  files: StudioFiles;
  tab: StudioTab;
};

function escapeCodeForHtml(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script");
}

function buildStudioShim(info: {
  amountLabel: string;
  description: string;
  reference: string;
  merchantName: string;
  railId: string;
}): string {
  const railsJson = JSON.stringify(
    RAILS.map((rail) => ({
      id: rail.id,
      label: rail.short,
      name: rail.name,
      group: rail.group,
      handle: rail.persona.handle,
      logo: rail.logo,
      scale: rail.logoScale ?? 1,
    }))
  );
  const infoJson = JSON.stringify(info);
  return `(function () {
  var RAILS = ${railsJson};
  var RAIL_MAP = {};
  RAILS.forEach(function (rail) { RAIL_MAP[rail.id] = rail; });
  var INFO = ${infoJson};
  var current = { status: "preview", railId: INFO.railId || "telebirr" };
  function post(type, payload) {
    window.parent.postMessage(Object.assign({ source: "zapi-preview", type: type }, payload || {}), "*");
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }
  function fieldsMarkup(railId) {
    var rail = RAIL_MAP[railId] || RAILS[0];
    if (rail.group === "Cards") {
      var card = rail.id === "visa" ? "4242 4242 4242 4242" : "5555 5555 5555 4444";
      return (
        '<div class="zapi-fields">' +
        '<label class="zapi-field"><span>Card number</span><input value="' + card + '" readonly></label>' +
        '<div class="zapi-field-row">' +
        '<label class="zapi-field"><span>Expiry</span><input value="12 / 29" readonly></label>' +
        '<label class="zapi-field"><span>CVC</span><input value="123" readonly></label>' +
        "</div>" +
        "</div>" +
        '<p class="zapi-secure">This card is a test card — approves automatically on Pay.</p>'
      );
    }
    if (rail.id === "paypal") {
      return (
        '<div class="zapi-fields">' +
        '<label class="zapi-field"><span>PayPal test email</span><input type="email" value="' + esc(rail.handle) + '" readonly></label>' +
        "</div>" +
        '<p class="zapi-secure">This email is a test email — approves automatically on Pay.</p>'
      );
    }
    return (
      '<div class="zapi-fields">' +
      '<label class="zapi-field"><span>Phone</span><input value="' + esc(rail.handle) + '" readonly></label>' +
      "</div>" +
      '<p class="zapi-secure">This phone number is a test phone — approves automatically on Pay.</p>'
    );
  }
  function refreshFields() {
    document.querySelectorAll("[data-zapi-fields]").forEach(function (el) {
      el.innerHTML = fieldsMarkup(current.railId);
    });
  }
  function railButtonsMarkup() {
    return RAILS.map(function (rail) {
      var active = rail.id === current.railId;
      return (
        '<button type="button" class="zapi-rail' + (active ? " is-active" : "") + '"' +
        ' data-zapi-rail="' + rail.id + '" aria-label="' + esc(rail.name) + '" title="' + esc(rail.name) + '"' +
        ' aria-pressed="' + (active ? "true" : "false") + '">' +
        '<img src="' + esc(rail.logo) + '" alt="" style="--rail-logo-scale:' + (rail.scale || 1) + '">' +
        "</button>"
      );
    }).join("");
  }
  function mountMarkup() {
    return (
      '<div class="zapi-mount">' +
      "<h3>Pay <strong>" + esc(INFO.amountLabel) + "</strong></h3>" +
      '<div class="zapi-rail-picker"><span>Pay with</span><div class="zapi-rails" role="group" aria-label="Payment method">' +
      railButtonsMarkup() +
      "</div></div>" +
      '<div data-zapi-fields>' + fieldsMarkup(current.railId) + "</div>" +
      '<button type="button" data-zapi-pay class="zapi-pay-btn">Pay ' + esc(INFO.amountLabel) + "</button>" +
      '<div class="zapi-status" data-zapi-status data-tone="preview"></div>' +
      "</div>"
    );
  }
  window.Zapi = window.Zapi || {};
  window.Zapi.elements = {
    create: function () {
      return {
        mount: function (selector) {
          var el = document.querySelector(selector);
          if (!el) return;
          el.setAttribute("data-zapi-fields", "");
          el.innerHTML = fieldsMarkup(current.railId);
        },
      };
    },
  };
  window.ZapiCheckout = {
    mount: function (selector) {
      var el = document.querySelector(selector);
      if (!el) return;
      el.innerHTML = mountMarkup();
      el.addEventListener("click", function (event) {
        var button = event.target.closest("[data-zapi-rail]");
        if (!button || !el.contains(button)) return;
        var nextId = button.getAttribute("data-zapi-rail");
        if (!nextId || nextId === current.railId) return;
        current.railId = nextId;
        el.querySelectorAll("[data-zapi-rail]").forEach(function (entry) {
          var active = entry.getAttribute("data-zapi-rail") === current.railId;
          entry.classList.toggle("is-active", active);
          entry.setAttribute("aria-pressed", active ? "true" : "false");
        });
        refreshFields();
        post("rail", { railId: current.railId });
      });
    },
  };
  function apply(msg) {
    if (msg.railId && msg.railId !== current.railId) {
      current.railId = msg.railId;
      document.querySelectorAll("[data-zapi-rail]").forEach(function (button) {
        var active = button.getAttribute("data-zapi-rail") === current.railId;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      refreshFields();
    }
    current.status = msg.status || "preview";
    var status = current.status;
    document.documentElement.setAttribute("data-zapi-state", status);
    var terminal = status === "succeeded" || status === "failed" || status === "cancelled";
    var rail = RAIL_MAP[current.railId] || RAILS[0];
    var icons = {
      check:
        '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path class="zapi-stage-draw" d="M8.5 16.6l5.2 5.2L24 10.8" pathLength="1"/></svg>',
      cross:
        '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M11 11l10 10M21 11L11 21"/></svg>',
      minus:
        '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M9 16h14"/></svg>',
    };
    var bodyHtml = "";
    if (status === "processing") {
      bodyHtml =
        '<div class="zapi-stage-processing">' +
          '<div class="zapi-stage-visual" aria-hidden="true">' +
            '<span class="zapi-stage-logo-tile">' +
              '<img src="' + esc(rail.logo) + '" alt="" style="transform:scale(' + (rail.scale || 1) + ')">' +
            "</span>" +
            '<span class="zapi-stage-ring"></span>' +
          "</div>" +
          '<strong class="zapi-stage-title">Confirming payment</strong>' +
          '<span class="zapi-stage-text">Waiting for approval from ' + esc(rail.name) + "…</span>" +
          '<span class="zapi-stage-track" aria-hidden="true"><span></span></span>' +
          '<span class="zapi-stage-amount">' + esc(INFO.amountLabel) + "</span>" +
        "</div>";
    } else if (status === "succeeded" || status === "failed" || status === "cancelled") {
      var resultIcon = status === "succeeded" ? icons.check : status === "failed" ? icons.cross : icons.minus;
      var reasonRow = msg.resultReason
        ? "<div><dt>" + (status === "failed" ? "Reason" : "Closed by") + "</dt><dd>" + esc(msg.resultReason) + "</dd></div>"
        : "";
      bodyHtml =
        '<div class="zapi-stage-result" data-tone="' + esc(msg.resultTone || "neutral") + '" role="status" aria-live="polite">' +
          '<div class="zapi-stage-result-visual" aria-hidden="true">' +
            '<span class="zapi-stage-result-icon">' + resultIcon + "</span>" +
          "</div>" +
          '<h2 class="zapi-stage-result-title">' + esc(msg.resultTitle || "Payment result") + "</h2>" +
          '<div class="zapi-stage-result-amount">' + esc(INFO.amountLabel) + "</div>" +
          '<p class="zapi-stage-result-note">' + esc(msg.resultSummary || "") + "</p>" +
          '<dl class="zapi-stage-receipt">' +
            '<div><dt>Status</dt><dd><span class="zapi-stage-pill">' + esc(msg.resultStatusLabel || "") + "</span></dd></div>" +
            "<div><dt>Payment method</dt><dd>" + esc(rail.name) + "</dd></div>" +
            "<div><dt>Reference</dt><dd><code>" + esc(INFO.reference) + "</code></dd></div>" +
            reasonRow +
          "</dl>" +
          '<p class="zapi-stage-meta">' + esc(INFO.merchantName || "Checkout") + " · Test mode</p>" +
        "</div>";
    }
    var stage = document.getElementById("zapi-stage");
    if (bodyHtml) {
      if (!stage) {
        stage = document.createElement("div");
        stage.id = "zapi-stage";
        stage.className = "zapi-stage";
        stage.setAttribute("role", "status");
        stage.setAttribute("aria-live", "polite");
        document.body.appendChild(stage);
      }
      stage.innerHTML = bodyHtml;
      document.documentElement.classList.add("zapi-stage-open");
    } else {
      if (stage) stage.remove();
      document.documentElement.classList.remove("zapi-stage-open");
    }
    document.querySelectorAll(".zapi-status[data-zapi-status], .pay-status[data-zapi-status]").forEach(function (el) {
      el.removeAttribute("data-tone");
      el.innerHTML = "";
    });
    document.querySelectorAll("[data-zapi-pay]").forEach(function (btn) {
      if (!btn.hasAttribute("data-zapi-original")) {
        btn.setAttribute("data-zapi-original", btn.innerHTML || btn.textContent || "Pay");
      }
      var disabled = status === "processing" || terminal;
      btn.disabled = disabled;
      var labelState = btn.getAttribute("data-zapi-label-state");
      if (status === "processing") {
        if (labelState !== "processing") {
          btn.textContent = "Waiting for Payer…";
          btn.setAttribute("data-zapi-label-state", "processing");
        }
      } else if (labelState === "processing" || !labelState) {
        if (labelState === "processing") {
          btn.innerHTML = btn.getAttribute("data-zapi-original") || "Pay";
        }
        btn.setAttribute("data-zapi-label-state", "idle");
      }
      btn.classList.toggle("is-loading", status === "processing");
    });
  }
  window.addEventListener("error", function (event) {
    post("error", { message: String((event && event.message) || "Script error") });
  });
  window.addEventListener("unhandledrejection", function (event) {
    var reason = event && event.reason;
    post("error", {
      message: String((reason && reason.message) || reason || "Unhandled rejection"),
    });
  });
  window.addEventListener("message", function (event) {
    if (!event.data || event.data.source !== "zapi-parent") return;
    if (event.data.type === "style") {
      var style = document.getElementById("zapi-studio-style");
      if (style) style.textContent = String(event.data.css == null ? "" : event.data.css);
      return;
    }
    apply(event.data);
  });
  document.addEventListener("click", function (event) {
    var pay = event.target.closest("[data-zapi-pay]");
    if (pay) {
      if (pay.disabled) return;
      event.preventDefault();
      if (current.status === "idle" || current.status === "preview") post("pay");
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") post("escape");
  });
})();`;
}

function studioDefaults(
  kind: "inline" | "custom",
  opts: {
    checkoutUrl: string;
    amountLabel: string;
    description: string;
    reference: string;
    merchantName: string;
    railId?: RailId;
  }
): StudioFiles {
  const { checkoutUrl, amountLabel, description, merchantName } = opts;
  const rail = RAIL_MAP[opts.railId ?? "telebirr"] ?? RAILS[0];
  const safeMerchant = escapeHtml(merchantName);
  const safeRailName = escapeHtml(rail.name);
  const safeRailLogo = escapeHtml(rail.logo);
  const safeAmount = escapeHtml(amountLabel);
  const safeDescription = escapeHtml(description.trim());
  const descMarkup = safeDescription
    ? `<span class="amount-desc">${safeDescription}</span>`
    : "";
  const cardDescMarkup = safeDescription
    ? `<p class="pay-desc">${safeDescription}</p>`
    : "";
  const safeUrlLiteral = JSON.stringify(checkoutUrl);

  if (kind === "inline") {
    return {
      html: `<main class="page">
  <header class="nav">
    <div class="brand">
      <img class="brand-mark" src="/logo.svg" alt="">
      <div>
        <strong>${safeMerchant}</strong>
        <span>addismarket.et</span>
      </div>
    </div>
    <span class="pill"><i class="pill-dot" aria-hidden="true"></i>Test mode</span>
  </header>

  <section class="order">
    ${descMarkup}
    <strong class="order-total">${safeAmount}</strong>
  </section>

  <!-- ZapiCheckout.mount renders the payment form here. -->
  <div id="zapi-checkout"></div>

  <footer class="foot">
    <img class="foot-mark" src="/logo.svg" alt="">
    <span>Powered by Zapi</span>
    <span class="foot-sep" aria-hidden="true">·</span>
    <span>Secure checkout</span>
  </footer>
</main>`,
      css: `:root {
  --ink: #171822;
  --muted: #6b6f80;
  --line: #e7e7ef;
  --surface: #ffffff;
  --canvas: #f6f5f1;
  --accent: #4338ca;
  --radius: 12px;
}

* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 22px 18px;
  background: var(--canvas);
  color: var(--ink);
  font-family: "Outfit", ui-sans-serif, system-ui, sans-serif;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

.page { max-width: 420px; margin: 0 auto; }

.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}

.brand { display: flex; align-items: center; gap: 9px; }
.brand-mark {
  display: block;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}
.brand strong { display: block; font-size: 12.5px; line-height: 1.2; }
.brand span { display: block; font-size: 10px; color: var(--muted); }

.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}
.pill-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #22a35a;
  animation: test-blink 1.6s ease-in-out infinite;
}

.order {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 14px;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}
.amount-desc {
  font-size: 10.5px;
  color: var(--muted);
}
.order-total {
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.035em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

#zapi-checkout { min-height: 230px; }

/* Rendered by ZapiCheckout.mount — style it freely. */
.zapi-mount {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: 0 22px 42px -34px rgba(23, 24, 34, 0.35);
}
.zapi-mount-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--muted);
}
.zapi-badge {
  padding: 3px 8px;
  border-radius: 999px;
  background: #edf7f0;
  color: #227a45;
  font-size: 9px;
  letter-spacing: 0.04em;
}
.zapi-mount h3 { display: none; }

.zapi-rail-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
}
.zapi-rails {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.zapi-rail {
  position: relative;
  display: grid;
  place-items: center;
  height: 38px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}
.zapi-rail:hover { border-color: #c9c9d6; }
.zapi-rail img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  padding: 4px 6px;
  box-sizing: border-box;
  object-fit: contain;
}
.zapi-rail.is-active {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, var(--surface));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent);
}
.zapi-rail.is-active::after {
  content: "";
  position: absolute;
  top: 3px;
  right: 3px;
  z-index: 2;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 1.2px var(--surface);
}
.zapi-rail.is-active::before {
  content: "";
  position: absolute;
  top: 6.5px;
  right: 6px;
  z-index: 3;
  width: 4.5px;
  height: 2px;
  border-left: 1.3px solid #fff;
  border-bottom: 1.3px solid #fff;
  transform: rotate(-45deg);
}
.zapi-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }

.zapi-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
}
.zapi-field input,
.zapi-field select {
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
}
.zapi-field select {
  appearance: none;
  background-image:
    linear-gradient(45deg, transparent 50%, var(--muted) 50%),
    linear-gradient(135deg, var(--muted) 50%, transparent 50%);
  background-position: calc(100% - 16px) 18px, calc(100% - 11px) 18px;
  background-size: 5px 5px, 5px 5px;
  background-repeat: no-repeat;
}
.zapi-fields { display: flex; flex-direction: column; gap: 9px; }
.zapi-secure { margin: 0; font-size: 10px; color: var(--muted); }

.zapi-pay-btn,
.zapi-reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
}
.zapi-pay-btn {
  width: 100%;
  height: 46px;
  border-radius: 12px;
  background: var(--accent);
  color: #fff;
  font-size: 13px;
  box-shadow: 0 14px 26px -18px rgba(67, 56, 202, 0.8);
  transition: transform 0.16s ease, opacity 0.16s ease;
}
.zapi-pay-btn:hover:not(:disabled) { transform: translateY(-1px); }
.zapi-pay-btn:disabled { opacity: 0.55; cursor: default; }

.zapi-status,
.pay-status {
  margin: 0;
  font-size: 0;
}
.zapi-status:empty,
.pay-status:empty { display: none; }

html.zapi-stage-open,
html.zapi-stage-open body { overflow: hidden; }

.zapi-stage {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  overflow-y: auto;
  padding: 26px 20px 32px;
  background: var(--surface);
  animation: zapi-stage-in 0.2s ease both;
}
.zapi-stage-processing {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  margin: auto;
  text-align: center;
  animation: zapi-result-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.zapi-stage-visual {
  position: relative;
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  margin-bottom: 8px;
}
.zapi-stage-logo-tile {
  display: grid;
  place-items: center;
  width: 40px;
  height: 32px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  box-shadow: 0 8px 20px -12px rgba(23, 24, 34, 0.35);
}
.zapi-stage-logo-tile img {
  display: block;
  width: 100%;
  height: 100%;
  padding: 3px 4px;
  box-sizing: border-box;
  object-fit: contain;
}
.zapi-stage-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--accent) 16%, transparent);
  border-top-color: var(--accent);
  border-right-color: color-mix(in srgb, var(--accent) 55%, transparent);
  animation: zapi-spin 0.85s linear infinite;
}
.zapi-stage-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--ink);
}
.zapi-stage-text {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}
.zapi-stage-track {
  display: block;
  width: min(184px, 72%);
  height: 3px;
  margin-top: 9px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ink) 7%, transparent);
}
.zapi-stage-track span {
  display: block;
  width: 42%;
  height: 100%;
  border-radius: inherit;
  background: var(--accent);
  animation: zapi-track 0.9s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
.zapi-stage-amount {
  margin-top: 3px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.zapi-stage-result {
  --res-tone: #1d7a48;
  --res-soft: #edf8f1;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 340px;
  margin: auto;
  text-align: center;
  animation: zapi-result-in 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.zapi-stage-result[data-tone="danger"] {
  --res-tone: #b42318;
  --res-soft: #fdf1f0;
}
.zapi-stage-result[data-tone="neutral"] {
  --res-tone: #5b6070;
  --res-soft: #f1f1f5;
}
.zapi-stage-result-visual {
  display: grid;
  place-items: center;
  margin-bottom: 12px;
}
.zapi-stage-result-icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--res-soft);
  color: var(--res-tone);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--res-tone) 18%, transparent);
  animation: zapi-icon-pop 0.38s 0.04s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.zapi-stage-result-icon svg {
  width: 26px;
  height: 26px;
  stroke: currentColor;
  stroke-width: 2.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.zapi-stage-result .zapi-stage-draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: zapi-draw 0.4s 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.zapi-stage-result-title {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.2;
  color: var(--ink);
}
.zapi-stage-result-amount {
  margin-top: 4px;
  font-size: 32px;
  font-weight: 600;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  color: var(--ink);
}
.zapi-stage-result-note {
  margin: 9px 0 0;
  max-width: 280px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  text-wrap: pretty;
}
.zapi-stage-receipt {
  width: 100%;
  margin: 18px 0 0;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  text-align: left;
}
.zapi-stage-receipt > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
}
.zapi-stage-receipt > div + div {
  border-top: 1px solid var(--line);
}
.zapi-stage-receipt dt {
  margin: 0;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--muted);
}
.zapi-stage-receipt dd {
  margin: 0;
  min-width: 0;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ink);
  text-align: right;
  overflow-wrap: anywhere;
}
.zapi-stage-receipt dd code {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 500;
}
.zapi-stage-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--res-tone);
}
.zapi-stage-pill::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.zapi-stage-result[data-tone="ok"] .zapi-stage-pill {
  color: #1d7a48;
}
.zapi-stage-meta {
  margin: 12px 0 0;
  font-size: 10px;
  color: var(--muted);
}
@keyframes zapi-stage-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes zapi-result-in {
  from { opacity: 0; transform: translateY(8px) scale(0.99); filter: blur(2px); }
  to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}
@keyframes zapi-icon-pop {
  0% { opacity: 0; transform: scale(0.6); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes zapi-draw {
  to { stroke-dashoffset: 0; }
}
@keyframes zapi-spin {
  to { transform: rotate(360deg); }
}
@keyframes zapi-track {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(260%); }
}
}
}
.zapi-reset {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  color: var(--ink);
  font-size: 10px;
}
@keyframes test-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}

.foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 14px;
  padding: 0 2px;
  font-size: 9.5px;
  color: var(--muted);
}
.foot-mark {
  display: block;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  object-fit: cover;
}`,
      js: `// Mount Zapi's hosted checkout into your container.
ZapiCheckout.mount("#zapi-checkout", {
  checkoutUrl: ${safeUrlLiteral},
});

// Edit the HTML and CSS on the left — the preview updates live.`,
    };
  }

  return {
    html: `<main class="pay">
  <header class="pay-nav">
    <span class="pay-brand">
      <img class="mark" src="/logo.svg" alt="">
      ${safeMerchant}
    </span>
    <span class="pay-tag"><i class="pay-tag-dot" aria-hidden="true"></i>Test mode</span>
  </header>

  <section class="pay-card">
    ${cardDescMarkup}
    <h1>${safeAmount}</h1>

    <div class="pay-method">
      <span class="pay-method-label">Pay with</span>
      <span class="pay-method-chip">
        <img class="pay-method-logo" src="${safeRailLogo}" alt="">
        <strong>${safeRailName}</strong>
      </span>
    </div>

    <!-- Zapi.elements mounts the payment fields here. -->
    <div id="payment-form"></div>

    <button id="zapi-pay" data-zapi-pay class="pay-btn" type="button">
      Pay ${safeAmount}
    </button>
    <div data-zapi-status class="pay-status" data-tone="preview"></div>
  </section>

  <p class="pay-foot">
    <img class="foot-mark" src="/logo.svg" alt="">
    <span>Powered by Zapi</span>
    <span class="foot-sep" aria-hidden="true">·</span>
    <span>Secure checkout</span>
  </p>
</main>`,
    css: `:root {
  --ink: #171822;
  --muted: #6b6f80;
  --line: #e7e7ef;
  --surface: #ffffff;
  --canvas: #f6f5f1;
  --accent: #4338ca;
  --radius: 12px;
}

* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  padding: 22px 18px;
  display: grid;
  place-items: center;
  background: var(--canvas);
  color: var(--ink);
  font-family: "Outfit", ui-sans-serif, system-ui, sans-serif;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

.pay { width: min(390px, 100%); }

.pay-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  padding: 0 2px;
}
.pay-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 600;
}
.mark {
  display: block;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}
.pay-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}
.pay-tag-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #22a35a;
  animation: test-blink 1.6s ease-in-out infinite;
}
.pay-desc {
  margin: 0;
  font-size: 10.5px;
  color: var(--muted);
}

.pay-card {
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow:
    0 1px 2px rgba(23, 24, 34, 0.04),
    0 28px 50px -36px rgba(23, 24, 34, 0.4);
}
.pay-card h1 {
  margin: 6px 0 0;
  font-size: 26px;
  line-height: 1.1;
  font-weight: 600;
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
}
#payment-form { margin-top: 12px; }

.pay-method {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
  padding: 8px 9px 8px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: color-mix(in srgb, var(--accent) 4%, var(--surface));
}
.pay-method-label {
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.pay-method-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 9px 4px 6px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
  box-shadow: 0 1px 2px rgba(23, 24, 34, 0.05);
}
.pay-method-logo {
  display: block;
  width: 38px;
  height: 22px;
  object-fit: contain;
}
.pay-method-chip strong {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink);
}

.pay-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 46px;
  margin-top: 14px;
  border: 0;
  border-radius: 12px;
  background: var(--accent);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 14px 26px -18px rgba(67, 56, 202, 0.85);
  transition: transform 0.16s ease, opacity 0.16s ease;
}
.pay-btn:hover:not(:disabled) { transform: translateY(-1px); }
.pay-btn:disabled { opacity: 0.55; cursor: default; }

.zapi-status,
.pay-status {
  margin: 0;
  font-size: 0;
}
.zapi-status:empty,
.pay-status:empty { display: none; }

html.zapi-stage-open,
html.zapi-stage-open body { overflow: hidden; }

.zapi-stage {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  overflow-y: auto;
  padding: 26px 20px 32px;
  background: var(--surface);
  animation: zapi-stage-in 0.2s ease both;
}
.zapi-stage-processing {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  margin: auto;
  text-align: center;
  animation: zapi-result-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.zapi-stage-visual {
  position: relative;
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  margin-bottom: 8px;
}
.zapi-stage-logo-tile {
  display: grid;
  place-items: center;
  width: 40px;
  height: 32px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  box-shadow: 0 8px 20px -12px rgba(23, 24, 34, 0.35);
}
.zapi-stage-logo-tile img {
  display: block;
  width: 100%;
  height: 100%;
  padding: 3px 4px;
  box-sizing: border-box;
  object-fit: contain;
}
.zapi-stage-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--accent) 16%, transparent);
  border-top-color: var(--accent);
  border-right-color: color-mix(in srgb, var(--accent) 55%, transparent);
  animation: zapi-spin 0.85s linear infinite;
}
.zapi-stage-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--ink);
}
.zapi-stage-text {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}
.zapi-stage-track {
  display: block;
  width: min(184px, 72%);
  height: 3px;
  margin-top: 9px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ink) 7%, transparent);
}
.zapi-stage-track span {
  display: block;
  width: 42%;
  height: 100%;
  border-radius: inherit;
  background: var(--accent);
  animation: zapi-track 0.9s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
.zapi-stage-amount {
  margin-top: 3px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.zapi-stage-result {
  --res-tone: #1d7a48;
  --res-soft: #edf8f1;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 340px;
  margin: auto;
  text-align: center;
  animation: zapi-result-in 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.zapi-stage-result[data-tone="danger"] {
  --res-tone: #b42318;
  --res-soft: #fdf1f0;
}
.zapi-stage-result[data-tone="neutral"] {
  --res-tone: #5b6070;
  --res-soft: #f1f1f5;
}
.zapi-stage-result-visual {
  display: grid;
  place-items: center;
  margin-bottom: 12px;
}
.zapi-stage-result-icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--res-soft);
  color: var(--res-tone);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--res-tone) 18%, transparent);
  animation: zapi-icon-pop 0.38s 0.04s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.zapi-stage-result-icon svg {
  width: 26px;
  height: 26px;
  stroke: currentColor;
  stroke-width: 2.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.zapi-stage-result .zapi-stage-draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: zapi-draw 0.4s 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.zapi-stage-result-title {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.2;
  color: var(--ink);
}
.zapi-stage-result-amount {
  margin-top: 4px;
  font-size: 32px;
  font-weight: 600;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  color: var(--ink);
}
.zapi-stage-result-note {
  margin: 9px 0 0;
  max-width: 280px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  text-wrap: pretty;
}
.zapi-stage-receipt {
  width: 100%;
  margin: 18px 0 0;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  text-align: left;
}
.zapi-stage-receipt > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
}
.zapi-stage-receipt > div + div {
  border-top: 1px solid var(--line);
}
.zapi-stage-receipt dt {
  margin: 0;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--muted);
}
.zapi-stage-receipt dd {
  margin: 0;
  min-width: 0;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ink);
  text-align: right;
  overflow-wrap: anywhere;
}
.zapi-stage-receipt dd code {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 500;
}
.zapi-stage-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--res-tone);
}
.zapi-stage-pill::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.zapi-stage-result[data-tone="ok"] .zapi-stage-pill {
  color: #1d7a48;
}
.zapi-stage-meta {
  margin: 12px 0 0;
  font-size: 10px;
  color: var(--muted);
}
@keyframes zapi-stage-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes zapi-result-in {
  from { opacity: 0; transform: translateY(8px) scale(0.99); filter: blur(2px); }
  to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}
@keyframes zapi-icon-pop {
  0% { opacity: 0; transform: scale(0.6); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes zapi-draw {
  to { stroke-dashoffset: 0; }
}
@keyframes zapi-spin {
  to { transform: rotate(360deg); }
}
@keyframes zapi-track {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(260%); }
}
}
}

/* Rendered by Zapi.elements.create(...).mount(...) — edit freely. */
.zapi-rail-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 14px;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
}
.zapi-rails {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.zapi-rail {
  position: relative;
  display: grid;
  place-items: center;
  height: 38px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  cursor: pointer;
}
.zapi-rail img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  padding: 4px 6px;
  box-sizing: border-box;
  object-fit: contain;
}
.zapi-rail.is-active {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, var(--surface));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent);
}
.zapi-rail.is-active::after {
  content: "";
  position: absolute;
  top: 3px;
  right: 3px;
  z-index: 2;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 1.2px var(--surface);
}
.zapi-rail.is-active::before {
  content: "";
  position: absolute;
  top: 6.5px;
  right: 6px;
  z-index: 3;
  width: 4.5px;
  height: 2px;
  border-left: 1.3px solid #fff;
  border-bottom: 1.3px solid #fff;
  transform: rotate(-45deg);
}
.zapi-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
.zapi-fields { display: flex; flex-direction: column; gap: 9px; }
.zapi-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
}
.zapi-field input {
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fbfbfd;
  color: var(--ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
}
.zapi-secure { margin: 8px 0 0; font-size: 10px; color: var(--muted); }
.zapi-reset {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  color: var(--ink);
  font: inherit;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}
@keyframes test-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}

.pay-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 12px 0 0;
  font-size: 9.5px;
  color: var(--muted);
}
.foot-mark {
  display: block;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  object-fit: cover;
}`,
    js: `// Create and mount the Zapi Element, then handle the result.
const checkout = Zapi.elements.create("payment", {
  checkoutUrl: ${safeUrlLiteral},
});
checkout.mount("#payment-form");

// Style every field and button with your own CSS.`,
  };
}

let cachedStudioFontCss: string | null = null;

function studioFontFaces(): string {
  if (typeof document === "undefined") return "";
  if (cachedStudioFontCss !== null) return cachedStudioFontCss;
  const faces: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(rules)) {
      if (
        typeof CSSFontFaceRule === "undefined" ||
        !(rule instanceof CSSFontFaceRule)
      ) {
        continue;
      }
      const family = rule.style
        .getPropertyValue("font-family")
        .replace(/["']/g, "")
        .trim();
      if (!/^(Outfit|JetBrains Mono)( Fallback)?$/.test(family)) continue;
      let css = rule.cssText;
      const base = sheet.href || document.baseURI;
      css = css.replace(
        /url\((["']?)([^"')]+)\1\)/g,
        (match: string, _quote: string, url: string) => {
          try {
            return `url("${new URL(url, base).href}")`;
          } catch {
            return match;
          }
        }
      );
      faces.push(css);
    }
  }
  cachedStudioFontCss = faces.join("\n");
  return cachedStudioFontCss;
}

function buildStudioDoc(
  files: StudioFiles,
  shim: string,
  fontCss = ""
): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style id="zapi-studio-fonts">${fontCss.replace(/<\/style/gi, "<\\/style")}</style>
<style id="zapi-studio-style">${files.css.replace(/<\/style/gi, "<\\/style")}</style>
</head>
<body>
${files.html}
<script>${escapeCodeForHtml(shim)}</script>
<script>${escapeCodeForHtml(files.js)}</script>
</body>
</html>`;
}

export function CheckoutCodeStudio({
  kind,
  checkoutUrl,
  amountSantim,
  description = "Everyday essentials",
  reference = "order_1042",
  merchantName = "Addis Market",
  railId = "telebirr",
  launched,
  status,
  outcome,
  onPrompt,
  onSelectRail,
  draft,
  onDraftChange,
  className = "",
}: {
  kind: "inline" | "custom";
  checkoutUrl: string;
  amountSantim: number;
  description?: string;
  reference?: string;
  merchantName?: string;
  /** Payer-selected rail (or the rail picked on custom checkout creation). */
  railId?: RailId;
  launched: boolean;
  status: CheckoutStatus;
  outcome?: OutcomeId;
  onPrompt?: () => void;
  onSelectRail?: (rail: RailId) => void;
  draft?: StudioDraft;
  onDraftChange?: (draft: StudioDraft) => void;
  className?: string;
}) {
  const amountLabel = formatAmount(amountSantim);
  const makeDefaults = () =>
    studioDefaults(kind, {
      checkoutUrl,
      amountLabel,
      description,
      reference,
      merchantName,
      railId,
    });
  const [tab, setTab] = useState<StudioTab>(() => draft?.tab ?? "html");
  const [previewKey, setPreviewKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);
  const [files, setFiles] = useState<StudioFiles>(
    () => draft?.files ?? makeDefaults()
  );
  const [docFiles, setDocFiles] = useState<StudioFiles>(files);
  const [fontCss, setFontCss] = useState("");
  const [shimDoc] = useState(() =>
    buildStudioShim({
      amountLabel,
      description,
      reference,
      merchantName,
      railId,
    })
  );
  const filesRef = useRef(files);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLPreElement | null>(null);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      if (!cancelled) setFontCss(studioFontFaces());
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  const srcDoc = useMemo(
    () => buildStudioDoc(docFiles, shimDoc, fontCss),
    [docFiles, shimDoc, fontCss]
  );

  const activeOutcome = outcome ?? "success";
  const studioRail = RAIL_MAP[railId] ?? RAILS[0];
  const failure = failureForOutcome(activeOutcome);
  const resultTone =
    status === "succeeded" ? "ok" : status === "failed" ? "danger" : "neutral";
  const resultTitle =
    status === "succeeded"
      ? "Payment successful"
      : status === "failed"
        ? activeOutcome === "timed_out"
          ? "Payment expired"
          : activeOutcome === "provider_unavailable"
            ? "Payment unavailable"
            : activeOutcome === "invalid_pin"
              ? "Payment declined"
              : "Payment failed"
        : status === "cancelled"
          ? "Payment cancelled"
          : "";
  const resultSummary =
    status === "succeeded"
      ? `Payment completed with ${studioRail.name}.`
      : status === "failed"
        ? (failure.message ?? "The payment did not go through.")
        : status === "cancelled"
          ? "Nothing was charged. The Payer closed checkout."
          : "";
  const resultStatusLabel =
    status === "succeeded"
      ? "Paid in full"
      : status === "failed"
        ? "Failed"
        : status === "cancelled"
          ? "Cancelled"
          : "";
  const resultReason =
    status === "succeeded"
      ? ""
      : status === "failed"
        ? outcome
          ? outcomeLabelForRail(activeOutcome, studioRail)
          : "Payment failed"
        : status === "cancelled"
          ? "Payer cancelled"
          : "";
  const message =
    status === "succeeded"
      ? activeOutcome === "dropped_after_pin"
        ? "Payment succeeded — the webhook still delivered payment.success."
        : "Payment successful."
      : status === "failed"
        ? activeOutcome === "timed_out"
          ? "Payment timed out."
          : failure.code
            ? `Payment failed · ${failure.code}`
            : "Payment failed."
        : status === "cancelled"
          ? "Payment cancelled — nothing was charged."
          : undefined;
  const targetStatus = launched
    ? status === "idle"
      ? "idle"
      : status
    : "preview";
  const failureCode = failure.code;
  const failureMessage = failure.message;

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        source: "zapi-parent",
        status: targetStatus,
        outcome: activeOutcome,
        failureCode,
        failureMessage,
        message,
        railId,
        resultTone,
        resultTitle,
        resultSummary,
        resultStatusLabel,
        resultReason,
      },
      "*"
    );
  }, [
    targetStatus,
    activeOutcome,
    failureCode,
    failureMessage,
    message,
    railId,
    resultTone,
    resultTitle,
    resultSummary,
    resultStatusLabel,
    resultReason,
    srcDoc,
    previewKey,
  ]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (
        !iframeRef.current ||
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }
      const data = event.data as
        | { source?: string; type?: string; railId?: RailId; message?: string }
        | null
        | undefined;
      if (!data || data.source !== "zapi-preview") return;
      if (data.type === "pay") onPrompt?.();
      else if (data.type === "rail" && data.railId) onSelectRail?.(data.railId);
      else if (data.type === "escape") setExpanded(false);
      else if (data.type === "error") {
        setRuntimeError(data.message || "Preview script error.");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onPrompt, onSelectRail]);

  useEffect(
    () => () => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
    },
    []
  );

  function applyStyleToPreview(css: string) {
    iframeRef.current?.contentWindow?.postMessage(
      { source: "zapi-parent", type: "style", css },
      "*"
    );
  }

  function scheduleDocCommit() {
    if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
    setRuntimeError(null);
    commitTimerRef.current = setTimeout(() => {
      commitTimerRef.current = null;
      const latest = filesRef.current;
      setDocFiles({ ...latest });
    }, 260);
  }

  function updateCode(nextValue: string) {
    const nextFiles = { ...filesRef.current, [tab]: nextValue };
    filesRef.current = nextFiles;
    setFiles(nextFiles);
    onDraftChange?.({ files: nextFiles, tab });
    if (tab === "css") {
      applyStyleToPreview(nextValue);
    } else {
      scheduleDocCommit();
    }
  }

  function resetCode() {
    if (commitTimerRef.current) {
      clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    const defaults = makeDefaults();
    filesRef.current = defaults;
    setFiles(defaults);
    setDocFiles(defaults);
    setRuntimeError(null);
    setTab("html");
    onDraftChange?.({ files: defaults, tab: "html" });
    setPreviewKey((value) => value + 1);
  }

  const tabs: Array<{ id: StudioTab; label: string }> = [
    { id: "html", label: "HTML" },
    { id: "css", label: "CSS" },
    { id: "js", label: "JS" },
  ];

  function pushStateToPreview() {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { source: "zapi-parent", status: targetStatus, message, railId },
      "*"
    );
  }

  const activeCode = files[tab];
  const highlightedCode = useMemo(
    () => highlightStudioCode(activeCode, tab),
    [activeCode, tab]
  );
  const lineNumbers = useMemo(
    () =>
      `${Array.from({ length: activeCode.split("\n").length }, (_, index) => index + 1).join("\n")}\n`,
    [activeCode]
  );

  function syncEditorScroll(element: HTMLTextAreaElement) {
    const { scrollTop, scrollLeft } = element;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = scrollTop;
      highlightRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = scrollTop;
  }

  function selectTab(nextTab: StudioTab) {
    setTab(nextTab);
    onDraftChange?.({ files: filesRef.current, tab: nextTab });
  }

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.scrollTop = 0;
      editorRef.current.scrollLeft = 0;
    }
    if (highlightRef.current) {
      highlightRef.current.scrollTop = 0;
      highlightRef.current.scrollLeft = 0;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = 0;
  }, [tab, previewKey]);

  function restoreEditorSelection(start: number, end = start) {
    requestAnimationFrame(() => {
      const element = editorRef.current;
      if (!element) return;
      element.focus();
      element.setSelectionRange(start, end);
    });
  }

  function toggleLineComment() {
    const element = editorRef.current;
    if (!element) return;
    const value = activeCode;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const probeEnd = end > start && value[end - 1] === "\n" ? end - 1 : end;
    const newline = value.indexOf("\n", probeEnd);
    const lineEnd = newline === -1 ? value.length : newline;
    const block = value.slice(lineStart, lineEnd);
    const lines = block.split("\n");
    const nonEmpty = lines.filter((line) => line.trim().length > 0);
    const allCommented =
      nonEmpty.length > 0 && nonEmpty.every((line) => /^\s*\/\//.test(line));
    const singleLine = lines.length === 1;
    const nextLines = lines.map((line) => {
      if (allCommented) {
        return /^\s*\/\//.test(line)
          ? line.replace(/^(\s*)\/\/ ?/, "$1")
          : line;
      }
      if (line.trim().length === 0 && !singleLine) return line;
      const indent = /^\s*/.exec(line)?.[0].length ?? 0;
      return line.slice(0, indent) + "// " + line.slice(indent);
    });
    const mapOffset = (offset: number) => {
      const relative = Math.max(0, Math.min(block.length, offset - lineStart));
      let oldCursor = 0;
      let newCursor = 0;
      for (let index = 0; index < lines.length; index += 1) {
        const oldLine = lines[index];
        const newLine = nextLines[index];
        if (relative <= oldCursor + oldLine.length) {
          const column = relative - oldCursor;
          const indent = /^\s*/.exec(oldLine)?.[0].length ?? 0;
          let nextColumn = column;
          if (allCommented) {
            if (column > indent) {
              nextColumn = Math.max(
                indent,
                column - (oldLine.length - newLine.length)
              );
            }
          } else if (column >= indent) {
            nextColumn = column + (newLine.length - oldLine.length);
          }
          return (
            lineStart +
            newCursor +
            Math.max(0, Math.min(newLine.length, nextColumn))
          );
        }
        oldCursor += oldLine.length + 1;
        newCursor += newLine.length + 1;
      }
      return lineStart + newCursor;
    };
    const nextStart = mapOffset(start);
    const nextEnd = mapOffset(end);
    const next =
      value.slice(0, lineStart) + nextLines.join("\n") + value.slice(lineEnd);
    updateCode(next);
    restoreEditorSelection(nextStart, nextEnd);
  }

  function toggleBlockComment() {
    const element = editorRef.current;
    if (!element) return;
    const open = tab === "html" ? "<!--" : "/*";
    const close = tab === "html" ? "-->" : "*/";
    const value = activeCode;
    const start = element.selectionStart;
    const end = element.selectionEnd;

    if (start === end) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const newline = value.indexOf("\n", start);
      const lineEnd = newline === -1 ? value.length : newline;
      const line = value.slice(lineStart, lineEnd);
      const indent = /^\s*/.exec(line)?.[0] ?? "";
      const body = line.slice(indent.length);
      if (
        body.startsWith(open) &&
        body.trimEnd().endsWith(close) &&
        body.trimEnd().length >= open.length + close.length
      ) {
        const inner = body
          .slice(open.length, body.lastIndexOf(close))
          .replace(/^\s|\s$/g, "");
        const nextLine = indent + inner;
        const column = Math.max(
          indent.length,
          Math.min(nextLine.length, start - lineStart - open.length - 1)
        );
        updateCode(value.slice(0, lineStart) + nextLine + value.slice(lineEnd));
        restoreEditorSelection(lineStart + column);
        return;
      }
      if (body.trim().length === 0) {
        const nextLine = `${indent}${open}  ${close}`;
        updateCode(value.slice(0, lineStart) + nextLine + value.slice(lineEnd));
        restoreEditorSelection(lineStart + indent.length + open.length + 1);
        return;
      }
      const nextLine = `${indent}${open} ${body} ${close}`;
      const oldColumn = start - lineStart;
      const nextColumn = Math.min(
        nextLine.length,
        oldColumn >= indent.length ? oldColumn + open.length + 1 : oldColumn
      );
      updateCode(value.slice(0, lineStart) + nextLine + value.slice(lineEnd));
      restoreEditorSelection(lineStart + nextColumn);
      return;
    }

    const selected = value.slice(start, end);
    const before = [open, `${open} `, `${open}\n`];
    const after = [close, ` ${close}`, `\n${close}`];
    for (const prefix of before) {
      for (const suffix of after) {
        if (
          value.slice(start - prefix.length, start) === prefix &&
          value.slice(end, end + suffix.length) === suffix
        ) {
          const nextStart = start - prefix.length;
          const next =
            value.slice(0, nextStart) +
            selected +
            value.slice(end + suffix.length);
          updateCode(next);
          restoreEditorSelection(nextStart, nextStart + selected.length);
          return;
        }
      }
    }

    const trimmed = selected.trim();
    if (
      trimmed.startsWith(open) &&
      trimmed.endsWith(close) &&
      trimmed.length >= open.length + close.length
    ) {
      const leading = selected.indexOf(open);
      const trailing = selected.lastIndexOf(close);
      const inner = selected
        .slice(leading + open.length, trailing)
        .replace(/^\s|\s$/g, "");
      const nextStart = start + leading;
      const next =
        value.slice(0, nextStart) +
        inner +
        value.slice(end - (selected.length - trailing - close.length));
      updateCode(next);
      restoreEditorSelection(nextStart, nextStart + inner.length);
      return;
    }

    const multiline = selected.includes("\n");
    const wrapped = multiline
      ? `${open}\n${selected}\n${close}`
      : `${open} ${selected} ${close}`;
    const nextStart = start + open.length + 1;
    const next = value.slice(0, start) + wrapped + value.slice(end);
    updateCode(next);
    restoreEditorSelection(nextStart, nextStart + selected.length);
  }

  function toggleComment(blockOnly = false) {
    if (tab === "js" && !blockOnly) {
      toggleLineComment();
    } else {
      toggleBlockComment();
    }
  }

  function handleEditorKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    const modifier = event.ctrlKey || event.metaKey;
    if (
      modifier &&
      !event.altKey &&
      !event.shiftKey &&
      (event.key === "/" || event.code === "Slash")
    ) {
      event.preventDefault();
      toggleComment();
      return;
    }
    if (
      event.shiftKey &&
      event.altKey &&
      (event.code === "KeyA" || event.key.toLowerCase() === "a")
    ) {
      event.preventDefault();
      toggleComment(true);
      return;
    }
    if (event.key !== "Tab") return;
    event.preventDefault();
    const element = event.currentTarget;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const value = activeCode;
    const shift = event.shiftKey;

    if (!shift && start === end) {
      const next = value.slice(0, start) + "  " + value.slice(end);
      updateCode(next);
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.selectionStart = start + 2;
          editorRef.current.selectionEnd = start + 2;
        }
      });
      return;
    }

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const probeEnd = end > start && value[end - 1] === "\n" ? end - 1 : end;
    const nextNewline = value.indexOf("\n", probeEnd);
    const lineEnd = nextNewline === -1 ? value.length : nextNewline;
    const lines = value.slice(lineStart, lineEnd).split("\n");

    if (!shift) {
      const nextBlock = lines.map((line) => "  " + line).join("\n");
      const next = value.slice(0, lineStart) + nextBlock + value.slice(lineEnd);
      updateCode(next);
      const nextStart = start + 2;
      const nextEnd = end + 2 * lines.length;
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.selectionStart = nextStart;
          editorRef.current.selectionEnd = nextEnd;
        }
      });
      return;
    }

    let firstRemoved = 0;
    let totalRemoved = 0;
    const dedented = lines.map((line, index) => {
      const match = /^( {1,2}|\t)/.exec(line);
      const removed = match ? match[0].length : 0;
      if (index === 0) firstRemoved = removed;
      totalRemoved += removed;
      return line.slice(removed);
    });
    if (totalRemoved === 0) return;
    const next =
      value.slice(0, lineStart) + dedented.join("\n") + value.slice(lineEnd);
    updateCode(next);
    const nextStart = Math.max(lineStart, start - firstRemoved);
    const nextEnd =
      start === end ? nextStart : Math.max(lineStart, end - totalRemoved);
    requestAnimationFrame(() => {
      if (editorRef.current) {
        editorRef.current.selectionStart = nextStart;
        editorRef.current.selectionEnd = nextEnd;
      }
    });
  }

  return (
    <div
      className={`ds-studio ${expanded ? "is-preview-expanded" : ""} ${className}`}
    >
      <div className="ds-studio-editor">
        <div className="ds-studio-bar">
          <span className="ds-studio-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div
            className="ds-studio-tabs"
            role="tablist"
            aria-label="Code files"
          >
            {tabs.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={tab === entry.id}
                className={`ds-studio-tab ${tab === entry.id ? "is-active" : ""}`}
                onClick={() => selectTab(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <div className="ds-studio-actions">
            <button
              type="button"
              className="ds-studio-reset ds-studio-icon-only"
              onClick={resetCode}
              title="Reset example code"
              aria-label="Reset example code"
            >
              <RotateCcw size={12} aria-hidden="true" />
            </button>
            <CopyButton
              value={() => files[tab]}
              iconOnly
              title={`Copy ${tab.toUpperCase()} code`}
              label={`Copy ${tab.toUpperCase()} code`}
            />
          </div>
        </div>
        <div className="ds-studio-code-shell">
          <pre className="ds-studio-gutter" aria-hidden="true" ref={gutterRef}>
            {lineNumbers}
          </pre>
          <div className="ds-studio-code-pane">
            <pre
              className="ds-studio-highlight"
              aria-hidden="true"
              ref={highlightRef}
              dangerouslySetInnerHTML={{ __html: highlightedCode + "\n" }}
            />
            <textarea
              key={`${tab}-${previewKey}`}
              ref={editorRef}
              className="ds-studio-code"
              aria-label={`${tab.toUpperCase()} code editor`}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              value={files[tab]}
              onScroll={(event) => syncEditorScroll(event.currentTarget)}
              onKeyDown={handleEditorKeyDown}
              onChange={(event) => updateCode(event.target.value)}
            />
          </div>
        </div>
        {runtimeError ? (
          <div className="ds-studio-error" role="status">
            <span>Preview error</span>
            <code>{runtimeError}</code>
          </div>
        ) : (
          <div className="ds-studio-hint">
            <span className="ds-studio-live-dot" aria-hidden="true" />
            Edit the code — CSS updates instantly, HTML and JS rerun live.
          </div>
        )}
      </div>

      <div className="ds-studio-preview">
        <div className={`ds-studio-preview-bar ${expanded ? "is-tab" : ""}`}>
          {expanded ? (
            <>
              <span className="ds-preview-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <div className="ds-preview-url">
                <LockKeyhole size={10} aria-hidden="true" />
                <span>{checkoutUrl}</span>
              </div>
              <button
                type="button"
                className="ds-preview-expand-btn"
                onClick={() => setExpanded((value) => !value)}
                aria-label="Close expanded preview"
                title="Close expanded preview"
              >
                <Minimize2 size={12} aria-hidden="true" />
                <span>Close</span>
              </button>
            </>
          ) : (
            <>
              <span className="ds-studio-preview-title">Live preview</span>
              <div className="ds-studio-preview-actions">
                <span className="ds-preview-tag">
                  {launched ? "Interactive" : "Preview"}
                </span>
                <button
                  type="button"
                  className="ds-preview-expand-btn"
                  onClick={() => setExpanded((value) => !value)}
                  aria-label="Expand preview"
                  title="Expand preview"
                >
                  <Maximize2 size={12} aria-hidden="true" />
                  <span>Expand</span>
                </button>
              </div>
            </>
          )}
        </div>
        <div className="ds-studio-frame">
          <iframe
            key={previewKey}
            ref={iframeRef}
            title={
              kind === "inline"
                ? "Inline checkout preview"
                : "Custom checkout preview"
            }
            sandbox="allow-scripts allow-same-origin"
            srcDoc={srcDoc}
            onLoad={pushStateToPreview}
          />
        </div>
      </div>

      {expanded && (
        <button
          type="button"
          className="ds-preview-backdrop"
          aria-label="Close expanded preview"
          onClick={() => setExpanded(false)}
        />
      )}
    </div>
  );
}

export function MerchantBadge({ name }: { name: string }) {
  void name;
  return (
    <span className="co-merchant-tile has-zapi">
      <ZapiLogo className="co-merchant-logo is-zapi" />
    </span>
  );
}

export function SwatchPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div
      className="ds-swatches"
      role="group"
      aria-label="Checkout accent color"
    >
      {ACCENT_SWATCHES.map((swatch) => (
        <button
          key={swatch.id}
          type="button"
          className={`ds-swatch ${value === swatch.hex ? "is-active" : ""}`}
          style={{ "--swatch": swatch.hex } as CSSProperties}
          onClick={() => onChange(swatch.hex)}
          aria-label={swatch.label}
          aria-pressed={value === swatch.hex}
          title={swatch.label}
        />
      ))}
    </div>
  );
}

export function useHmacDigest(secret: string, message: string) {
  const [digest, setDigest] = useState("");
  useEffect(() => {
    let active = true;
    hmacHex(secret, message)
      .then((value) => {
        if (active) setDigest(value);
      })
      .catch(() => {
        if (active) setDigest("");
      });
    return () => {
      active = false;
    };
  }, [message, secret]);
  return digest;
}

export function buildOutcomeCheckoutStatus(outcome: OutcomeId): CheckoutStatus {
  const status = statusForOutcome(outcome);
  if (status === "succeeded") return "succeeded";
  if (status === "failed") return "failed";
  if (status === "cancelled") return "cancelled";
  return "processing";
}

export function outcomeRailCopy(outcome: OutcomeId, rail: Rail): string {
  return outcomeDescriptionForRail(outcome, rail);
}

export function outcomeRailLabel(outcome: OutcomeId, rail: Rail): string {
  return outcomeLabelForRail(outcome, rail);
}

export function railById(id: RailId): Rail {
  return RAIL_MAP[id];
}
