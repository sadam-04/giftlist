import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    """Each user now has exactly one list, so items belong directly to a user."""

    dependencies = [
        ("api", "0003_remove_giftuser_gifts_remove_wishlist_group"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # No items existed when this was written, so they are simply discarded
        # rather than migrated from wishlist.owner.
        migrations.RunSQL("DELETE FROM api_item", migrations.RunSQL.noop),
        migrations.RemoveField(model_name="item", name="wishlist"),
        migrations.AddField(
            model_name="item",
            name="owner",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="items",
                to=settings.AUTH_USER_MODEL,
            ),
            preserve_default=False,
        ),
        migrations.DeleteModel(name="WishList"),
    ]
