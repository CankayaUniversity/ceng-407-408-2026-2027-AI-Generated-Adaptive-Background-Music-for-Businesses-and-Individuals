"""Checks for the /api/social endpoints. Run: uv run python -m unittest discover -s tests"""

import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from fastapi.testclient import TestClient

from demo import store
from demo.main import app


class SocialTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(self.folder.cleanup)
        original = store.DATA_DIR
        store.DATA_DIR = Path(self.folder.name)
        self.addCleanup(setattr, store, "DATA_DIR", original)

    def account(self, username="karya", **extra) -> TestClient:
        client = TestClient(app)
        body = {"name": "Karya", "username": username, "kind": "person", "genres": ["Jazz"]}
        response = client.post("/api/social/onboarding", json=body | extra)
        self.assertEqual(response.status_code, 201, response.text)
        return client

    def ok(self, response, status=200):
        self.assertEqual(response.status_code, status, response.text)
        return response.json() if response.content else None

    def test_parallel_requests_on_worker_threads(self):
        """A page fires several requests at once; they land on different threads."""
        first = self.account()
        with TestClient(app) as client:
            client.cookies = first.cookies
            paths = ["home", "library", "explore", "me", "history", "notifications"] * 10
            with ThreadPoolExecutor(12) as pool:
                codes = set(pool.map(lambda p: client.get(f"/api/social/{p}").status_code, paths))
        self.assertEqual(codes, {200})

    def test_lyrics(self):
        client = self.account()
        lyrics = self.ok(client.get("/api/social/tracks/s01"))["track"]["lyrics"]
        self.assertEqual([line["at"] for line in lyrics], sorted(line["at"] for line in lyrics))
        self.assertTrue(lyrics[0]["text"])
        self.assertEqual(self.ok(client.get("/api/social/tracks/s04"))["track"]["lyrics"], [])

    def test_sample_audio_can_be_seeked(self):
        client = self.account()
        response = client.get("/api/social/tracks/s01/audio", headers={"Range": "bytes=100-199"})
        self.assertEqual((response.status_code, len(response.content)), (206, 100))

    def test_needs_an_account(self):
        client = TestClient(app)
        self.ok(client.get("/api/social/me"), 401)
        self.assertEqual(len(self.ok(client.get("/api/social/suggestions"))), 5)

    def test_onboarding_and_pages(self):
        client = self.account(follow=["sample_kahve"])
        me = self.ok(client.get("/api/social/me"))
        self.assertEqual((me["following"], me["followers"], me["unread"]), (1, 1, 2))
        home = self.ok(client.get("/api/social/home"))
        self.assertTrue(home["following"] and home["forYou"])
        self.assertTrue(self.ok(client.get("/api/social/search?q=jazz"))["tracks"])
        self.assertEqual(self.ok(client.get("/api/social/search?q=%25"))["tracks"], [])
        self.assertIn("Jazz", self.ok(client.get("/api/social/explore"))["genres"])
        self.assertEqual(
            self.ok(
                client.post(
                    "/api/social/onboarding",
                    json={"name": "x", "username": "karya", "kind": "person"},
                ),
                409,
            )["detail"],
            "That username is taken",
        )

    def test_library_playlist_history(self):
        client = self.account()
        self.assertTrue(self.ok(client.put("/api/social/tracks/s01/like"))["isLiked"])
        made = self.ok(client.post("/api/social/playlists", json={"title": "Mine"}), 201)
        self.ok(client.put(f"/api/social/playlists/{made['id']}/tracks/s01"), 204)
        self.ok(client.put(f"/api/social/playlists/{made['id']}/tracks/s02"), 204)
        page = self.ok(client.get(f"/api/social/playlists/{made['id']}"))
        self.assertEqual([t["id"] for t in page["tracks"]], ["s01", "s02"])
        library = self.ok(client.get("/api/social/library"))
        self.assertEqual((len(library["liked"]), len(library["playlists"])), (1, 1))
        self.ok(client.post("/api/social/tracks/s01/play"), 204)
        self.assertEqual(len(self.ok(client.get("/api/social/history"))), 1)
        self.ok(client.delete("/api/social/history"), 204)
        self.assertEqual(self.ok(client.get("/api/social/history")), [])
        audio = client.get("/api/social/tracks/s01/audio")
        self.assertEqual(audio.content[:4], b"RIFF")

    def test_others_cannot_edit_and_block_hides(self):
        first = self.account()
        other = self.account("other")
        made = self.ok(first.post("/api/social/playlists", json={"title": "Mine"}), 201)
        self.ok(other.delete(f"/api/social/playlists/{made['id']}"), 404)
        self.ok(other.patch("/api/social/tracks/s01", json={"isPublic": False}), 404)
        self.ok(first.put("/api/social/users/sample_kahve/follow"), 204)
        self.ok(first.put("/api/social/users/sample_kahve/block"), 204)
        profile = self.ok(first.get("/api/social/users/sample_kahve"))
        self.assertTrue(profile["isHidden"])
        self.assertEqual(profile["person"]["isFollowing"], False)
        self.ok(first.get("/api/social/tracks/s01"), 404)
        self.ok(first.put("/api/social/users/sample_kahve/follow"), 409)
        self.ok(first.delete("/api/social/users/sample_kahve/block"), 204)
        self.ok(first.get("/api/social/tracks/s01"))

    def test_private_profile(self):
        hidden = self.account("shy")
        self.ok(
            hidden.put(
                "/api/social/me/settings",
                json={
                    "privateProfile": True,
                    "showHistory": True,
                    "emailNews": False,
                    "notifyFollowers": True,
                },
            )
        )
        self.assertTrue(self.ok(self.account("other").get("/api/social/users/shy"))["isHidden"])

    def test_private_songs_are_hidden_and_history_can_be_off(self):
        hidden, other = self.account("shy"), self.account("other")
        made = self.ok(hidden.post("/api/social/playlists", json={"title": "Secretlist"}), 201)
        settings = {
            "privateProfile": True,
            "showHistory": False,
            "emailNews": False,
            "notifyFollowers": True,
        }
        store.save_track(b"ID3", prompt="p", length_ms=60_000, instrumental=True, title="Secret")
        self.ok(hidden.post("/api/social/sync", json={}))
        self.ok(hidden.put("/api/social/me/settings", json=settings))
        found = self.ok(other.get("/api/social/search?q=Secret"))
        self.assertEqual((found["tracks"], found["playlists"]), ([], []))
        self.ok(other.get(f"/api/social/playlists/{made['id']}"), 404)
        self.ok(other.put("/api/social/users/shy/follow"), 204)
        self.assertTrue(self.ok(other.get("/api/social/search?q=Secret"))["tracks"])
        self.ok(hidden.post("/api/social/tracks/s01/play"), 204)
        self.assertEqual(self.ok(hidden.get("/api/social/history")), [])

    def test_generated_song_export_and_delete(self):
        client = self.account()
        entry = store.save_track(
            b"ID3fake", prompt="p", length_ms=60_000, instrumental=True, title="Fresh", summary="s"
        )
        mood = {entry["id"]: {"valence": 0.1, "energy": 0.2, "texture": 0.3}}
        self.assertEqual(
            self.ok(client.post("/api/social/sync", json={"moods": mood})), {"added": 1}
        )
        self.assertEqual(self.ok(client.post("/api/social/sync", json={})), {"added": 0})
        self.assertEqual(client.get(f"/api/social/tracks/{entry['id']}/audio").content, b"ID3fake")
        export = self.ok(client.get("/api/social/me/export"))
        self.assertEqual(export["tracks"][0]["title"], "Fresh")
        self.ok(client.delete("/api/social/me"), 204)
        self.ok(client.get("/api/social/me"), 401)
        self.assertFalse((store.DATA_DIR / "library" / f"{entry['id']}.mp3").exists())

    def test_report_and_contact(self):
        client = self.account()
        self.ok(
            client.post(
                "/api/social/reports",
                json={"targetType": "track", "targetId": "s01", "reason": "spam"},
            ),
            201,
        )
        self.ok(
            client.post(
                "/api/social/contact",
                json={"email": "a@b.co", "subject": "Hi", "body": "Hello there"},
            ),
            201,
        )
        self.ok(
            client.post(
                "/api/social/contact",
                json={"email": "nope", "subject": "Hi", "body": "Hello there"},
            ),
            422,
        )


if __name__ == "__main__":
    unittest.main()
