# Meta 2026 & WhatsApp AI Pre-Launch Engineering Checklist

Use this checklist before putting any WhatsApp AI sales or booking agent in front of paying customers.

## 1. Transport & Number Hygiene
- [ ] **Production revenue numbers** run on the Official WhatsApp Business Cloud API (directly via Meta or an official BSP such as YCloud), never an unofficial wrapper.
- [ ] If testing **Evolution API** for a low-volume pilot: use an aged, established number with organic reply history, strictly avoid cold outbound blasts, enforce natural reply pacing, and maintain a clean migration plan to Official Cloud API before scaling ad spend.
- [ ] Never promise clients that any unofficial API configuration is "100% ban-proof."

## 2. Webhook Reliability & Security
- [ ] Verify `X-Hub-Signature-256` against the **raw UTF-8 request body** using constant-time comparison before parsing JSON.
- [ ] Return HTTP `200` fast (< 2s) and process LLM inference asynchronously so Meta does not flood your endpoint with retries.
- [ ] Persist processed `messages[0].id` keys (TTL ≥ 48h) to guarantee idempotency on duplicate webhook deliveries.

## 3. Conversation Cognition & Human Handover
- [ ] Implement a per-`wa_id` **3–6 second debounce buffer** to coalesce rapid multi-bubble buyer messages into a single coherent turn.
- [ ] Detect outbound human replies (from mobile or shared inbox) and immediately pause AI automation on that thread until explicitly resumed.
- [ ] Handle voice notes, uncaptioned images, stickers, and location pins gracefully (transcribe or acknowledge cleanly instead of failing).
- [ ] Enforce hard factual guardrails on pricing, currencies, supported channels, refund terms, and booking slots—never let an LLM invent discounts or unlaunched features.

## 4. Meta 24-Hour Window & Policy Boundaries
- [ ] Track the last inbound customer timestamp per contact; outside the 24-hour customer service window, permit only Meta-approved utility/marketing templates.
- [ ] Scope the agent strictly to domain-specific business tasks (sales qualification, FAQ, appointment booking, order/service support) rather than an open-ended general-purpose chatbot.
