# The Tutor adapts teaching and the Lesson owns assessment

The [existing shared Lesson engine](0001-lessons-as-data-on-a-shared-engine.md) ties each Key idea to a Widget and a required Checkpoint. In the two-Lesson adaptive pilot, the Tutor can reorder or revisit Key ideas, choose grounded examples, change pacing, request approved Widgets, and add optional Checkpoints; the Lesson still defines the required outcomes and what a learner must demonstrate in the short, learner-started final assessment. This lets the Tutor teach conversationally without making completion depend on its judgment or sending the learner through a fixed sequence of gates.

## Consequences

- The app determines completion from the learner's submitted answers and reasoning against the authored answer key, not from Tutor judgments, participation, or Widget use.
- If the learner needs help during the final assessment, the Tutor helps in place. The coached question becomes practice and the Tutor offers a different authored question that checks the same outcome. Retries carry no penalty.
- A failed Tutor turn leaves the learner's confirmed conversation, Widget state, and assessment progress intact. It can be retried without pretending a reply or progress happened.
- This decision is for the pilot spec. It does not change the existing shared engine or the other Lessons.

See [Decide what the Tutor can adapt and what the Lesson owns](https://github.com/SiddharthMuramkar/diversified/issues/4) for the agreed behavior.
