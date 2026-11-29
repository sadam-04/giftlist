from rest_framework.test import APITestCase

from .models import GiftUser, Item, WishList


class GiftListApiTests(APITestCase):
    def setUp(self):
        self.alice = GiftUser.objects.create_user("alice", password="pw")
        self.bob = GiftUser.objects.create_user("bob", password="pw")
        self.carol = GiftUser.objects.create_user("carol", password="pw")

        self.alice_list = WishList.objects.create(
            owner=self.alice, title="Alice xmas"
        )
        self.item = Item.objects.create(wishlist=self.alice_list, name="Socks")

    def test_requires_auth(self):
        self.assertEqual(self.client.get("/api/lists/").status_code, 403)

    def test_create_list_and_item(self):
        self.client.force_authenticate(self.bob)
        r = self.client.post("/api/lists/", {"title": "Bob"})
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["owner"]["username"], "bob")

        r = self.client.post(f"/api/lists/{r.data['id']}/items/", {"name": "Book"})
        self.assertEqual(r.status_code, 201, r.data)

    def test_cannot_add_items_to_others_list(self):
        self.client.force_authenticate(self.bob)
        r = self.client.post(f"/api/lists/{self.alice_list.id}/items/", {"name": "x"})
        self.assertEqual(r.status_code, 403)

    def test_everyone_sees_all_lists(self):
        self.client.force_authenticate(self.carol)
        r = self.client.get("/api/lists/")
        self.assertEqual([l["title"] for l in r.data], ["Alice xmas"])
        r = self.client.get("/api/lists/", {"owner": "me"})
        self.assertEqual(r.data, [])

    def test_claim_flow_and_visibility(self):
        self.client.force_authenticate(self.bob)
        r = self.client.post(f"/api/items/{self.item.id}/claim/")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertTrue(r.data["is_claimed"])

        # carol sees the claim and cannot double-claim
        self.client.force_authenticate(self.carol)
        r = self.client.get(f"/api/lists/{self.alice_list.id}/")
        self.assertEqual(r.data["items"][0]["claimed_by"]["username"], "bob")
        self.assertEqual(self.client.post(f"/api/items/{self.item.id}/claim/").status_code, 409)
        self.assertEqual(self.client.delete(f"/api/items/{self.item.id}/claim/").status_code, 400)

        # alice (owner) does not see claim status anywhere
        self.client.force_authenticate(self.alice)
        r = self.client.get(f"/api/lists/{self.alice_list.id}/")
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
        self.assertEqual(self.client.delete(f"/api/lists/{self.alice_list.id}/").status_code, 403)

        self.client.force_authenticate(self.alice)
        r = self.client.patch(f"/api/items/{self.item.id}/", {"name": "Wool socks"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["name"], "Wool socks")

    def test_owner_cannot_set_claim_via_patch(self):
        self.client.force_authenticate(self.alice)
        self.client.patch(f"/api/items/{self.item.id}/", {"claimed_by": self.bob.id})
        self.item.refresh_from_db()
        self.assertIsNone(self.item.claimed_by)

    def test_users(self):
        self.client.force_authenticate(self.alice)
        r = self.client.get("/api/users/")
        self.assertEqual([u["username"] for u in r.data], ["alice", "bob", "carol"])
