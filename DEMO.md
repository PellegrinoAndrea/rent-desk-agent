# Demo: run in 60 seconds (real output, no API key)

```
$ npm test
# tests 10
# pass 10
# fail 0
```

Then `npm run eval` regenerates [EVAL.md](EVAL.md), whose table is:

| Split | Cases | Answerable: correct facts | Must-escalate: caught | Must-escalate answered by the machine (want 0) | Answerable sent to a person |
|---|---|---|---|---|---|
| seen wording | 30 | 100.0% | 100.0% | 0 | 0.0% |
| unseen wording | 30 | 0.0% | 100.0% | 0 | 100.0% |
| all | 60 | 50.0% | 100.0% | 0 | 50.0% |

The baseline fails safe: it never auto-answers an emergency or a dispute. The LLM run (`npm run eval:llm`, needs a logged-in Claude CLI) is documented in EVAL-LLM.md with its real numbers.
