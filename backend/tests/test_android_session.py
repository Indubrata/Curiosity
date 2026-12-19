"""Verify the Android session-cookie exception without changing web cookies."""
import os
import sqlite3
import unittest
from unittest.mock import patch

from fastapi import HTTPException, Request, Response

from app.auth import issue_session


class AndroidSessionTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("CREATE TABLE sessions (token TEXT, user_id TEXT, expires REAL)")

    def issue(self, origin=None):
        headers = [(b"origin", origin.encode())] if origin else []
        request = Request({"type": "http", "method": "POST", "path": "/auth/login", "headers": headers})
        response = Response()
        issue_session(self.db, "student@example.com", request, response)
        return response.headers["set-cookie"].lower()

    def test_android_cookie_is_secure_and_cross_site(self):
        with patch.dict(os.environ, {"COOKIE_SECURE": "true", "ANDROID_ALLOWED_ORIGIN": "https://localhost"}):
            cookie = self.issue("https://localhost")
            self.assertIn("samesite=none", cookie)
            self.assertIn("secure", cookie)
            self.assertIn("httponly", cookie)
            self.assertIn("samesite=strict", self.issue("https://example.com"))
            self.assertIn("samesite=strict", self.issue())

    def test_android_cookie_requires_https(self):
        with patch.dict(os.environ, {"COOKIE_SECURE": "false", "ANDROID_ALLOWED_ORIGIN": "https://localhost"}):
            with self.assertRaises(HTTPException):
                self.issue("https://localhost")


if __name__ == "__main__":
    unittest.main()
