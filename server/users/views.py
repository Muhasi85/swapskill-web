from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from skills.models import CreditWallet, CreditTransaction

def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    name = request.data.get('name', '').strip()
    email = request.data.get('email', '').strip().lower()
    password = request.data.get('password', '').strip()
    role = request.data.get('role', 'learner')

    if not name or not email or not password:
        return Response({"error": "Name, email, and password are required"}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({"error": "User already exists"}, status=400)

    user = User.objects.create_user(email=email, name=name, password=password, role=role)
    CreditWallet.objects.get_or_create(user=user, defaults={'balance': 5})
    CreditTransaction.objects.create(user=user, points=5, transaction_type='bonus', note='Welcome credits')
    tokens = get_tokens_for_user(user)
    return Response({
        "message": "User registered successfully",
        "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role},
        "tokens": tokens,
    }, status=201)

@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    email = request.data.get('email', '').strip().lower()
    password = request.data.get('password', '').strip()

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)

    if not user.check_password(password):
        return Response({"error": "Invalid credentials"}, status=400)

    tokens = get_tokens_for_user(user)
    return Response({
        "message": "Login successful",
        "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "bio": user.bio},
        "tokens": tokens,
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(request):
    user = request.user
    return Response({
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "bio": user.bio,
        "role": user.role,
    })

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    user = request.user
    name = request.data.get('name', '').strip()
    bio = request.data.get('bio', '').strip()
    if name:
        user.name = name
    user.bio = bio
    user.save()
    return Response({
        "message": "Profile updated successfully",
        "user": {"id": user.id, "name": user.name, "email": user.email, "bio": user.bio, "role": user.role}
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    user = request.user
    old_password = request.data.get('old_password', '')
    new_password = request.data.get('new_password', '')
    if not user.check_password(old_password):
        return Response({"error": "Current password is incorrect"}, status=400)
    if len(new_password) < 6:
        return Response({"error": "New password must be at least 6 characters"}, status=400)
    user.set_password(new_password)
    user.save()
    return Response({"message": "Password changed successfully"})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def users_list(request):
    users = User.objects.all().order_by('id')
    return Response([{
        "id": u.id, "name": u.name, "email": u.email,
        "role": u.role, "bio": u.bio or "", "is_active": u.is_active,
    } for u in users])

@api_view(['POST'])
@permission_classes([AllowAny])
def user_create(request):
    name = request.data.get('name', '').strip()
    email = request.data.get('email', '').strip().lower()
    password = request.data.get('password', '').strip()
    role = request.data.get('role', 'learner')
    if not name or not email or not password:
        return Response({"error": "Name, email, and password are required"}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({"error": "User with this email already exists"}, status=400)
    user = User.objects.create_user(email=email, name=name, password=password, role=role)
    CreditWallet.objects.get_or_create(user=user, defaults={'balance': 5})
    CreditTransaction.objects.create(user=user, points=5, transaction_type='bonus', note='Welcome credits')
    return Response({"message": "User created", "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}}, status=201)

@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def user_detail(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)
    if request.method == 'GET':
        return Response({"id": user.id, "name": user.name, "email": user.email, "role": user.role, "bio": user.bio or ""})
    if request.method == 'PUT':
        user.name = request.data.get('name', user.name).strip() or user.name
        user.role = request.data.get('role', user.role)
        user.bio  = request.data.get('bio', user.bio or '')
        new_email = request.data.get('email', '').strip().lower()
        if new_email and new_email != user.email:
            if User.objects.filter(email=new_email).exists():
                return Response({"error": "Email already in use"}, status=400)
            user.email = new_email
        user.save()
        return Response({"message": "User updated", "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "bio": user.bio or ""}})
    if request.method == 'DELETE':
        if user.pk == request.user.pk:
            return Response({"error": "You cannot delete your own account"}, status=400)
        user.delete()
        return Response({"message": "User deleted"})
