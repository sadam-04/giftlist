from django.contrib.auth import authenticate, login, logout
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import GiftUser, Item, WishList
from .permissions import IsListOwnerOrReadOnly
from .serializers import ItemSerializer, UserSummarySerializer, WishListSerializer


# ---------------------------------------------------------------- auth

@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def get_csrf(request):
    return Response({"detail": "CSRF cookie set"})


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    username = request.data.get("username")
    password = request.data.get("password")
    user = authenticate(request, username=username, password=password)

    if user is None:
        return Response(
            {"detail": "Invalid credentials"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    login(request, user)
    return Response({"username": user.username, "is_staff": user.is_staff})


@api_view(["POST"])
def logout_view(request):
    logout(request)
    return Response({"detail": "Logged out"})


@api_view(["GET"])
def me_view(request):
    return Response({
        "id": request.user.id,
        "username": request.user.username,
        "is_staff": request.user.is_staff,
    })


# ---------------------------------------------------------------- helpers

def all_wishlists():
    """All users share a single group, so every list is visible to everyone."""
    return WishList.objects.select_related("owner").prefetch_related("items__claimed_by")


# ---------------------------------------------------------------- users

class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """Everyone using the app."""

    serializer_class = UserSummarySerializer
    queryset = GiftUser.objects.filter(is_active=True).order_by("username")


# ---------------------------------------------------------------- wishlists

class WishListViewSet(viewsets.ModelViewSet):
    """
    GET    /api/lists/              all lists (?owner=<id|me>)
    POST   /api/lists/              create a list {title}
    GET    /api/lists/<id>/         one list with its items
    PATCH  /api/lists/<id>/         rename (owner only)
    DELETE /api/lists/<id>/         delete (owner only)
    POST   /api/lists/<id>/items/   add an item (owner only)
    """

    serializer_class = WishListSerializer
    permission_classes = [IsAuthenticated, IsListOwnerOrReadOnly]

    def get_queryset(self):
        qs = all_wishlists()
        owner = self.request.query_params.get("owner")
        if owner == "me":
            qs = qs.filter(owner=self.request.user)
        elif owner:
            qs = qs.filter(owner_id=owner)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"])
    def items(self, request, pk=None):
        wishlist = self.get_object()
        if wishlist.owner_id != request.user.id:
            return Response(
                {"detail": "You can only add items to your own lists."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = ItemSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save(wishlist=wishlist)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------- items

class ItemViewSet(
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """
    GET    /api/items/<id>/         one item
    PATCH  /api/items/<id>/         edit (list owner only)
    DELETE /api/items/<id>/         remove (list owner only)
    POST   /api/items/<id>/claim/   claim an item on someone else's list
    DELETE /api/items/<id>/claim/   release your claim
    """

    serializer_class = ItemSerializer
    permission_classes = [IsAuthenticated, IsListOwnerOrReadOnly]

    def get_queryset(self):
        return Item.objects.select_related("wishlist", "claimed_by")

    @action(detail=True, methods=["post", "delete"], permission_classes=[IsAuthenticated])
    def claim(self, request, pk=None):
        item = self.get_object()
        user = request.user

        if item.wishlist.owner_id == user.id:
            return Response(
                {"detail": "You cannot claim items on your own list."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.method == "POST":
            if item.claimed_by_id is not None and item.claimed_by_id != user.id:
                return Response(
                    {"detail": "This item has already been claimed."},
                    status=status.HTTP_409_CONFLICT,
                )
            item.claimed_by = user
            item.claimed_at = timezone.now()
        else:
            if item.claimed_by_id != user.id:
                return Response(
                    {"detail": "You have not claimed this item."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            item.claimed_by = None
            item.claimed_at = None

        item.save(update_fields=["claimed_by", "claimed_at"])
        return Response(ItemSerializer(item, context={"request": request}).data)


# ---------------------------------------------------------------- claims

@api_view(["GET"])
def my_claims_view(request):
    """Items the current user has claimed (their shopping list)."""
    items = (
        Item.objects.filter(claimed_by=request.user)
        .select_related("wishlist__owner", "claimed_by")
        .order_by("wishlist__owner__username", "created_at")
    )
    data = []
    for item in items:
        row = ItemSerializer(item, context={"request": request}).data
        row["wishlist_title"] = item.wishlist.title
        row["owner"] = {"id": item.wishlist.owner_id, "username": item.wishlist.owner.username}
        data.append(row)
    return Response(data)
