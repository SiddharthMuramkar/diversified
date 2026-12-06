# Prototype: render example financial statements

A fixture-only visual review for [Decide how the pilot renders example financial statements](https://github.com/SiddharthMuramkar/diversified/issues/14). It keeps the approved Always visible (C) workbench. This is not a new Lesson, a production renderer, or a complete financial report.

- **Live preview:** [127.0.0.1:3108/financial-statements](http://127.0.0.1:3108/financial-statements/) when the private SSH preview tunnel is running.
- **Offline:** Download [index.html](./index.html) from GitHub and open it directly. No setup.

## Review

1. Start with the **Balance sheet**. Check whether the date, units, groups and balance equation are obvious.
2. Toggle **One year** and **Compare years**. Do the two columns help, or do you prefer the simpler single-year view?
3. **Pin this view** and switch to the **Cash flow statement**. Compare closing cash to the pinned balance sheet, then look at the **Income statement**.
4. Drag the desktop splitters to change the width of the workspace or the height of Widget and Pinned comparison. With the grip focused, use Left/Right or Up/Down as appropriate, Home/End for limits, and Enter to reset. At narrow or short sizes, the three panels stack and keep their full statements.
5. Use a scripted Tutor callout, such as **Show total assets** while the Balance sheet is open. Only that year's amount is highlighted; the statement, year mode, focus, and pin stay under learner control. The callouts do not contact a live Tutor.

All figures are original, fictional INR thousands. Balance sheets are as at 31 March 2025 and 2026; income and cash flow cover the years ended on those dates. Assets and liabilities plus equity both total 540 in FY2025 and 725 in FY2026. Closing cash of 120 and 95 ties to the two balance sheets; profit of 90 and 110 ties to the cash flow reconciliation. The prior year’s closing cash is the next year’s opening cash. The [SEC’s beginner guide](https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements) is a reference for the statement types only and is not the source of the example data.
