"""Verify transactional email integration without sending real messages."""
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi import HTTPException

from app.auth import send_otp


class VerificationEmailTests(unittest.TestCase):
    def test_brevo_sends_code_over_https(self):
        with patch.dict(os.environ, {"BREVO_API_KEY": "test-key", "BREVO_SENDER_EMAIL": "sender@example.com"}), \
             patch("app.auth.httpx.post") as post, patch("app.auth.smtplib.SMTP_SSL") as smtp:
            post.return_value.raise_for_status.return_value = None
            send_otp("learner@example.com", "123456")
            args, kwargs = post.call_args
            self.assertEqual(args[0], "https://api.brevo.com/v3/smtp/email")
            self.assertEqual(kwargs["headers"]["api-key"], "test-key")
            self.assertEqual(kwargs["json"]["to"], [{"email": "learner@example.com"}])
            self.assertIn("123456", kwargs["json"]["textContent"])
            smtp.assert_not_called()

    def test_provider_errors_return_generic_message(self):
        request = httpx.Request("POST", "https://api.brevo.com/v3/smtp/email")
        response = httpx.Response(401, request=request, text="sensitive provider detail")
        with patch.dict(os.environ, {"BREVO_API_KEY": "test-key", "BREVO_SENDER_EMAIL": "sender@example.com"}), \
             patch("app.auth.httpx.post", return_value=response):
            with self.assertRaises(HTTPException) as raised:
                send_otp("learner@example.com", "123456")
            self.assertEqual(raised.exception.status_code, 503)
            self.assertNotIn("sensitive provider detail", raised.exception.detail)

    def test_missing_sender_fails_before_network_request(self):
        with patch.dict(os.environ, {"BREVO_API_KEY": "test-key", "BREVO_SENDER_EMAIL": ""}), \
             patch("app.auth.httpx.post") as post:
            with self.assertRaises(HTTPException) as raised:
                send_otp("learner@example.com", "123456")
            self.assertEqual(raised.exception.status_code, 503)
            post.assert_not_called()

    def test_network_failure_returns_generic_message(self):
        with patch.dict(os.environ, {"BREVO_API_KEY": "test-key", "BREVO_SENDER_EMAIL": "sender@example.com"}), \
             patch("app.auth.httpx.post", side_effect=httpx.ConnectError("offline")):
            with self.assertRaises(HTTPException) as raised:
                send_otp("learner@example.com", "123456")
            self.assertEqual(raised.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
