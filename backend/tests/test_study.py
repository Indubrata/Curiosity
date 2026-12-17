import unittest
from unittest.mock import patch
from types import SimpleNamespace
import json

from app.generation import answer_generator as generator


class StudyTests(unittest.TestCase):
    def generate(self, quote):
        chunk = dict(text="The sky is blue.", metadata=dict(document_id="abc", source="sky.pdf", page=7))
        response = SimpleNamespace(text=json.dumps(dict(sufficient=True, items=[
            dict(front="Sky colour?", back="Blue", source=1, quote=quote)])))
        with patch.object(generator, "retrieve_chunks", return_value=[chunk]), patch.object(
            generator, "groq_completion", return_value=response.text
        ):
            return generator.study("Sky", ["abc"], "Flashcards", "Beginner", [])

    def test_citation(self):
        result = self.generate("sky is blue")
        self.assertEqual(result["sources"][0]["page"], 7)
        self.assertEqual(result["items"][0]["cite"], "S1")

    def test_invented_quote(self):
        with self.assertRaises(ValueError):
            self.generate("sky is green")

    def test_invalid_item_does_not_discard_supported_items(self):
        chunk = dict(text="A linked list has connected nodes.", metadata=dict(document_id="abc", source="lists.pdf", page=4))
        response = json.dumps(dict(sufficient=True, items=[
            dict(front="Definition", back="Connected nodes", source=1, quote="linked list has connected nodes"),
            dict(front="Unsupported", back="Wrong", source=1, quote="not in the passage"),
        ]))
        with patch.object(generator, "retrieve_chunks", return_value=[chunk]), patch.object(generator, "groq_completion", return_value=response):
            result = generator.study("Explain linked lists", ["abc"], "Tutor", "Intermediate", [])
        self.assertEqual(len(result["items"]), 1)
        self.assertEqual(result["sources"][0]["page"], 4)

    def test_reader_and_modes(self):
        from app import main, auth
        from fastapi.testclient import TestClient
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from uuid import uuid4
        import pymupdf
        api = TestClient(main.app, headers={"X-Requested-With":"RAG-SLCM"})
        doc_id = str(uuid4())
        with TemporaryDirectory() as root, patch.object(main, "UPLOAD_DIR", Path(root)), patch.object(auth, "DB_PATH", Path(root) / "accounts.sqlite3"):
            api.post("/auth/register", json={"user_id":"study-user", "password":"test-password-123", "confirm_password":"test-password-123", "name":"Student"})
            auth.claim("study-user", "document", doc_id)
            with pymupdf.open() as pdf:
                pdf.new_page()
                pdf.save(str(Path(root) / (doc_id + "_notes.pdf")))
            response = api.get(f"/documents/{doc_id}/pdf")
            self.assertEqual(response.headers["content-type"], "application/pdf")
            self.assertTrue(response.content.startswith(b"%PDF"))
            self.assertEqual(api.get(f"/documents/{uuid4()}/pdf").status_code, 404)
            with patch.object(generator, "retrieve_chunks", return_value=[]):
                for mode in generator.Mode.__args__:
                    response = api.post("/chat/ask", json={"mode":mode, "question":"Test", "document_ids":[doc_id]})
                    self.assertTrue(response.json()["insufficient"])
