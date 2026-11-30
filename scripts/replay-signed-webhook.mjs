#!/usr/bin/env node
/**
 * Zero-dependency WhatsApp Cloud API Webhook Replay & Stress-Test CLI (Node >= 20)
 * - Injects real WABA ID & Phone Number ID into a standard Cloud API webhook payload
 * - Signs raw UTF-8 body with exact Meta X-Hub-Signature-256 (HMAC-SHA256)
 * - Supports --burst (3 rapid messages) and --duplicate (idempotency retry test)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FIXTURE = path.resolve(__dirname, "../fixtures/sample-inbound-text.json");

const args = process.argv.slice(2);
function flag(name, fallback = null) {
  const idx = args.indexOf(name);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

const targetUrl = flag("--url");
const wabaId = flag("--waba-id", "123456789012345");
const phoneId = flag("--phone-id", "987654321098765");
const fromWaId = flag("--from", "971500000123");
const textBody = flag("--text", "Hi, what is the price and do you have slots tomorrow evening?");
const fixturePath = flag("--fixture", DEFAULT_FIXTURE);
const isBurst = args.includes("--burst");
const isDuplicate = args.includes("--duplicate");
const dryRun = args.includes("--dry-run");
const appSecret = process.env.META_APP_SECRET || "";

if (!targetUrl && !dryRun) {
  console.error("Usage: META_APP_SECRET=... node scripts/replay-signed-webhook.mjs --url <https://...> [--waba-id ...] [--phone-id ...] [--text ...] [--burst] [--duplicate] [--dry-run]");
  process.exit(1);
}

const baseFixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));

function buildPayload(messageId, bodyText) {
  const payload = structuredClone(baseFixture);
  payload.entry[0].id = wabaId;
  const val = payload.entry[0].changes[0].value;
  val.metadata.phone_number_id = phoneId;
  val.contacts[0].wa_id = fromWaId;
  val.messages[0].from = fromWaId;
  val.messages[0].id = messageId;
  val.messages[0].timestamp = String(Math.floor(Date.now() / 1000));
  val.messages[0].text.body = bodyText;
  return payload;
}

function sign(rawUtf8) {
  if (!appSecret) return null;
  const hex = crypto.createHmac("sha256", appSecret).update(rawUtf8, "utf8").digest("hex");
  return `sha256=${hex}`;
}

async function sendOne(label, payload) {
  const raw = JSON.stringify(payload);
  const sig = sign(raw);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    ...(sig ? { "X-Hub-Signature-256": sig } : {})
  };
  if (dryRun) {
    console.log(JSON.stringify({ label, headers, payload }, null, 2));
    return;
  }
  const t0 = Date.now();
  const res = await fetch(targetUrl, { method: "POST", headers, body: raw, signal: AbortSignal.timeout(15000) });
  const respText = await res.text();
  console.log(`[${label}] HTTP ${res.status} (${Date.now() - t0}ms) msgId=${payload.entry[0].changes[0].value.messages[0].id} body=${respText.slice(0, 160)}`);
}

async function main() {
  if (!appSecret) {
    console.warn("Warning: META_APP_SECRET not set; sending without X-Hub-Signature-256 header.");
  }
  const baseId = `wamid.HBgM${crypto.randomBytes(12).toString("hex")}`;
  if (isBurst) {
    const bubbles = ["Hi", "saw your ad on Instagram", "how much is package B and are you open Sunday?"];
    for (let i = 0; i < bubbles.length; i++) {
      await sendOne(`burst-${i + 1}`, buildPayload(`${baseId}_${i + 1}`, bubbles[i]));
      if (i < bubbles.length - 1) await new Promise((r) => setTimeout(r, 800));
    }
    return;
  }
  if (isDuplicate) {
    const p = buildPayload(baseId, textBody);
    await sendOne("attempt-1", p);
    await sendOne("attempt-2-duplicate", p);
    return;
  }
  await sendOne("single", buildPayload(baseId, textBody));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
