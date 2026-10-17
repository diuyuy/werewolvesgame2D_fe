# Game UI Design

### A framework for simple-interaction games (button taps, text input, choices)

## 1. Purpose & Scope

This document sets the design approach for games whose entire interaction vocabulary is small: the player clicks a button, types a short answer, or picks from a set of options. No inventory grids, no drag-and-drop, no real-time input. Because the mechanics are minimal, the UI carries almost all of the game's personality — the type, color, spacing, and copy _are_ the game feel. Treat this as a design brief template: fill in Section 2 with the real subject matter before building anything.

A generic "app-like" UI (rounded cards, soft grey shadows, a stock sans-serif, a cheerful blue button) will make the game feel like a survey tool, not a game. The goal here is a UI that feels authored for one specific fictional world or subject, even though the underlying interactions are simple.

## 2. Ground the Design in the Subject

Before any token or layout decision, answer three questions:

- **What is the game actually about?** (setting, tone, stakes — e.g. a late-night radio call-in show, a courtroom, a spaceship's failing life-support terminal, a children's scavenger hunt)
- **Who is playing, and where?** (age, context, mobile vs. desktop, attention span)
- **What is the core emotional beat?** (tension, whimsy, dread, curiosity, competition)

Everything downstream — palette, typeface, button shape, microcopy — should trace back to these answers. A courtroom cross-examination and a children's scavenger hunt should not converge on the same rounded-card-and-blue-button UI just because both are "just buttons and text."

### Worked example (illustrative, replace with your real brief)

> **Subject:** A retro numbers-station-style radio terminal. The player is a clandestine operator receiving coded messages, typing decrypted responses, and choosing which frequency to relay them on. **Audience:** Adults who like escape-room / puzzle games, played mostly on desktop at night. **Emotional beat:** Quiet paranoia, precision, the satisfaction of a correct decode.

This example is used throughout the rest of the document to make abstract guidance concrete. Swap in your own subject and repeat the exercise.

## 3. Design Token System

### Color (4–6 named hex values, tied to the subject)

Example for the radio-terminal subject — a CRT-green-on-black console, not a generic dark mode:

- `--ink-black: #0A0D0A` — background, evokes an old cathode display
- `--phosphor: #3DDC84` — primary text and active states, dialed slightly warmer than pure terminal green so it doesn't read as "hacker cliché" neon
- `--phosphor-dim: #1F7A48` — secondary text, disabled states
- `--signal-amber: #E8A33D` — the one accent color, reserved for warnings and the single most important action
- `--static-grey: #3A3F3A` — dividers, input borders
- `--paper: #E9E4D4` — used sparingly for printed/decoded text, a warm contrast to the cold console

Your own palette should name colors after things in _your_ subject's world (not "primary/secondary/accent") and justify each one against the brief.

### Type (roles, not just families)

- **Display / headline face:** one typeface chosen for what it connotes in-world — e.g. a monospace built for teleprinters, not a fashionable geometric sans, because the subject is a radio terminal.
- **Body / UI face:** a companion face for input fields and button labels, legible at small sizes, clearly distinct from the display face if two are used.
- Line length under 80 characters; if a serif is used anywhere, give it slightly more line-height and slightly longer permissible lines than the sans-serif.
- Define an actual scale (e.g. 13 / 16 / 21 / 34 / 55px) with intentional weight and spacing at each step — not "h1, h2, h3" left at defaults.

### Layout

Describe layout as a concept in prose plus a rough wireframe, and state the alignment logic explicitly (the console is centered and symmetrical because the subject is a fixed piece of hardware, not a scrolling document):

```
┌─────────────────────────────┐
│      [ SIGNAL STATUS ]       │   <- ambient state, not a nav bar
│                               │
│   > incoming transmission    │   <- the "hero" moment: the message itself
│   > - - - - - - - - - - -    │
│                               │
│   [ type decoded reply__ ]   │   <- single text input, terminal-style caret
│                               │
│   ( 91.4 )  ( 104.2 )  ( 118.9 ) │ <- choice as physical dial presets, not pills
└─────────────────────────────┘
```

### Principles (what makes _this_ game's UI unmistakably itself)

- Every control looks like a piece of the terminal hardware, not a web component borrowed from it.
- Feedback is diegetic: a wrong decode doesn't shake a card, it produces static and a garbled readout.
- Silence and stillness are part of the design — most of the screen is quiet so the one live signal reads as urgent.

## 4. Core Interaction Components

Because the mechanics are limited to three actions, each one deserves specific, non-generic treatment rather than a default component-library look.

### Buttons

- A button's shape, weight, and material should come from the subject (a radio dial detent, a stamped courtroom gavel-strike, a torn ticket stub) rather than a default rounded rectangle with a drop shadow.
- Primary vs. secondary actions should be distinguished by something more specific than "filled vs. outlined" where the brief allows — weight, position, or a structural device tied to the world.
- Label buttons by the result, in the game's own voice: "Transmit," "Decode," "Hold the line" — not "Submit" or "Confirm."
- One button per screen should read as _the_ button; everything else recedes.

### Text Input

- The input field should look like it belongs to the object the player is interacting with (a punch-card slot, a courtroom stenograph line, a chalk-dust blackboard), not a generic bordered `<input>`.
- Show state changes the player needs: a blinking caret, a character counter only if length actually matters to the mechanic, an inline error in the interface's own voice ("Signal garbled — check the cipher key," not "Invalid input").
- Keep the field's affordance obvious even with minimal chrome: don't rely on a placeholder alone to say what's expected.

### Choice / Selection

- Numbered markers (1/2/3) are only appropriate if the choices are genuinely sequential (a step, a timeline). A set of parallel options should look like options — dial presets, cards on a table, names on a list — grounded in the subject, not a generic pill row.
- Make the selected state unmistakable through a change specific to the object metaphor (a dial clicks into a detent; a card lifts and turns face-up) rather than a generic highlight-blue border.
- If choices carry unequal weight or risk, let hierarchy (size, position, color) say so before the player commits.

## 5. Motion & Feedback

Because clicking, typing, and choosing are the entire verb set, the motion that accompanies them is doing most of the "gameplay feel" work — so it must be deliberate, not decorative.

- Spend motion on the moments that matter mechanically: a message arriving, a decode succeeding or failing, a choice locking in. Don't add hover animations or entrance transitions "because that's what interfaces do."
- One orchestrated sequence (e.g., the terminal powering on at game start) beats many small scattered effects.
- Motion should answer the player's action, not run on a timer: a dial should turn because the player dragged or clicked it, not animate on page load.
- Respect reduced-motion preferences; the game must remain fully legible and playable with motion off.

## 6. Writing & Copy

Words carry nearly all of the game's content here, so give copy the same intentionality as spacing and color.

- Write every label, prompt, and error in the voice of the object or world, not a generic app voice: a radio terminal doesn't say "Error: field required," it says "No signal — check the frequency."
- Use active voice and keep verbs stable across a flow: whatever the button that submits a message says, the confirmation should describe that same action ("Transmitted," not "Success!").
- Treat empty and failure states as in-world moments, not apologies: they explain what happened and what to do next, in character.
- Avoid tracked-out ALL-CAPS eyebrow labels, middle-dot-joined meta strings, and arrows appended to button text — none of these belong to any specific world; they belong to generic AI-generated UI.

## 7. Accessibility & Quality Floor

Non-negotiable regardless of theme:

- Full keyboard operability for all three interaction types, with a visible focus state styled to match the world (not a browser default blue outline, but still clearly visible).
- Color contrast that passes at normal reading distance, even within an intentionally dim or high-contrast palette.
- Text input and choice controls both usable and understandable without relying on color alone.
- Layout responsive down to a small mobile viewport without breaking the console/object metaphor.
- Reduced-motion support as described above.

## 8. Process: Plan → Review → Build → Critique

1. **Plan.** Fill in Section 2 for the real game, then draft the token system (Section 3) specific to that subject.
2. **Review against the brief.** For each token and layout choice, ask: would I produce this same answer for a different game with the same three mechanics? If yes, it's a default, not a decision — revise it and note why.
3. **Build.** Implement components (Section 4) and motion (Section 5) against the reviewed plan, watching for CSS specificity collisions between structural and component classes.
4. **Critique.** Take screenshots at each major milestone. Ask: is there one thing here that's memorable, with everything else quiet around it? Cut anything decorative that doesn't serve the subject.

## 9. Self-Critique Checklist

- [ ] Could this palette, type, and layout be mistaken for a different game with the same mechanics? If yes, revise.
- [ ] Do the button, input, and choice components look like they belong to this world's objects, not a UI kit?
- [ ] Is there exactly one moment of deliberate motion, not motion scattered across every element?
- [ ] Does every piece of copy sound like it belongs to the game's world, not a generic app?
- [ ] Does the design still work with reduced motion, keyboard-only input, and at mobile width?
