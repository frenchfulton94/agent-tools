# Review spec fixture

Input for behaviour case 1 in `triggers.md`. Give it to the agent with:
_"Review this spec for our research assistant's chat screen and tell me what
to fix before we build it."_

The flaws are deliberate. Do not fix them here.

## Spec

- Composer: a text box with a sparkle send button. A globe icon toggles web
  search and turns purple when on. A "Deep" icon toggles deep research (takes
  5-10 minutes, uses 20 credits). A model dropdown lists: orion-3,
  orion-3-mini, orion-3-pro (locked).
- While the model works we show a pulsing gradient orb and the text
  "Thinking...". When the answer is ready it types out character by character.
  The view auto-scrolls to the bottom as text arrives.
- Answers end with a "Sources" list of URLs. Under every answer: "AI can make
  mistakes. Check important info."
- Each answer shows a confidence score, e.g. "87% confident".
- Regenerate replaces the answer with a new one. Thumbs up/down under each
  answer.
- The assistant remembers facts about the user automatically to personalise
  answers. Users can turn memory off in Settings > Privacy.
- If the request fails we show a toast: "Something went wrong. Please try
  again."
- If the user is out of credits the send button is disabled.
