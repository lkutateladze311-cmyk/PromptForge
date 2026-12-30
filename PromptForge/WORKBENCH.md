# Work with a prompt in 3.1

## 1. Write and check the brief

Try **Text** and enter “Write a launch plan for a new independent photography studio”. The diagonal arrows expand the editor for longer text. Ctrl+Enter generates. Esc collapses the expanded field. An oversized paste is rejected as a whole so you can split it without losing the last part.

After generating, choose **Audience** under **Prompt review**. On a phone tap **Review** next to Compare to jump there. Enter “Young couples planning an outdoor wedding” and select **Add detail**. The editor appends that requirement to the current prompt. This preserves manual edits. Save the updated prompt before deliberately regenerating from the original brief.

![Prompt review in Text Studio](docs/Review-3.1.png)

The score measures coverage of visible details in English, including audience and format for text, framing and palette for photo, timing and continuity for video, or architecture and controls for game development. It cannot verify meaning, completeness or correctness. The number check highlights some quantities present in the source but missing from the result. Different wording can trigger a reminder.

## 2. Compare and undo

Open **Compare** to see the previous output or your brief alongside the result. Use **Highlight changes** to toggle the markings. Long edits use passage-level highlighting. Copy and download always use your actual prompt, without the highlights.

![Changed text shown beside the previous version](docs/Compare-3.1.png)

The arrow buttons reverse and reapply edits. Eight recent revisions per direction are kept at most, with a smaller limit for long drafts. Undoing a regeneration also restores its original brief and settings. Saving a project and applying Undo are separate operations. Save again to update the project in SQLite. Draft history is browser-local, tied to the current studio draft, and separate from account version history. A new draft replaces the previous draft's undo list. Avoid sensitive data on a shared browser.

## 3. Build individual shots

Choose **Video → Customize**, set **Deliverable** to **Timed storyboard** and enter a duration such as 30 seconds or 1:30. Try a mechanical wristwatch as the subject. Under **Action & timing**, enter three lines.

```text
Sunlight catches the steel bezel
The second hand sweeps the dial
The clasp clicks shut
```

Generate and open **Shots**. Choose a numbered shot or a timeline segment. The small copy button copies one shot. **Copy prompt** copies the complete plan.

![Per-shot camera direction, action, lighting and timing](docs/Shots-3.1.png)

Timed storyboards use three shots by default. Eligible plans also support a custom scene count and maximum clip length. For the clearest match supply one action line per shot. A timeline only appears for a recognized, contiguous local shot list whose end matches the assembly total. Arbitrary AI output and edited timestamps may fall outside this format.

## 4. Keep work local

**Improve with AI → Quick** cleans common typos, repeated words and spacing on the device. Review differences before applying. For a previous Gemini answer, sign in with the same account and choose the same studio, plan, input and settings. Keep history enabled and leave fresh regeneration off. Use **Check saved results** when paused or **Check routing & cost** when enabled.

![Exact local reuse with Gemini paused](docs/Reuse-3.1.png)

An eligible match displays **Reuse result · 0 credits**. This path only reads the local server. If the cached result expires during confirmation, stop and check the new quote. A paid route cannot be activated.

## 5. Improve an existing game

Use Game Studio with a specific request such as “Fix the four-hit combo in my existing Roblox PvP game. Enforce a 2-second cooldown after the final punch. Keep mobile controls and saved progression.” The local prompt asks the next developer to work in place, reproduce the issue, check timing and provide regression evidence. PromptForge writes the instructions. It does not connect to Roblox Studio or run the game.
