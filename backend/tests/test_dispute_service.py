import sys
import unittest
from datetime import date
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.dispute import generate_dispute_letter


class GenerateDisputeLetterTests(unittest.IsolatedAsyncioTestCase):
    async def test_falls_back_when_model_returns_none(self):
        today = f"{date.today().strftime('%B')} {date.today().day}, {date.today().year}"
        bill = SimpleNamespace(
            id=123,
            parsed_json='{"patient_name":"Jane Doe","hospital":"City Hospital","bill_number":"B-42","doctor":"Amit Shah","date":"2026-04-01"}',
            hospital=None,
            doctor=None,
            patient=None,
            date=None,
            total_amount=4500.0,
            fraud_flags=[],
            items=[],
        )

        with patch("app.services.dispute.openrouter.run_dispute", AsyncMock(return_value=None)):
            letter = await generate_dispute_letter(bill)

        self.assertIn("Jane Doe", letter)
        self.assertIn("City Hospital", letter)
        self.assertIn("B-42", letter)
        self.assertIn(today, letter)
        self.assertIn("Doctor: Amit Shah", letter)
        self.assertIn("Bill Date: April 1, 2026", letter)
        self.assertIn("The dispute is limited to the following selected issues:", letter)

    async def test_falls_back_when_model_raises(self):
        bill = SimpleNamespace(
            id=124,
            parsed_json="{}",
            hospital=None,
            doctor=None,
            patient=None,
            date=None,
            total_amount=None,
            fraud_flags=[],
            items=[],
        )

        with patch("app.services.dispute.openrouter.run_dispute", AsyncMock(side_effect=RuntimeError("boom"))):
            letter = await generate_dispute_letter(bill)

        self.assertTrue(letter.strip())
        self.assertIn("To Whom It May Concern,", letter)


if __name__ == "__main__":
    unittest.main()
