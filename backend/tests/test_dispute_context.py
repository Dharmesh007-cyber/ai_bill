import sys
import unittest
from datetime import date
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.dispute import build_dispute_context, generate_dispute_letter


class DisputeContextTests(unittest.IsolatedAsyncioTestCase):
    def test_selected_issues_override_other_flags(self):
        today = f"{date.today().strftime('%B')} {date.today().day}, {date.today().year}"
        bill = SimpleNamespace(
            id=201,
            parsed_json='{"patient_name":"Jane Doe","hospital":"City Hospital","doctor":"Amit Shah","date":"2026-04-01"}',
            hospital=None,
            doctor=None,
            patient=None,
            date=None,
            total_amount=5000.0,
            fraud_flags=[SimpleNamespace(rule="duplicate", detail="Duplicate room charge")],
            items=[SimpleNamespace(description="MRI", total_price=2500.0, unit_price=2500.0)],
        )
        selected_issues = [SimpleNamespace(title="Incorrect consultation fee", detail="The consultation was not provided.")]

        context = build_dispute_context(bill, selected_issues=selected_issues)

        self.assertIn("Use only the selected dispute issues listed below.", context)
        self.assertIn("Incorrect consultation fee", context)
        self.assertIn(f"Letter date must appear clearly near the top as: {today}", context)
        self.assertIn("- Doctor name must appear clearly near the top as: Amit Shah", context)
        self.assertIn("- Bill date must appear clearly as: April 1, 2026", context)
        self.assertNotIn("Duplicate room charge", context)
        self.assertNotIn("MRI", context)

    async def test_fallback_letter_uses_only_selected_issues(self):
        bill = SimpleNamespace(
            id=202,
            parsed_json='{"patient_name":"Jane Doe","hospital":"City Hospital"}',
            hospital=None,
            doctor=None,
            patient=None,
            date=None,
            total_amount=5000.0,
            fraud_flags=[SimpleNamespace(rule="duplicate", detail="Duplicate room charge")],
            items=[SimpleNamespace(description="MRI", total_price=2500.0, unit_price=2500.0)],
        )
        selected_issues = [SimpleNamespace(title="Incorrect consultation fee", detail="The consultation was not provided.")]

        with unittest.mock.patch("app.services.dispute.openrouter.run_dispute", unittest.mock.AsyncMock(return_value=None)):
            letter = await generate_dispute_letter(bill, selected_issues=selected_issues)

        self.assertIn("Incorrect consultation fee", letter)
        self.assertNotIn("Duplicate room charge", letter)
        self.assertNotIn("MRI", letter)


if __name__ == "__main__":
    unittest.main()
