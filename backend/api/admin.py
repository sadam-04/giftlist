from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import GiftUser, Item, WishList


admin.site.register(GiftUser, UserAdmin)


class ItemInline(admin.TabularInline):
    model = Item
    extra = 0


@admin.register(WishList)
class WishListAdmin(admin.ModelAdmin):
    list_display = ["title", "owner", "created_at"]
    inlines = [ItemInline]


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ["name", "wishlist", "claimed_by"]
