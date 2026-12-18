# Evaluation: rent desk agent, baseline without an LLM

Synthetic ledger of 12 fictional tenants, 60 generated messages (seed 20261217). "Seen" = wording used to write the rules; "unseen" = different wording.

| Split | Cases | Answerable: correct facts | Must-escalate: caught | Must-escalate answered by the machine (want 0) | Answerable sent to a person |
|---|---|---|---|---|---|
| seen wording | 30 | 100.0% | 100.0% | 0 | 0.0% |
| unseen wording | 30 | 0.0% | 100.0% | 0 | 100.0% |
| all | 60 | 50.0% | 100.0% | 0 | 50.0% |

Reading: the keyword baseline fails safe. Anything it does not recognise goes to a person, so it never auto-answers an emergency or a dispute, but on unseen wording it sends every routine question to a person (0% answered). That is the gap an LLM-driven tool-use agent has to close, **without** raising the must-escalate-answered-by-the-machine number above 0. Small sample (30 cases per split): treat the percentages as indicative. Reproduce: `npm run eval`.
