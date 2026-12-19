# Accessibility Conformance Report

**Product** — Cleaning Out Cobwebs, Friedman Economic Games, Proposal 25

**Version** — Revised interactive lab, commit `6116a4c`, assessed 2026-12-18

**Scope** — The activity in `index.html`, including optional panels and generated results.

The review found two barriers to following the selected year. The tables use a faint
tint as the only visible row marker. Pausing a replay can announce a different year
from the one on screen. **Full Level AA conformance is not established.**

## Findings to reproduce

1. **Current row (1.4.1 Use of Color, 1.4.11 Non-text Contrast).** Step twice, then
   choose Previous year. In both tables year 1 has `aria-current="true"`, but only
   the fill changes visually. The pink against white measures 1.19 to 1 and disappears
   in Chromium's forced-colors mode. The year is available elsewhere in the playback
   controls. Add a visible non-color cue within each table, such as a “Current” marker
   in the row header, and check it with system colors enabled.
2. **Pause feedback (4.1.3 Status Messages).** Complete the default 40 years, move
   the slider to 2, run for one tick and pause. The slider reports “Year 3 of 40
   computed” but `#announcement` says “Playback paused at year 40.” Use the displayed
   year for this message. The status role is present. The problem is the information
   delivered during review.
3. **Other readability limits.** Apply buy 50 and sell 50.1 with the other defaults.
   The two policy labels on the speculative chart overlap. Their baselines are about
   0.24 SVG units apart for 13-unit text. Both thresholds remain available in settings.
   Also, the closed answer selector cuts off the end of “Limited cash can prevent
   stabilization” at 320 pixels and at doubled root text size on desktop. Check the
   open native picker on target devices. Neither observation alone establishes a
   scaling failure.

## Methods and limits

- Reviewed the HTML, local styles, SVG generator and application logic against
  [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [WCAG 2.1](https://www.w3.org/TR/WCAG21/).
  Used the local file in headless Chromium 160 on Linux. Compared the rendered page,
  accessibility tree and live region contents.
- Ran the repository's model, behavior, analysis and browser suites. Used Tab, Shift+Tab,
  Enter, Space, Home and arrows to run a guided experiment, revisit years, check an
  answer, navigate disclosures and download CSV. Tested touch input by emulation.
- Checked 320 × 568 and 568 × 320, the sticky dock at 1000 × 681 and 1280 × 900,
  a 200% zoom equivalent (640 × 450 at device scale 2), doubled root text at 1280,
  and text spacing at 320. Checked reduced motion and the row marker under forced colors.
- axe-core 4.14.1 reported no automatic A/AA violations in initial, invalid and
  completed states. Reviewed SVG contrast manually. Two generic divs carry
  `aria-label` (“How a year works” and “Curve presets”). Do not rely on these names
  being exposed. The steps and buttons carry their own text.
- No physical phone, screen reader, speech input, other browser engine or classroom
  testing. Checked print invocation and print styles only. External pages, the host
  platform and downloaded files are outside the conformance assessment.

## WCAG 2.1 Level A and AA

**Supports** means no failure observed in the tested flows. **Partially Supports**
flags a barrier with a working alternative or unaffected flows. **Does Not Support**
would indicate no working route. **Not Applicable** indicates no relevant content.
Grouped rows apply the stated result to each criterion in the range.

| SC | Criterion | Level | Status | Evidence |
|---|---|---|---|---|
| 1.1.1 | Non-text Content | A | Supports | Seal has alt text. Each of five named SVGs has a dynamic description matching its caption. Worked equations and two tables give the underlying data, including constrained trades and boundaries. |
| 1.2.1–1.2.5 | Time-based media | A, AA | Not Applicable | No audio, video or synchronized media. |
| 1.3.1 | Info and Relationships | A | Supports | Landmarks, headings, fieldsets, legends, labels, captioned tables and scoped row and column headers. The displayed year is marked programmatically when a row exists. |
| 1.3.2–1.3.3 | Meaningful Sequence, Sensory Characteristics | A | Supports | Each section reads in task order. Instructions identify controls and settings by name. Narrow layouts retain the slider label and named navigation buttons. |
| 1.3.4 | Orientation | AA | Supports | Portrait and landscape layouts work without a lock. |
| 1.3.5 | Identify Input Purpose | AA | Not Applicable | Inputs concern model settings and explanations, with no personal data fields. |
| 1.4.1 | Use of Color | A | Partially Supports | See finding 1. Curves have patterns, labels, summaries and tabular equivalents. Boundary and error text explains the state. |
| 1.4.2 | Audio Control | A | Not Applicable | Silent activity. |
| 1.4.3 | Contrast (Minimum) | AA | Supports | Lowest measured text ratio was 5.33 to 1. See appendix. |
| 1.4.4 | Resize Text | AA | Supports | Year review remained operable at the 200% equivalent. At 200% root size all controls remained reachable. See the native selector caveat in finding 3. |
| 1.4.5 | Images of Text | AA | Supports | Body and graph labels use live text. The seal identifies the institution. |
| 1.4.10 | Reflow | AA | Supports | At 320 CSS pixels with both disclosures and a guided question open, document width was 320. Two-dimensional tables scroll inside their own labelled regions. |
| 1.4.11 | Non-text Contrast | AA | Partially Supports | Controls, focus rings and plot strokes contrast with their backgrounds. The current-row cue does not reach 3 to 1. See finding 1. |
| 1.4.12 | Text Spacing | AA | Supports | Applied 1.5 line height, 2 em paragraph spacing, 0.12 em letter and 0.16 em word spacing at 320 pixels. No new page overflow or loss of controls. See finding 3. |
| 1.4.13 | Content on Hover or Focus | AA | Not Applicable | No author-provided popovers on hover or focus. |
| 2.1.1–2.1.2 | Keyboard, No Keyboard Trap | A | Supports | Keyboard journey described above. Both table regions scroll with keys and Tab leaves each. |
| 2.1.4 | Character Key Shortcuts | A | Not Applicable | No character-only shortcuts. |
| 2.2.1 | Timing Adjustable | A | Not Applicable | No deadline for input, explanations or review. |
| 2.2.2 | Pause, Stop, Hide | A | Supports | Playback starts on request. Pause, editing and year review stop it. Computed years remain available. |
| 2.3.1 | Three Flashes or Below Threshold | A | Supports | No flashing effect found. Even fast playback updates graphs without alternating light and dark frames. |
| 2.4.1–2.4.2 | Bypass Blocks, Page Titled | A | Supports | First Tab reveals the skip link. Enter focuses main. Title identifies the activity. |
| 2.4.3 | Focus Order | A | Supports | Forward and reverse traversal follows tasks. Invalid Apply focuses the first error. After Complete run disables itself, the next Tab reaches Restart run. |
| 2.4.4 | Link Purpose (In Context) | A | Supports | Section and project links name their destinations. |
| 2.4.5 | Multiple Ways | AA | Not Applicable | A single activity page. |
| 2.4.6–2.4.7 | Headings and Labels, Focus Visible | AA | Supports | Headings identify sections, fields include units, and keyboard focus has a distinct 3px outline. |
| 2.5.1 | Pointer Gestures | A | Supports | Single taps operated the controls. No path or multiple fingers required. |
| 2.5.2 | Pointer Cancellation | A | Supports | Actions use native click and change behavior. Slider review is reversible without losing computed years. |
| 2.5.3 | Label in Name | A | Supports | Visible control text is included in accessible names, including the changing Run/Pause label and year control. |
| 2.5.4 | Motion Actuation | A | Not Applicable | No motion input. |
| 3.1.1 | Language of Page | A | Supports | Root declares English. |
| 3.1.2 | Language of Parts | AA | Not Applicable | No passages in another language. |
| 3.2.1–3.2.2 | On Focus, On Input | A | Supports | Focus alone does not navigate. Drafts pause playback. Apply explicitly restarts. Slider changes update the same workspace. |
| 3.2.3–3.2.4 | Consistent Navigation, Consistent Identification | AA | Not Applicable | No repeated navigation or components across a set of pages. |
| 3.3.1–3.3.2 | Error Identification, Labels or Instructions | A | Supports | Nine labelled fields have linked error text. Blank A produced “Enter a finite number.” An unanswered check focused the explanation selector. |
| 3.3.3 | Error Suggestion | AA | Supports | Setting sell below buy focused sell and explained the required ordering. Invalid settings preserve results. |
| 3.3.4 | Error Prevention | AA | Not Applicable | No binding transactions, graded submission or deletion of stored user data. |
| 4.1.1 | Parsing (2.1 only) | A | Supports | All 96 IDs in the expanded state were unique. Label and ARIA ID references resolved. This criterion was removed in 2.2. |
| 4.1.2 | Name, Role, Value | A | Supports | Native buttons, spinbuttons, selects and disclosures expose names and states. Range exposes the current year and computed maximum. |
| 4.1.3 | Status Messages | AA | Partially Supports | Polite status regions cover deliberate actions, errors, feedback and independent stops. Replay can announce the wrong year (finding 2). The year output also has implicit status semantics. Check announcement frequency with a screen reader. |

## Additional WCAG 2.2 criteria

| SC | Criterion | Level | Status | Evidence |
|---|---|---|---|---|
| 2.4.11 | Focus Not Obscured (Minimum) | AA | Supports | Checked focused control centers along the Tab route at the sticky breakpoint and on narrow screens. The dock did not hide a focused control. |
| 2.5.7 | Dragging Movements | AA | Supports | Tap the track or use Previous year, Step and Latest year to review without dragging. |
| 2.5.8 | Target Size (Minimum) | AA | Supports | Smallest measured control or link dimension in the expanded Tab route was 31 CSS pixels. |
| 3.2.6 | Consistent Help | A | Not Applicable | No repeated help mechanism across pages. |
| 3.3.7 | Redundant Entry | A | Supports | Existing settings persist for editing. No required repeat entry. |
| 3.3.8 | Accessible Authentication (Minimum) | AA | Not Applicable | No sign-in. |

## Remediation and release scope

This assessment records the tested revision. Retest the findings after changes and
check spoken output with assistive technology before teaching release. The report
makes no legal determination about ADA compliance.

## Measured contrast

Computed text colors and effective opaque backgrounds, including hover, validation,
disabled and boundary states. WCAG relative luminance ratios to 1, rounded to two
decimals. SVG text uses dark ink on white, with a white stroke behind policy labels.

| Background | Foreground and ratio |
|---|---|
| `#ffffff` | `#2a2a2a` 14.35, `#595959` 7.00, `#5c0025` 14.17, `#6b6b6b` 5.33, `#1d6b35` 6.55 |
| `#f7f4f2` | `#2a2a2a` 13.11, `#595959` 6.40, `#5c0025` 12.94, `#1a5a9e` 6.39, `#9a4a00` 5.72, `#1d6b35` 5.98 |
| `#fdfbf9` | `#2a2a2a` 13.90, `#595959` 6.79, `#9a3400` 7.10 |
| `#f7f5f6` | `#2a2a2a` 13.22, `#5c0025` 13.06 |
| `#fff3e6` | `#2a2a2a` 13.13 |
| `#f3e8ed` | `#2a2a2a` 12.01 |
| `#5c0025` | `#ffffff` 14.17 |
| `#3c0018` | `#ffffff` 17.42 |
| `#eeeeee` | `#595959` 6.04 |

Against white, the supply, demand, baseline, speculation, consumer/axis and policy
strokes measure 7.00, 6.26, 14.17, 6.55, 7.00 and 4.65 respectively. The light grid
is supplemental. Control borders measure at least 4.15 against adjacent panels,
invalid borders 7.10 and focus outlines at least 12.94. The selected-row fill
`#f3e8ed` against `#ffffff` measures 1.19. Text in that row still measures 12.01.
