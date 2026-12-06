---
id: S-3-US-3-T-2.1
story: US-3.3
sprint: 4
assignee: Heather Hernandez
estimate_hours: 2
---

# Add report warning banner

## Description

NOTE: Continued implementation of task from prior sprint (should have been split into two but wasn't).

This describes the functionality for a reported restroom to show a proper warning to the user so they know what to expect. If a restroom has broken equipment, a banner should appear informing them that the restroom has an equipment issue so they are aware of the problem. Additionally, if a restroom is considered to be busy at the current time of being viewed, it should have a similar banner to inform the user. Restrooms marked as nonexistant get purged by the backend so no banner is needed for those.

## Specs

- Uses the `reports` field on a restroom object to show necesary reports
- Reports are given on initial api loads so no external fetching is necesary

## Requirements

- Should show a descriptive notice about what the issue is
- Should not show up on restrooms with no issues reported
- Dont use any external libraries
- Dont change the api implementation to achieve this task
- Should not make any additional API requests

## Acceptance criteria

1. Notices should appear at the top in a flashy color so users immediately recognize it
2. Since it is not currently outlined in the Figma document, it is considered done when it describes the issue and is approved by the other frontend team member
