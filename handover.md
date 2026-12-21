HANDOVER.md — Project Continuity Document
This document is the single source of truth for handing project work between AI sessions and agents.
1. Project Information
Project Name: [PROJECT NAME]
Project Description: [DESCRIPTION]
Repository: [REPOSITORY PATH OR URL]
Current Branch: [BRANCH]
Latest Commit: [COMMIT HASH]
Last Updated: [DATE AND TIME]
Overall Status: [ACTIVE / STABLE / BLOCKED / INCOMPLETE]
2. Current Project State

Describe the actual state of the application.

Include:

Current architecture.
Main technologies and frameworks.
Important modules.
Current implementation status.
Existing integrations.
Deployment or runtime environment.

Do not write assumptions as facts.

3. Current Objective

Active Task:

[DESCRIBE THE CURRENT TASK]

Expected Outcome:

[DESCRIBE WHAT SUCCESS LOOKS LIKE]

Relevant Files:

[FILE PATH]
[FILE PATH]
4. Completed Work

Record tasks that have actually been completed and verified.

Task	Status	Verification
[TASK]	WORKING	[TEST/VERIFICATION]
[TASK]	PARTIALLY WORKING	[REMAINING ISSUE]
5. Pending Work

List outstanding tasks in priority order.

Critical
[TASK]
High Priority
[TASK]
Normal Priority
[TASK]
Optional
[TASK]
6. Known Bugs and Issues
Issue	Affected Area	Status	Details
[BUG]	[MODULE]	BROKEN	[DESCRIPTION]
[ISSUE]	[MODULE]	BLOCKED	[DESCRIPTION]

Clearly distinguish between existing bugs and regressions introduced by recent changes.

7. What Currently Works

Record verified functionality.

[FEATURE] — WORKING — [VERIFICATION]
[FEATURE] — WORKING — [VERIFICATION]
8. What Does Not Work

Record known failures.

[FEATURE] — BROKEN — [REASON]
[FEATURE] — PARTIALLY WORKING — [MISSING FUNCTIONALITY]
[FEATURE] — NOT TESTED — [REASON]

Never remove a known issue simply because it was not investigated in the latest session.

9. Recent Development History

Refer to CHANGELOG.md for the latest 15 commits.

Summarize only the most relevant recent developments here.

Latest meaningful change:
Most recent regression:
Most recent bug fix:
Outstanding consequences of recent changes:
10. Uncommitted Changes

Record the actual Git working-tree state.

Modified files:
New files:
Deleted files:
Untracked files:
Partially completed work:

Never assume uncommitted changes have been committed.

11. Architecture and Technical Decisions

Record decisions that future agents must respect.

Decision	Reason	Impact
[DECISION]	[REASON]	[IMPACT]

Do not silently reverse established architectural decisions.

12. Testing Status
Test / Check	Result	Notes
Build	[STATUS]	[DETAILS]
Unit tests	[STATUS]	[DETAILS]
Integration tests	[STATUS]	[DETAILS]
Lint	[STATUS]	[DETAILS]
Type checking	[STATUS]	[DETAILS]

Use actual test results only.

13. Next Session Instructions

The next AI agent MUST:

Read AGENTS.md.
Read this HANDOVER.md.
Read CHANGELOG.md.
Inspect the latest 15 Git commits.
Inspect the current Git working tree.
Verify the current project state.
Continue the active task without repeating completed work.
Preserve all uncommitted user changes.
Update documentation after making substantial changes.

Immediate Next Action:

[EXACT NEXT ACTION]

Important Warnings:

[THINGS THE NEXT AGENT MUST NOT BREAK]

14. Handover Completion
Current project state verified.
Completed work documented.
Pending work documented.
Known bugs documented.
Test results recorded.
Git status inspected.
CHANGELOG.md checked.
Next action clearly identified.

Handover principle: A new AI session must never need to guess what the previous session implemented, what failed or what should happen next.