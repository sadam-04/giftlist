from rest_framework import serializers

from .models import GiftUser, Item, WishList


class UserSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = GiftUser
        fields = ["id", "username", "first_name", "last_name"]


class ItemSerializer(serializers.ModelSerializer):
    """Hides claim information from the owner of the wishlist."""

    is_claimed = serializers.SerializerMethodField()
    claimed_by = serializers.SerializerMethodField()

    class Meta:
        model = Item
        fields = [
            "id",
            "wishlist",
            "name",
            "description",
            "url",
            "price",
            "is_claimed",
            "claimed_by",
            "claimed_at",
            "created_at",
        ]
        read_only_fields = ["wishlist", "claimed_at", "created_at"]

    def _viewer_is_owner(self, item):
        request = self.context.get("request")
        return request is not None and item.wishlist.owner_id == request.user.id

    def to_representation(self, item):
        data = super().to_representation(item)
        if self._viewer_is_owner(item):
            data.pop("is_claimed", None)
            data.pop("claimed_by", None)
            data.pop("claimed_at", None)
        return data

    def get_is_claimed(self, item):
        return item.claimed_by_id is not None

    def get_claimed_by(self, item):
        if item.claimed_by is None:
            return None
        return UserSummarySerializer(item.claimed_by).data


class WishListSerializer(serializers.ModelSerializer):
    owner = UserSummarySerializer(read_only=True)
    items = ItemSerializer(many=True, read_only=True)

    class Meta:
        model = WishList
        fields = ["id", "title", "owner", "items", "created_at", "updated_at"]
        read_only_fields = ["created_at", "updated_at"]
