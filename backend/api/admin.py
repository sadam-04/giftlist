from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import GiftUser, Item


class ItemInline(admin.TabularInline):
    model = Item
    fk_name = "owner"
    extra = 0


@admin.register(GiftUser)
class GiftUserAdmin(UserAdmin):
    inlines = [ItemInline]


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ["name", "owner", "claimed_by"]
    list_filter = ["owner"]
