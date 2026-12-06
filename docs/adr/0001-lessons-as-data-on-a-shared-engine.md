# Lessons are data on one shared Lesson engine

The first Lesson, present value, was built by hand. It uses the shared Lesson frame (`SplitWorkspace`), but its written Tutor steps, Widgets, and progress format serve that Lesson alone. The accounting half of Topic 1 adds 11 Lessons of three or four Key ideas each. Each Key idea defines an explanation, a Widget, and a Checkpoint. A shared engine renders them and keeps progress in the browser under a key for each Lesson version. Building 11 workspaces by hand would repeat the same code 11 times.

The present-value Lesson keeps its own workspace and browser progress format for now. Both Lesson types use the same frame and grade their Checkpoints in the browser.
