from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register),
    path('login/', views.login),
    path('profile/', views.profile),
    path('profile/update/', views.update_profile),
    path('profile/change-password/', views.change_password),
    # CRUD - User Management
    path('users/', views.users_list),
    path('users/create/', views.user_create),
    path('users/<int:pk>/', views.user_detail),
]
