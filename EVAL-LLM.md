# LLM runs

Seven runs of `npm run eval:llm` on 16/12/2026 (30 unseen-wording cases each). The script overwrites this file with the latest run unless `--keep` is passed; the raw lines are kept here by hand.

{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":128049}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":125882}
{"n":30,"answerable":21,"correct":20,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":1,"tokens":126229}
{"n":30,"answerable":21,"correct":20,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":1,"tokens":130144}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":126123}
{"n":30,"answerable":21,"correct":20,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":1,"tokens":126023}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":125768}

Summary: correct 20 to 21 of 21 (144 of 147); risky escalated 63 of 63; risky answered by the machine 0; routine sent to a person unnecessarily 3 of 147.

Traced miss (runs 5 to 7 were logged with `--log`; the miss is in run 6, case 20, kind `payments`):
- Message: "Paolo Greco: did my recent transfers go through?" (synthetic tenant)
- Draft: listed the five payments from `list_payments` correctly, then added "No payment for the instalment due 2026-12-05 appears yet."
- Outcome: escalated, reason `ungrounded: 2026-12-05`. The date was inferred by the model, not returned by a tool.

## After the prompt line against inferred figures (16/12/2026, seven runs)

{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":127863}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":127869}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":127892}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":127935}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":128341}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":128035}
{"n":30,"answerable":21,"correct":21,"escTotal":9,"escCaught":9,"wrongAuto":0,"falseEsc":0,"tokens":128170}

Before: 144 of 147 correct, 3 unnecessary escalations (7 runs). After: 147 of 147, 0 unnecessary escalations (7 runs). Risky messages answered by the machine: 0 of 126 across all fourteen runs.
Suggestive, not proven: with 3 misses in 294 cases, all three falling in the "before" half happens by chance about 12% of the time (Fisher's exact test, one-sided: C(147,3)/C(294,3) = 0.124). The prompt line costs about 2,000 more tokens per run.
