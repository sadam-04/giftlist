from rest_framework import serializers

from .models import GiftUser, Item


class UserSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = GiftUser
        fields = ["id", "username", "first_name", "last_name"]


class ItemSerializer(serializers.ModelSerializer):
    """Hides claim information from the item's owner."""

    owner = UserSummarySerializer(read_only=True)
    is_claimed = serializers.SerializerMethodField()
    claimed_by = serializers.SerializerMethodField()

    class Meta:
        model = Item
        fields = [
            "id",
            "owner",
            "name",
            "description",
            "url",
            "price",
            "is_claimable",
            "is_claimed",
            "claimed_by",
            "claimed_at",
            "created_at",
        ]
        read_only_fields = ["claimed_at", "created_at"]

    def _viewer_is_owner(self, item):
        request = self.context.get("request")
        return request is not None and item.owner_id == request.user.id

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


class WishListSerializer(UserSummarySerializer):
    """A user together with their list of items."""

    items = serializers.SerializerMethodField()

    class Meta(UserSummarySerializer.Meta):
        fields = UserSummarySerializer.Meta.fields + ["items"]

    def get_items(self, user):
        # items are nested under their owner, so don't repeat the owner on each one
        items = ItemSerializer(user.items.all(), many=True, context=self.context).data
        for item in items:
            item.pop("owner", None)
        return items
