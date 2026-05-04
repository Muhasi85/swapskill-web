from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from . import views

urlpatterns = [

    # 🔹 Skills
    path('skills/', views.skills_list_create),
    path('skills/<int:pk>/', views.skill_detail),
    path('skills/<int:pk>/enroll/', views.enroll_skill),
    path('skills/<int:pk>/lessons/', views.skill_lessons),
    path('skills/<int:pk>/lessons/add/', views.lesson_create),
    path('skills/<int:pk>/reviews/', views.skill_reviews),

    # 🔹 Certificate
    path('certificate/<int:pk>/', views.certificate_detail),

    # 🔹 User
    path('my/enrollments/', views.my_enrollments),
    path('my/progress/<int:pk>/', views.create_progress),
    path('favorites/', views.favorites_list_create),
    path('favorites/<int:pk>/remove/', views.favorite_delete),

    # 🔹 Contact
    path('contact/', views.contact_message),

    # 🔹 Mentor
    path('mentor/summary/', views.mentor_summary),
    path('mentor/skills/', views.mentor_skills),

    # 🔹 Chat & Notifications
    path('messages/', views.chat_messages),
    path('notifications/', views.notifications_list),
    path('notifications/read/', views.notifications_mark_read),

    # 🔹 Search
    path('search/suggestions/', views.search_suggestions),
    path('categories/', views.categories_list),
    path('leaderboard/', views.leaderboard),

    # 🔹 User Skills
    path('my/skills/', views.my_user_skills),
    path('my/skills/<int:pk>/delete/', views.my_user_skill_delete),

    # 🔹 Matching
    path('matches/', views.recommended_matches),

    # 🔥 SESSION FILE SHARING
    path("session/<int:session_id>/upload-pdf/", views.upload_session_pdf),
    path("session/<int:session_id>/pdfs/", views.get_session_pdfs),

    # 🔥 ACTION ITEMS
    path("session/<int:session_id>/action/", views.add_action_item),
    path("session/action/<int:item_id>/toggle/", views.toggle_action_item),
    path("session/<int:session_id>/actions/", views.get_action_items),

    # 🔹 Swap
    path('swap-requests/', views.swap_requests),
    path('swap-requests/<int:pk>/respond/', views.swap_request_respond),
    path('active-swaps/', views.active_swaps),

    path('swap-sessions/', views.swap_sessions),
    path('swap-sessions/<int:pk>/update/', views.swap_session_update),

    path('swap-chat/<int:pk>/', views.swap_chat),

    # 🔹 Session Room
    path('session-room/<int:pk>/', views.session_room_detail),
    path('session-room/<int:pk>/update/', views.session_room_update),
    path('session-room/<int:pk>/end/', views.session_room_end),

    # 🔹 Wallet & Dashboard
    path('wallet/', views.wallet_summary),
    path('dashboard/summary/', views.dashboard_summary),

    # 🔹 Reviews
    path('swaps/<int:pk>/reviews/', views.swap_reviews),
    path('users/<int:user_id>/swap-rating/', views.user_swap_rating),
   path("ai/custom-chat/", views.custom_ai_chat),
]

# ✅ ADD THIS AT THE END (IMPORTANT)
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)