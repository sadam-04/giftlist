from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsListOwnerOrReadOnly(BasePermission):
    # grant access (return True) only if this user owns the wishlist

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        wishlist = getattr(obj, "wishlist", obj)
        return wishlist.owner_id == request.user.id
