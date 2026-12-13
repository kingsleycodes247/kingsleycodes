from django.db.models import Count, Q
from django.http import Http404
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, Post
from .serializers import CategorySerializer, PostCardSerializer, PostDetailSerializer

PAGE_SIZE = 9


class PostListView(APIView):
    def get(self, request):
        qs = Post.objects.published().select_related("category")
        cat, q = request.query_params.get("category"), request.query_params.get("q", "").strip()
        if cat:
            qs = qs.filter(category__slug=cat)
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(excerpt__icontains=q) | Q(tags__icontains=q))
        try:
            page = max(1, int(request.query_params.get("page", 1)))
        except ValueError:
            page = 1
        total = qs.count()
        items = qs[(page - 1) * PAGE_SIZE: page * PAGE_SIZE]
        return Response({
            "count": total, "page": page, "pages": max(1, -(-total // PAGE_SIZE)),
            "results": PostCardSerializer(items, many=True).data,
        })


class PostDetailView(APIView):
    def get(self, request, slug):
        post = Post.objects.published().select_related("category").filter(slug=slug).first()
        if not post:
            raise Http404
        return Response(post_detail_payload(post))


def post_detail_payload(post):
    related = Post.objects.published().exclude(pk=post.pk)
    if post.category_id:
        related = related.filter(category_id=post.category_id)
    data = dict(PostDetailSerializer(post).data)
    data["related"] = PostCardSerializer(related[:3], many=True).data
    return data


class CategoryListView(APIView):
    def get(self, request):
        cats = Category.objects.annotate(
            n=Count("posts", filter=Q(posts__status="published"))).filter(n__gt=0)
        out = CategorySerializer(cats, many=True).data
        counts = {c.id: c.n for c in cats}
        return Response([{**c, "count": counts[c["id"]]} for c in out])
