from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("lists", views.WishListViewSet, basename="wishlist")
router.register("items", views.ItemViewSet, basename="item")

urlpatterns = [
    path("csrf/", views.get_csrf, name="api-csrf"),
    path("login/", views.login_view, name="api-login"),
    path("logout/", views.logout_view, name="api-logout"),
    path("me/", views.me_view, name="api-me"),
    path("password/", views.change_password_view, name="api-password"),
    path("claims/", views.my_claims_view, name="api-claims"),
    path("", include(router.urls)),
]
