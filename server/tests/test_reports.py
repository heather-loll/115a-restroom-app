"""
Tests date-based restroom report statuses using an in-memory database.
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

    def submit_five_days_with_extra_report(self, condition):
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
        response = self.submit_five_days_with_extra_report("broken")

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
        response = self.submit_five_days_with_extra_report("nonexistent")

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


if __name__ == "__main__":
    unittest.main()
