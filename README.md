# ReceiptLens

Converts printed, handwritten, crumpled, and bilingual (English/Malayalam) bill photos into validated expense tables using strict JSON schemas and deterministic cashier math checks.

**Live Demo:** [receiptlens-eight.vercel.app](https://receiptlens-eight.vercel.app/). No sign-up required. Includes five pre-loaded sample bills for one-tap testing.

## How It Works

```text
[Receipt Photo (Client Canvas <1MB)] ->
  [Gemini Vision + Strict responseSchema] ->
  [Integer-Paise Math Audit & Fix-It Ledger]
```

## Real-World Test Benchmark

**5/6 real-world bills extracted end-to-end without manual edits** on the live Vercel deployment. The six-bill test covered printed supermarket receipts, handwritten cash memos, crumpled fuel slips, cinema tickets with multi-tax breakdowns, and Malayalam bakery bills.

**Where it breaks.** Multi-column utility bills with prior advance adjustments can show ₹0 net payable, as on some KSEB electricity bills. The cashier audit flags these for manual review in the Fix-It form. The ledger requires a positive total, so a genuine ₹0 payable cannot be saved as an expense.

**What I'd do next.** Extract CGST and SGST as structured tax lines so matching amounts can reconcile pre-tax item sums with the post-tax grand total. The current audit reads those amounts from a formatted adjustment note.

## Key Engineering Decisions

- Require an OpenAPI `responseSchema` through the Google AI Studio REST API and validate the returned JSON on the server. The extraction path uses zero free-form text parsing.
- Try `gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash`, with a per-IP sliding window of 10 requests per minute.
- Convert amounts to integer paise with `Math.round(amount * 100)` before summing and comparing totals to avoid floating-point accumulation drift.
- Resize photos in HTML5 Canvas to a maximum of 1600 px on the longest edge and encode as JPEG at quality 0.82. Persist the expense ledger in `localStorage` with zero extra dependencies.

## Local Setup

1. Clone the repository and enter it with `git clone https://github.com/VaisakhCodes/receiptlens.git` and `cd receiptlens`.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to your Google AI Studio API key.
4. Run `npm run dev` and open the local URL printed by Vite.

**Stack:** React (Vite, JSX), Vanilla CSS, Vercel Serverless Functions, Google AI Studio REST API.
