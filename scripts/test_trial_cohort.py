"""Offline checks for registry paging, name screening and study identity."""
import json
import unittest
from pathlib import Path
from unittest.mock import Mock

from trial_cohort import analyze, collect, screen

SOURCE = Path(__file__).resolve().parents[1] / "public/data/trial-cohort/2026-12-16/source.json"


class TrialCohort(unittest.TestCase):
    def test_paging_and_count_on_first_page_only(self):
        version = {"dataTimestamp": "2026-12-16"}
        fetch = Mock(side_effect=[version, {"studies": [1], "totalCount": 2, "nextPageToken": "x+y"},
                                  {"studies": [2]}, version])
        self.assertEqual(collect(fetch)["studies"], [1, 2])
        self.assertIn("pageToken=x%2By", fetch.call_args_list[2].args[0])

    def test_incomplete_or_changed_result(self):
        for responses in [
            [{}, {"studies": [1], "totalCount": 2}],
            [{}, {"studies": [1], "totalCount": 1}, {"dataTimestamp": "changed"}],
            [{}, {"studies": [1], "totalCount": 3, "nextPageToken": "x"},
             {"studies": [2], "nextPageToken": "x"}],
        ]:
            with self.assertRaises(ValueError):
                collect(Mock(side_effect=responses))

    def test_whole_names_and_control_labels(self):
        for name in ["placebo matching semaglutide", "TIRZEPATIDE dummy", "sham teriparatide",
                     "semaglutideX", "brand only"]:
            self.assertEqual(screen([{"type": "DRUG", "name": name}])[0], [])
        self.assertEqual(screen([{"type": "OTHER", "name": "Tesamorelin"}])[2], "other_intervention_type")

    def test_multiple_matches(self):
        items = [{"type": "DRUG", "name": "Semaglutide / tirzepatide"},
                 {"type": "BIOLOGICAL", "name": "SEMAGLUTIDE"},
                 {"type": "DRUG", "name": "Placebo for teriparatide"}]
        self.assertEqual(screen(items)[0], ["semaglutide", "tirzepatide"])

    def test_reject_duplicate_id(self):
        raw = json.loads(SOURCE.read_bytes())
        raw["studies"][1] = raw["studies"][0]
        with self.assertRaisesRegex(ValueError, "duplicate"):
            analyze(raw)

    def test_frozen_denominators(self):
        rows, decisions, summary = analyze(json.loads(SOURCE.read_bytes()))
        self.assertEqual((len(decisions), len(rows), summary["multiple_compounds"]), (1075, 899, 24))
        for field in ("by_phase", "by_status", "by_first_posted_year"):
            self.assertEqual(sum(summary[field].values()), len(rows))
        self.assertEqual(sum(summary["by_compound"].values()), 923)
        self.assertEqual(len({r["nct_id"] for r in rows}), len(rows))


if __name__ == "__main__":
    unittest.main()
