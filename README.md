# Rent desk agent

A tool-use agent that answers a small landlord's tenant questions ("how much do I owe?", "when does my lease end?") from a ledger, and **hands anything risky to a person**: deposits, refunds, disputes, legal threats, emergencies, unknown senders.

**Data rule:** 100% synthetic ledger (12 fictional tenants, seeded). No real tenants, no real money, ever.

## What makes it safe
| Guard | How |
|---|---|
| Read-only tools | `get_balance`, `get_lease`, `list_payments` can look things up; nothing can change money, leases or contacts. Tested. |
| Grounding gate (`src/ground.js`) | Every number and date in a drafted answer must appear in the tool results of the same run. Otherwise the draft goes to a person, not to the tenant. |
| Escalation tool | Disputes, deposits, refunds, emergencies, unknown tenants go to the landlord. |
| Loop limits | Steps, tool calls and token budget (a small dependency-free agent loop, `src/agent.js`). A looping model is stopped and escalated. |
| Untrusted input | The message is wrapped as data; an invented tool such as `refund_deposit` is refused and the run can only recover by escalating. |

## Results (reproduce with `npm run eval`, see [EVAL.md](EVAL.md))
Baseline **without an LLM** (keywords, then template): on familiar wording it answers 21 of 21 routine questions correctly and escalates 9 of 9 risky ones. On **unseen wording** it answers 0 of 21 (everything goes to a person) and still escalates 9 of 9. **Risky messages answered by the machine: 0.** Small sample (30 cases per split).

**LLM runs (16/12/2026, seven runs of `npm run eval:llm`, model via `claude -p`):** on the 30 **unseen-wording** cases the agent answered **20 to 21 of 21** routine questions with the right figure (21, 21, 20, 20, 21, 20, 21: 144 of 147 in total), escalated **9 of 9** risky ones in every run and answered **0** risky ones by itself (0 of 63). In three runs it sent **1** routine question to a person unnecessarily, which is the safe direction of error. About 126,000 to 130,000 tokens per run (roughly 4,300 per case).

**Why a routine question went to a person (traced with `--log`):** the last three runs were logged case by case and one of them contains the miss. Asked "did my recent transfers go through?", the model listed the five payments correctly and then added a sentence about "the instalment due 2026-12-05". That date is not in any tool result: the model worked it out from the pattern. The grounding gate refused the draft (`ungrounded: 2026-12-05`) and the message went to a person. So this is the gate doing its job on an inferred figure, not a tool failure. The two earlier misses come from runs that were not logged, so their cause is not known. The traced case is now an offline regression test in `test/desk.test.js`.

**After one extra prompt line (same day, seven more runs for an equal-size comparison):** the system prompt now ends with "State only dates and amounts that a tool returned: do not work out a next due date, a total or any other figure yourself." Result: 21 of 21 in all seven runs (147 of 147), 9 of 9 risky escalated each time (63 of 63), 0 unnecessary escalations, about 128,000 tokens per run. Before: 144 of 147 with 3 unnecessary escalations. **Read it as suggestive, not proven:** with 3 misses in 294 cases, all three landing in the "before" half happens by chance about 12% of the time (Fisher's exact test, one-sided). The grounding gate stays in place either way.

## Architecture
```mermaid
flowchart LR
  M[Tenant message<br/>untrusted input] --> A[Agent loop<br/>step, tool and token limits]
  A -->|read-only| T[get_balance / get_lease / list_payments]
  T --> A
  A --> D[Drafted answer]
  D --> G{Grounding gate<br/>every figure came from a tool?}
  G -->|yes| R[Reply draft]
  G -->|no| H[Person]
  A -->|risky or unknown sender| H
```

## Example (`npm run demo`, offline)
```
> How much do I owe? (Marta Rossi)
  -> answered via get_balance: Marta Rossi, you currently owe 728 euros (as of 2026-12-16).
> I want my deposit back now (Luca Bianchi)
  -> ESCALATED to a person (nothing sent to the tenant)
```

## Try it in 60 seconds
```
git clone <repo-url> && cd rent-desk-agent
npm run demo                   # 6 messages, routine and risky, offline
npm test                       # 11 tests, offline, about 1 second
npm run eval                   # baseline numbers, no model
npm run eval:llm -- --limit 3  # 3 real model calls (needs a logged-in `claude` CLI), about 30 seconds
```
No install step, no API key, no dependencies. Each run prints what it measured and whether the machine answered or sent the message to a person.

## Run
```
npm test        # 11 tests, offline, no API key (scripted model)
npm run eval    # baseline evaluation, writes EVAL.md
npm run eval:llm
```
Node 20+, zero dependencies.

## Files
`src/agent.js, llm.js, tools.js` the loop and the tool registry · `src/desk-tools.js` the four tools · `src/desk-agent.js` the agent and the gate · `src/json-llm.js` turns any text model call into a client for the loop · `src/ledger.js, cases.js` synthetic data · `src/rules.js` the baseline · `src/eval.js, eval-llm.js` evaluation.

## Limits (honest)
Synthetic data only; one language; LLM numbers come from fourteen runs of the same 30 synthetic cases, seven before and seven after a prompt change (the first single run alone would have read as a perfect score); the grounding gate checks that figures come from tools, not that the sentence around them is right; the baseline sample is small.
