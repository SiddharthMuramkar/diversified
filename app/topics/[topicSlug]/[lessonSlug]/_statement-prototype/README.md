# Prototype: render example financial statements

A fixture-only visual review for [Decide how the pilot renders example financial statements](https://github.com/SiddharthMuramkar/diversified/issues/14). It keeps the approved Always visible (C) workbench. This is not a new Lesson, a production renderer, or a complete financial report.

- **Live preview:** [localhost:27000/financial-statements](http://localhost:27000/financial-statements/) on the existing loopback tunnel.
- **Offline:** Download [index.html](./index.html) from GitHub and open it directly. No setup.

## Review

1. Start with the **Balance sheet**. Check whether the date, units, groups and balance equation are obvious.
2. Toggle **One year** and **Compare years**. Do the two columns help, or do you prefer the simpler single-year view?
3. **Pin this view** and switch to the **Cash flow statement**. Compare closing cash to the pinned balance sheet, then look at the **Income statement**.
4. Drag the desktop splitter, or focus it and use the arrow keys (Enter resets). At narrow or short sizes, the three panels stack and keep their full statements.

All figures are original, fictional INR thousands. Balance sheets are as at 31 March 2025 and 2026; income and cash flow cover the years ended on those dates. Assets and liabilities plus equity both total 540 in FY2025 and 725 in FY2026. Closing cash of 120 and 95 ties to the two balance sheets; profit of 90 and 110 ties to the cash flow reconciliation. The prior year’s closing cash is the next year’s opening cash. The [SEC’s beginner guide](https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements) is a reference for the statement types only and is not the source of the example data.
