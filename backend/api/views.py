from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import GiftUser, Item
from .permissions import IsOwnerOrReadOnly
from .serializers import ItemSerializer, WishListSerializer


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


@api_view(["POST"])
def change_password_view(request):
    current = request.data.get("current_password") or ""
    new = request.data.get("new_password") or ""
    user = request.user

    if not user.check_password(current):
        return Response(
            {"detail": "Current password is incorrect."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        # runs AUTH_PASSWORD_VALIDATORS (length, common passwords, etc.)
        validate_password(new, user=user)
    except ValidationError as e:
        return Response({"detail": " ".join(e.messages)}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new)
    user.save(update_fields=["password"])
    # changing the password invalidates sessions; keep this one logged in
    update_session_auth_hash(request, user)
    return Response({"detail": "Password changed"})


@api_view(["GET"])
def me_view(request):
    return Response({
        "id": request.user.id,
        "username": request.user.username,
        "is_staff": request.user.is_staff,
    })


# ---------------------------------------------------------------- wishlists

class WishListViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Every user has exactly one list, so a list is identified by its owner's user id.

    GET    /api/lists/              every user's list
    GET    /api/lists/<user_id>/    one user's list
    """

    serializer_class = WishListSerializer

    def get_queryset(self):
        return (
            GiftUser.objects.filter(is_active=True)
            .prefetch_related("items__claimed_by")
            .order_by("username")
        )


# ---------------------------------------------------------------- items

class ItemViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """
    POST   /api/items/              add an item to my list
    GET    /api/items/<id>/         one item
    PATCH  /api/items/<id>/         edit (owner only) (TODO)
    DELETE /api/items/<id>/         remove (owner only)
    POST   /api/items/<id>/claim/   claim an item on someone else's list
    DELETE /api/items/<id>/claim/   release your claim
    """

    serializer_class = ItemSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]
    queryset = Item.objects.select_related("owner", "claimed_by")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post", "delete"], permission_classes=[IsAuthenticated])
    def claim(self, request, pk=None):
        item = self.get_object()
        user = request.user

        if item.owner_id == user.id:
            return Response(
                {"detail": "You cannot claim items on your own list."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not item.is_claimable:
            return Response(
                {"detail": "This item is not claimable."},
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
        .select_related("owner", "claimed_by")
        .order_by("owner__username", "created_at")
    )
    return Response(ItemSerializer(items, many=True, context={"request": request}).data)
