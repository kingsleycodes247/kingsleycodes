from django.urls import path

from . import views

urlpatterns = [
    path("posts/", views.PostListView.as_view()),
    path("posts/<slug:slug>/", views.PostDetailView.as_view()),
    path("categories/", views.CategoryListView.as_view()),
]
