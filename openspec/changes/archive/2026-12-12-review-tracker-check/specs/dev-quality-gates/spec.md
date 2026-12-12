## ADDED Requirements

### Requirement: Every source file is tracked for review
The project SHALL have a check that compares the source files in the repository (application, server, scripts and test code, tracked or new but not ignored) with the modules named in the bug backlog's per-module review tracker. It SHALL report every source file that no tracker row names, and every tracker row (not marked retired) whose file no longer exists. A row MAY name several files or a wildcard pattern. The check SHALL run in CI and report its findings in the job log and summary, and SHALL NOT fail the run: a new file may wait for the next review batch.

#### Scenario: A new file without a tracker row
- **WHEN** a change adds a source file and no tracker row names it
- **THEN** the check lists that file as untracked, and CI still passes

#### Scenario: A tracker row whose file is gone
- **WHEN** a file named by a tracker row that is not marked retired is deleted or renamed
- **THEN** the check lists that row's path as gone

#### Scenario: Retired rows and wildcard rows
- **WHEN** a tracker row's path is marked retired, or a row names a wildcard pattern that matches a source file
- **THEN** the retired path is not reported as gone, and the matched file is not reported as untracked
