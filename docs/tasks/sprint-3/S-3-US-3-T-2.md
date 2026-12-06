---
id: S-3-US-3-T-2
story: US-3.3
sprint: 3
assignee: Heather Hernandez
estimate_hours: 2
---

# Add report buttons to frontend

## Description

Implements US 3.3 by adding report functionality to restroom sheets. This allows users to mark the restroom under the 3 accepted report types on the backend which are "busy", "broken", and "nonexistant". Each user may submit one report of each type per restroom, which is handled on the frontend by storing the rating status in MMKV persistent storage to know which rating options to disable in the future.

## Specs

- "Busy" report posts to `POST /api/restrooms/<restroom_id>/reports` with `{busy: <boolean>}` value for reports.
- "Broken" report posts to `POST /api/restrooms/<restroom_id>/reports` with `{broken: <boolean>}` value for reports.
- "Nonexistant" report posts to `POST /api/restrooms/<restroom_id>/reports` with `{nonexistant: <boolean>}` value for reports.

## Requirements

- Uses the backend API as documented to submit reports to the database via an API wraper function
- Uses MMKV for persistent data storage
- Shows a "yes" and "no" option for each of the report types
- Does not modify any backend code to get the feature to work
- Shows a toast to signal that the rating was submitted

## Acceptance criteria

1. Shows report options on each restroom sheet
2. Allows user to pick yes or no
3. Submits those reports to the API
4. Shows feedback to user
5. Doesn't allow user to submit a second report for the same field
