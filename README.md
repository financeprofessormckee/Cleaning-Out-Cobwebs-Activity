# Cleaning Out Cobwebs

**[Click Here to Launch the Interactive Activity](https://financeprofessormckee.github.io/Cleaning-Out-Cobwebs-Activity/)**

> **Status:** revised development version (November 2026), under review with David Friedman.
> Audited against WCAG 2.2 AA in December 2026 ([ACCESSIBILITY.md](ACCESSIBILITY.md)).
> It meets every Level A and AA criterion tested; screen readers were not tested.
> Review notes for this revision are in [REVIEW.md](REVIEW.md).

Explore delayed production responses and how speculation can change price and quantity cycles. Producers set this year's output from last year's price. Students compare the same market with and without a finite-cash speculator across converging, repeating, and diverging presets, stepping year by year or running continuously. This revision is experiment-first: presets and guided experiments up front, year-by-year review and replay, a complete-run button, playback speeds, policy guide lines, a wealth and cash chart, a matched-year comparison, CSV export, and a print view.

## Educator Guide: Classroom Integration

This activity is a browser adaptation of Proposal 25 in David Friedman's
[Living Paper](http://daviddfriedman.com/Living_Paper/living_paper.htm) catalog of teaching programs
([original program descriptions](http://daviddfriedman.com/Living_Paper/Program_Descriptions/program_descriptions.htm)).

### The Economic Model

* **Cobweb dynamics:** linear supply and demand with a one-year production lag.
* **Speculation:** a threshold speculator with finite cash buys low and sells high, with market impact, compared against an identical baseline.
* **Self-checks:** four optional experiments on stabilization and its limits.
* **Rivals:** an optional section adds up to three more speculators, each with its own cash, prices, and first year, and shows what competition does to the cycle and to each one's realized gain.

The full model, its adaptations from Friedman's description, and acceptance cases are in
[SPECIFICATION.md](SPECIFICATION.md). The recorded source brief is in [DESIGN.md](DESIGN.md).

### Running it locally

Open `index.html` in a browser. There's no build step, installation, or server, and
everything is local. Model tests run with Node: `node tests/model-tests.cjs`, `node tests/behavior-tests.cjs`
and `node tests/rivals-tests.cjs`.

### License and Citation

The source code for this web application is licensed under the [MIT License](LICENSE). You
are free to use, modify, and distribute the software, consistent with the Living Paper's
request that code based on Friedman's proposals remain open source.

The economic concepts are David Friedman's. The West Texas A&M University name, seal, and
branding assets are not covered by the license and do not imply institutional endorsement
of derivative works. If you use or adapt this activity, please cite this repository.

---
*Economic concepts: [David Friedman](http://daviddfriedman.com/Living_Paper/living_paper.htm). Development: [Eric McKee](https://github.com/financeprofessormckee),
Paul and Virginia Engler College of Business, West Texas A&M University.*
