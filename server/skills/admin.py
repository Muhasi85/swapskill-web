from django.contrib import admin
from .models import Skill, Lesson, Enrollment, Favorite, Review, ChatMessage, ContactMessage

admin.site.register(Skill)
admin.site.register(Lesson)
admin.site.register(Enrollment)
admin.site.register(Favorite)
admin.site.register(Review)
admin.site.register(ChatMessage)
admin.site.register(ContactMessage)
