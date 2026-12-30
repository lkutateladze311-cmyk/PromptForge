# AI Router

## Selection

The local classifier uses the studio, text, direction, technical and creative signals, and complexity. The server validates plan, workspace policy, selected options and request identity. It scores eligible models using fit, recorded availability, latency and capacity. A model must be in the server registry and approved by the owner for the current free project. Manual pins constrain the choice.

| ID | Eligible work | Interface |
| --- | --- | --- |
| `gemini-4-hydrogen` | General prompts, technical writing, code, game mechanics and architecture | Interactions, text |
| `gemini-helium` | Premium and above, advanced writing, art direction, cinematography and critique | Interactions, text |
| `gemini-4-live` | Short nontechnical Balanced Text requests after a successful probe | Live WebSocket, text only |
| `gemini-decision-2` | Explicit optional task classification | Decisions |
| `gemini-embedding-2` | Explicit related project search across up to four recent personal projects | EmbedContent |

Model IDs were checked against [Google pricing](https://aistudio.google.com/docs/pricing) on 29 December 2026. These are allowlisted candidates. Actual access, protocol support and remaining capacity depend on the project. Review [rate limits](https://aistudio.google.com/docs/rate-limits) and revalidate before use. The app never selects a model by a user-supplied URL. Text interactions request `store: false`. Free-tier data use terms still apply.

**Quick** uses local cleanup. **Balanced** is one pass. **Advanced** gives eligible accounts more room for detail in one pass. **Professional** uses the requested number of stages up to the plan maximum. For Live the app first requires the exact text FORGE-READY in under 12 seconds. It rejects audio. A failed check leaves Live off. There is no background model sweep. The Live route is for prompt responses, with no continuous voice or video session.

## Preferred order across the 20 plan and studio combinations

H is Hydrogen, E is Helium. This shows the default full-length professional sequence for eligible plans. One-pass requests use the task classification. A short eligible Text request may use tested Live first.

| Plan | Text | Photo | Video | Game |
| --- | --- | --- | --- | --- |
| Free | H | H | H | H |
| Premium | H or E | E | E | H or E for lore |
| Business | H → E | E → H | E → H | H → E |
| Ultra | H → E → H → E | E → H → E → H | E → H → E → H | H → E → H → E |
| Astra Enterprise | H → E → H → E | E → H → E → H | E → H → E → H | H → E → H → E |

The shorter workflows incorporate final formatting in the last stage. Text stages address structure, voice, consistency and delivery. Photo stages cover composition, camera, lighting and exclusions. Video uses timed shots, action, continuity and assembly. Game covers systems design, scope review, engine-specific implementation and testable milestones. Output is a prompt to review. The local score is heuristic and cannot verify the facts or guarantee quality.

## Charges and failure handling

1. The app quotes the work before dispatch. Cost is one credit per planned pass per output. A two-pass request for two variations needs four credits. Choose **Use one pass** to conserve capacity.
2. The server checks cached results, duplicate IDs, valid roles, account and team limits, as well as shared provider capacity. Matching cached work is free. The default cache window is 24 hours. Requesting a fresh result skips normal reuse.
3. A SQLite reservation prevents concurrent overspending. A dispatched provider call counts even if no usable result returns. Completed jobs settle once. Failures and cancellations release the entire customer reservation. A repeat of the same completed request cannot spend twice.
4. Retrying an interrupted job with the same ID and inputs can reuse successful checkpoints while available. Partial content is eligible for cleanup after one hour. History-disabled work skips body retention and replay. Abandoned holds are recovered on startup. Run one server process only.
5. A missing model may trigger one eligible free alternative for an unpinned request. Set `AI_AUTO_FALLBACK=false` to disable that. No paid route exists. A provider 429 stops work and applies a shared cooldown. If Google reports less availability, respect its reset even if the local counter is higher.

For an explicit local estimate choose **Check routing & cost**. It reports the selected routes across the batch. Health can change before dispatch. With AI paused, **Check saved results** looks for an exact local match. The server verifies that zero-credit replay is still eligible. A cache miss or expired result cannot silently trigger generation on a zero-request quote.

## Provider limits

`AI_GLOBAL_RPD=20` with `AI_RESERVE_PERCENT=10` yields **18 dispatches per Pacific day**. The baseline is a conservative shared assumption. Separate quotas have not been established. Default rolling limits are five attempts and 65,000 estimated input tokens per minute, with model-specific restrictions. Attempts include probes, retries, classification, embeddings and full-owner work. Large tasks can span multiple minutes or be declined. The dashboard warning thresholds default to 50, 75, 90 and 100 percent.

In 30 days the default ceiling is 540 attempts. Dividing by four gives an aggregate ceiling of 135 four-pass jobs. Without splitting jobs across days the daily limit allows only four complete four-pass jobs per day. Auxiliary requests, errors, throttling and downtime reduce capacity further. Stop when the pool is empty and keep working locally. Local limits cannot enforce the billing state of an external Google project.

## Example quote

This test account has full owner access. The four-stage run costs the owner zero customer credits and still consumes four provider attempts if completed without retries.

![Four passes with a one-pass alternative and an owner quote](docs/Workflow-3.1.png)
