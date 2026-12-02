"""
Tests restroom report statuses based on dates and times using an in-memory database.
Run with: python -m unittest discover -s tests in the virtual environment.
"""

import unittest
from datetime import datetime, timedelta
from unittest.mock import patch

import mongomock_ng

from app import create_app


class RestroomReportDateTests(unittest.TestCase):
    def setUp(self):
        # each test gets its own fake database and does not touch real data.
        database = mongomock_ng.MongoClient().db
        self.restrooms = database.restrooms
        self.ratings = database.restroom_ratings
        self.reports = database.restroom_reports
        self.app = create_app(
            {
                "TESTING": True,
                "RESTROOMS_COLLECTION": self.restrooms,
                "RATINGS_COLLECTION": self.ratings,
                "REPORTS_COLLECTION": self.reports,
                # rate limiting has its own tests and must not block this setup.
                "RATELIMIT_ENABLED": False,
            }
        )
        self.client = self.app.test_client()
        self.restroom_id = "test-restroom"
        self.now = datetime(2026, 11, 28, 12, 0)
        self.restrooms.insert_one(
            {
                "restroomId": self.restroom_id,
                "name": "Test restroom",
                "geometry": {
                    "type": "Point",
                    "coordinates": [-122.0308, 36.9749],
                },
            }
        )

    def submit_report(self, condition, status, report_time):
        # control the existing clock so each report has the requested date.
        with patch("app.mongodb.time.time", return_value=report_time.timestamp()):
            return self.client.post(
                f"/api/restrooms/{self.restroom_id}/report",
                json={"reports": {condition: status}},
            )

    def setup_five_report_days(self, condition):
        # prepare earlier reports without triggering deletion during setup.
        # the older false report is last in storage order, but it must be
        # ignored because its date is outside the five most recent dates.
        history = {"restroomId": self.restroom_id, "busy": [], "broken": [], "nonexistent": []}
        history[condition] = [
            {"status": True, "timestamp": self.now - timedelta(days=days_ago)}
            for days_ago in (4, 3, 2, 1, 0)
        ]
        history[condition].append(
            {"status": False, "timestamp": self.now - timedelta(days=6)}
        )
        report_id = self.reports.insert_one(history).inserted_id
        self.restrooms.update_one(
            {"restroomId": self.restroom_id},
            {"$set": {"reports": {"busy": False, "broken": False,
                                  "nonexistent": False, "data": report_id}}},
        )
        return self.submit_report(condition, True, self.now + timedelta(minutes=1))

    def test_s_4_us_2_t_1_same_day_broken_reports_do_not_confirm(self):
        # criterion 1: five `true` broken reports on same date do not mark as broken.
        for minute in range(5):
            response = self.submit_report(
                "broken", True, self.now + timedelta(minutes=minute)
            )

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["broken"])

    def test_s_4_us_2_t_1_five_true_days_confirm_broken(self):
        # criterion 2: broken reports that are all `true` on each of five distinct
        # latest dates mark the restroom as broken.
        response = self.setup_five_report_days("broken")

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.get_json()["restroom"]["reports"]["broken"])

    def test_s_4_us_2_t_1_false_report_on_latest_day_prevents_broken(self):
        # criterion 3: a `false` broken report on one of the five latest distinct dates
        # makes the broken status `false`.
        for days_ago in (4, 3, 2, 1):
            self.submit_report("broken", True, self.now - timedelta(days=days_ago))
        self.submit_report("broken", False, self.now)
        for minute in range(1, 6):
            response = self.submit_report(
                "broken", True, self.now + timedelta(minutes=minute)
            )

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["broken"])

    def test_s_4_us_2_t_1_five_true_days_delete_nonexistent_restroom(self):
        # criterion 4: nonexistent reports that are all `true` on each of five distinct
        # latest dates delete the restroom and return HTTP `200` with its `restroomId`.
        response = self.setup_five_report_days("nonexistent")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["restroom"], {"restroomId": self.restroom_id})
        self.assertIsNone(self.restrooms.find_one({"restroomId": self.restroom_id}))

    def test_s_4_us_2_t_1_false_report_on_latest_day_prevents_deletion(self):
        # criterion 5: a `false` nonexistent report on one of the five latest distinct
        # dates prevents deletion.
        for days_ago in (4, 3, 2, 1):
            self.submit_report("nonexistent", True, self.now - timedelta(days=days_ago))
        self.submit_report("nonexistent", False, self.now)
        for minute in range(1, 6):
            response = self.submit_report(
                "nonexistent", True, self.now + timedelta(minutes=minute)
            )

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["nonexistent"])
        self.assertIsNotNone(self.restrooms.find_one({"restroomId": self.restroom_id}))

    def add_busy_history(self, entries):
        # prepare report history with chosen times without making real requests.
        history = {
            "restroomId": self.restroom_id,
            "busy": [{"status": status, "timestamp": timestamp} for status, timestamp in entries],
            "broken": [],
            "nonexistent": [],
        }
        report_id = self.reports.insert_one(history).inserted_id
        self.restrooms.update_one(
            {"restroomId": self.restroom_id},
            {"$set": {"reports": {"busy": False, "broken": False,
                                  "nonexistent": False, "data": report_id}}},
        )

    def test_s_4_us_2_t_1_busy_when_true_times_are_more_spread_out(self):
        # criterion 6: a busy report history sets `busy` to `true` when the `true`
        # minutes have a greater standard deviation than the `false` minutes.
        self.add_busy_history([
            (True, self.now.replace(hour=1)),
            (True, self.now.replace(hour=23) - timedelta(days=1)),
            (False, self.now.replace(hour=11, minute=50)),
            (False, self.now.replace(hour=11, minute=55)),
        ])
        response = self.submit_report("busy", False, self.now)

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_busy_is_false_for_smaller_deviation(self):
        # criterion 7: a busy report history sets `busy` to `false` when the `true`
        # minutes have an equal or smaller standard deviation than the `false` minutes.
        midnight = self.now.replace(hour=0, minute=0)
        entries = [(False, midnight + timedelta(minutes=m)) for m in (480, 780)]
        entries += [(True, midnight + timedelta(minutes=600))] * 4
        self.add_busy_history(entries)
        response = self.submit_report("busy", True, self.now.replace(hour=14))
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_busy_is_false_for_equal_deviations(self):
        # criterion 7: a busy report history sets `busy` to `false` when the `true`
        # minutes have an equal or smaller standard deviation than the `false` minutes.
        midnight = self.now.replace(hour=0, minute=0)
        entries = [(False, midnight + timedelta(minutes=m)) for m in (600, 840)]
        entries += [(True, midnight + timedelta(minutes=600))] * 4
        self.add_busy_history(entries)
        response = self.submit_report("busy", True, self.now.replace(hour=14))

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_only_true_reports_mark_busy(self):
        # criterion 8: a busy report history with `true` reports and no `false` reports
        # from the past 14 days sets `busy` to `true`.
        self.add_busy_history([(True, self.now - timedelta(days=1))])
        response = self.submit_report("busy", True, self.now)

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_busy_ignores_reports_older_than_14_days(self):
        # criterion 9: busy reports older than 14 days are excluded from the calculation.
        midnight = self.now.replace(hour=0, minute=0)
        self.add_busy_history([
            (False, midnight + timedelta(hours=1)),
            (False, midnight + timedelta(hours=11)),
            (True, midnight + timedelta(hours=10)),
            (True, midnight + timedelta(hours=11, minutes=30)),
            (True, midnight + timedelta(hours=11, minutes=30) - timedelta(days=15)),
            (True, midnight + timedelta(hours=23) - timedelta(days=15)),
        ])
        response = self.submit_report("busy", True, self.now)

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_busy_counts_each_minute_once_per_group(self):
        # criterion 10: duplicate busy reports at the same minute of the day count as
        # one minute in the `true` or `false` group.
        midnight = self.now.replace(hour=0, minute=0)
        entries = [(False, midnight + timedelta(hours=10, minutes=40))]
        entries += [(True, midnight + timedelta(hours=11))] * 4
        entries += [(True, midnight + timedelta(hours=10)),
                    (True, midnight + timedelta(hours=12) - timedelta(days=1))]
        self.add_busy_history(entries)
        response = self.submit_report("busy", False, self.now)

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_only_false_reports_are_not_busy(self):
        # criterion 11: a busy report history with `false` reports and no `true`
        # reports from the past 14 days sets `busy` to `false`.
        # older true reports must not override the recent false report.
        self.add_busy_history(
            [(False, self.now - timedelta(hours=1))]
            + [(True, self.now - timedelta(days=15))] * 5
        )
        response = self.submit_report("broken", False, self.now)

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_no_recent_busy_reports_show_no_warning(self):
        # criterion 12: a restroom with no busy reports from the past 14 days
        # has `busy` set to `false` when a report is submitted.
        self.add_busy_history([(True, self.now - timedelta(days=15))] * 5)
        response = self.submit_report("broken", False, self.now)

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.get_json()["restroom"]["reports"]["busy"])

    def test_s_4_us_2_t_1_successful_report_returns_boolean_statuses(self):
        # regression test: a successful report keeps the existing response format.
        response = self.submit_report("busy", True, self.now)

        self.assertEqual(response.status_code, 201)
        restroom = response.get_json()["restroom"]
        self.assertEqual(restroom["restroomId"], self.restroom_id)
        for condition in ("busy", "broken", "nonexistent"):
            self.assertIsInstance(restroom["reports"][condition], bool)


if __name__ == "__main__":
    unittest.main()
