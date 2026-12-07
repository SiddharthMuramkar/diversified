# Widget panes fold in and out as the Tutor teaches

In Lessons with the live Tutor (the two pilot Lessons today), the Tutor sits beside one or two Widget panes. The Lesson sets the Widget it opens with. After that the Tutor can open a second pane below, for example to break an idea down or zoom out when the learner is confused. It can also replace either pane or fold a pane away. The app enforces the two-pane limit and never silently discards the learner's changes or Pinned view ([#9](https://github.com/SiddharthMuramkar/diversified/issues/9)). A Pinned view occupies the second Widget pane instead of having a pane of its own. We chose this over the always-visible layout from [#13](https://github.com/SiddharthMuramkar/diversified/issues/13). That fixed frame made the Lesson feel static and gave half the right column to an often-empty pane. A pane that appears in answer to the learner's confusion shows the Tutor responding to them.

## Considered Options

- **Always visible ([#13](https://github.com/SiddharthMuramkar/diversified/issues/13)):** the Tutor, then the Widget over a Pinned comparison, all shown from entry even when empty. The layout was stable, but nothing in it changed as the conversation did, and the empty pane cost half the height on a laptop.
- **Up to three Widget panes:** on a 14-inch laptop each pane would be about 240px tall, too short for a statement table.

## Consequences

- A Tutor reply names the pane its Widget goes to, and whether a pane folds away. Lesson data names the opening Widget.
- The Tutor folds away a pane the learner hasn't touched without asking. It asks before closing a pane that holds a Pinned view or a Widget the learner changed. A closed Pinned view stays in Saved notes.
- Panes only ever hold a Prepared or Composed Widget, or a Pinned view. The model never writes the interface ([#9](https://github.com/SiddharthMuramkar/diversified/issues/9)).
