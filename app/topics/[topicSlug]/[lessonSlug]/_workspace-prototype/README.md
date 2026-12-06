# Throwaway pilot Lesson workspace prototype

**Question:** What belongs in the lower Widget card while the Tutor owns the conversation and the Lesson owns assessment? The near-even columns and 1-left/2-right frames are held constant.

## Review

Run `npm ci` once, then `npm run dev`, and open either Lesson:

- [What do a company’s accounts tell you?](http://localhost:3000/topics/numbers-and-stats/company-accounts?variant=A)
- [When does a sale count?](http://localhost:3000/topics/numbers-and-stats/when-a-sale-counts?variant=A)

Or generate a single file and open it in a browser (after `npm ci`):

```sh
node 'app/topics/[topicSlug]/[lessonSlug]/_workspace-prototype/export-standalone.mjs' /tmp/diversify-workspace.html
```

- **A · Filing desk:** The lower card keeps the relevant issuer link and its scope handy even when no Widget is open.
- **B · Pin a comparison:** Select **Pin this view**, change the upper Widget view, and compare it with the stable pinned view below. Try the two delivery/payment orderings in the second Lesson.
- **C · Assessment dock:** Start the final assessment from the lower card, then ask the Tutor for help. The coached item becomes practice; use a different comparable sample item. In A/B, the assessment lives in the Tutor instead.

Switch Lessons in the header; use the prototype arrows (or arrow keys while an arrow control is focused) to switch lower cards. Select empty, loading, first-load error, or update error to compare states. For update error, change the current Widget view first, then verify it survives the retry. For a separate Tutor failure, choose **Fail next Tutor reply**, send a short question, and retry it. Try Tab and Shift+Tab, then shrink the viewport and use both pane jump links. At desktop widths and sufficient height, the transcript and Widget column scroll independently; the composer stays in frame. Short or narrow screens use document scrolling.

All teaching, rendering events, failures and assessment results are fixtures, not AI or real grading. State is disposable; this does not decide the rendering contract, persistence, or runtime. The prototype mounts only on these two development Lesson routes with an explicit `?variant=A`, `B` or `C`; the HTML export has no server dependency.
