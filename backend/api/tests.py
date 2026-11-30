from rest_framework.test import APITestCase

from .models import GiftUser, Item


class GiftListApiTests(APITestCase):
    def setUp(self):
        self.alice = GiftUser.objects.create_user("alice", password="pw")
        self.bob = GiftUser.objects.create_user("bob", password="pw")
        self.carol = GiftUser.objects.create_user("carol", password="pw")
        self.item = Item.objects.create(owner=self.alice, name="Socks")

    def test_requires_auth(self):
        self.assertEqual(self.client.get("/api/lists/").status_code, 403)

    def test_every_user_has_one_list(self):
        self.client.force_authenticate(self.carol)
        r = self.client.get("/api/lists/")
        self.assertEqual([l["username"] for l in r.data], ["alice", "bob", "carol"])
        self.assertEqual([i["name"] for i in r.data[0]["items"]], ["Socks"])
        self.assertEqual(r.data[1]["items"], [])

        r = self.client.get(f"/api/lists/{self.alice.id}/")
        self.assertEqual(r.data["items"][0]["name"], "Socks")

    def test_add_item_goes_on_my_list(self):
        self.client.force_authenticate(self.bob)
        r = self.client.post("/api/items/", {"name": "Book", "owner": self.alice.id})
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["owner"]["username"], "bob")
        self.assertEqual(self.bob.items.count(), 1)

    def test_claim_flow_and_visibility(self):
        self.client.force_authenticate(self.bob)
        r = self.client.post(f"/api/items/{self.item.id}/claim/")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertTrue(r.data["is_claimed"])

        # carol sees the claim and cannot double-claim or release it
        self.client.force_authenticate(self.carol)
        r = self.client.get(f"/api/lists/{self.alice.id}/")
        self.assertEqual(r.data["items"][0]["claimed_by"]["username"], "bob")
        self.assertEqual(self.client.post(f"/api/items/{self.item.id}/claim/").status_code, 409)
        self.assertEqual(self.client.delete(f"/api/items/{self.item.id}/claim/").status_code, 400)

        # alice (owner) does not see claim status anywhere
        self.client.force_authenticate(self.alice)
        r = self.client.get(f"/api/lists/{self.alice.id}/")
        item = r.data["items"][0]
        for key in ("is_claimed", "claimed_by", "claimed_at"):
            self.assertNotIn(key, item)
        r = self.client.get(f"/api/items/{self.item.id}/")
        self.assertNotIn("is_claimed", r.data)

        # bob's shopping list, then unclaim
        self.client.force_authenticate(self.bob)
        self.assertEqual(len(self.client.get("/api/claims/").data), 1)
        r = self.client.delete(f"/api/items/{self.item.id}/claim/")
        self.assertFalse(r.data["is_claimed"])

    def test_owner_cannot_claim_own_item(self):
        self.client.force_authenticate(self.alice)
        self.assertEqual(self.client.post(f"/api/items/{self.item.id}/claim/").status_code, 400)

    def test_only_owner_edits_items(self):
        self.client.force_authenticate(self.bob)
        self.assertEqual(
            self.client.patch(f"/api/items/{self.item.id}/", {"name": "x"}).status_code, 403
        )
        self.assertEqual(self.client.delete(f"/api/items/{self.item.id}/").status_code, 403)

        self.client.force_authenticate(self.alice)
        r = self.client.patch(f"/api/items/{self.item.id}/", {"name": "Wool socks"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["name"], "Wool socks")

    def test_owner_cannot_set_claim_via_patch(self):
        self.client.force_authenticate(self.alice)
        self.client.patch(f"/api/items/{self.item.id}/", {"claimed_by": self.bob.id})
        self.item.refresh_from_db()
        self.assertIsNone(self.item.claimed_by)

    def test_change_password(self):
        # real session login, so we can check the session survives the change
        self.client.login(username="alice", password="pw")

        r = self.client.post("/api/password/", {"current_password": "wrong", "new_password": "Tr1cky-horse-42"})
        self.assertEqual(r.status_code, 400)
        self.assertIn("incorrect", r.data["detail"])

        r = self.client.post("/api/password/", {"current_password": "pw", "new_password": "123"})
        self.assertEqual(r.status_code, 400)  # rejected by password validators

        r = self.client.post("/api/password/", {"current_password": "pw", "new_password": "Tr1cky-horse-42"})
        self.assertEqual(r.status_code, 200, r.data)
        self.alice.refresh_from_db()
        self.assertTrue(self.alice.check_password("Tr1cky-horse-42"))
        self.assertEqual(self.client.get("/api/me/").status_code, 200)  # still logged in
