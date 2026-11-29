---
id: S-4-US-2-T-1
story: US-4.2
sprint: 4
assignee: Thalia Eischeid
estimate_hours: 4
---

# Calculate restroom report statuses using report dates and times

## Description

Serves US 4.2 by using report dates and times to update a restroom's busy, broken, and nonexistent statuses. Busy status uses standard deviation to compare how spread out report times are. Broken and nonexistent statuses use reports from five different days instead of only counting the last five reports. This task updates the existing backend report calculation while keeping the information sent to the frontend in the same format. Out of scope are frontend warning banners, changes to the report submission format, scheduled updates to report statuses, and changes to the backend search cache.

## Specs

- `POST /api/restrooms/<restroom_id>/report` continues to accept a nonempty `reports` object with boolean `busy`, `broken`, and/or `nonexistent` fields. It returns HTTP `201` with the updated `restroom`, or HTTP `200` with its `restroomId` when the restroom is deleted.
- `add_restroom_report(restroom_id, reports_val)` in `server/app/mongodb.py` saves timestamped reports and updates the statuses when a report is submitted.
- For `broken` and `nonexistent`, use the five most recent days with reports for that condition. Set the status to `true` only when there are five different days and every report on those days is `true`. A `true` nonexistent status deletes the restroom. Rating and amend activity continue to add a `false` nonexistent report.
- For `busy`, use reports from the past 14 days. Make separate sets of unique minutes of the day for `true` and `false` reports. If both groups have reports, set `busy` to `true` when the population standard deviation of the `true` minutes is greater than that of the `false` minutes. A single unique minute has a standard deviation of zero.
- If only one group has reports from the past 14 days, use that group's value. If the standard deviations are equal or there are no busy reports in the past 14 days, set `busy` to `false`. The cutoff is checked when a report is submitted.
- Use the existing report timestamps to calculate report dates and times.
- `GET /api/restrooms/nearby` and `GET /api/restrooms/nearest` keep their existing response shape. The `reports` object may be absent before the first report. When present, its three status fields are booleans.
- Tests in `server/tests/test_reports.py` use isolated data and a controlled clock. Update existing report tests for the new rules.

## Requirements

- Use the existing report collection and Python standard library.
- Do not add runtime dependencies.
- Keep the existing report endpoint, rate limits, and frontend response fields compatible.
- Do not change the calculation of cleanliness ratings.
- Keep existing backend tests passing.
- Add at least one test for every acceptance criterion.

## Acceptance criteria

1. Five `true` broken reports on the same date do not mark a restroom as broken.
2. Broken reports that are all `true` on each of five distinct latest dates mark the restroom as broken.
3. A `false` broken report on one of the five latest distinct dates makes the broken status `false`.
4. Nonexistent reports that are all `true` on each of five distinct latest dates delete the restroom and return HTTP `200` with its `restroomId`.
5. A `false` nonexistent report on one of the five latest distinct dates prevents deletion.
6. A busy report history sets `busy` to `true` when the `true` minutes have a greater standard deviation than the `false` minutes.
7. A busy report history sets `busy` to `false` when the `true` minutes have an equal or smaller standard deviation than the `false` minutes.
8. A busy report history with `true` reports and no `false` reports from the past 14 days sets `busy` to `true`.
9. Busy reports older than 14 days are excluded from the calculation.
10. Duplicate busy reports at the same minute of the day count as one minute in the `true` or `false` group.
11. A busy report history with `false` reports and no `true` reports from the past 14 days sets `busy` to `false`.
12. A restroom with no busy reports from the past 14 days has `busy` set to `false` when a report is submitted.
