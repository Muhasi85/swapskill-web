from decouple import config
from groq import Groq

from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.db.models import Q
from django.utils import timezone
from rest_framework.parsers import MultiPartParser, FormParser
from datetime import timedelta

from .models import (
    Skill,
    Lesson,
    Enrollment,
    Favorite,
    Review,
    ChatMessage,
    ContactMessage,
    Notification,
    UserSkill,
    SwapRequest,
    SwapSession,
    SwapMessage,
    CreditWallet,
    CreditTransaction,
    SwapReview,
    SessionResource,
    SessionActionItem
)
from users.models import User


def _absolute_file(request, file_field):
    if file_field:
        try:
            return request.build_absolute_uri(file_field.url)
        except Exception:
            return file_field.url
    return None


def lesson_to_dict(request, lesson):
    return {
        "id": lesson.id,
        "title": lesson.title,
        "description": lesson.description,
        "video_url": lesson.video_url,
        "video_file": _absolute_file(request, lesson.video_file),
        "pdf_file": _absolute_file(request, lesson.pdf_file),
        "duration_minutes": lesson.duration_minutes,
        "order": lesson.order,
    }


def skill_to_dict(request, skill, include_lessons=False):
    data = {
        "id": skill.id,
        "title": skill.title,
        "category": skill.category,
        "level": skill.level,
        "description": skill.description,
        "mentor_name": skill.mentor_name,
        "mentor_id": skill.mentor_id,
        "thumbnail_url": skill.thumbnail_url,
        "tags": [t.strip() for t in skill.tags.split(",") if t.strip()] if skill.tags else [],
        "lesson_count": skill.lessons.count(),
        "enrollment_count": skill.enrollments.count(),
        "average_rating": skill.average_rating(),
        "review_count": skill.reviews.count(),
        "created_at": skill.created_at.isoformat(),
    }
    if include_lessons:
        data["lessons"] = [lesson_to_dict(request, l) for l in skill.lessons.all()]
    return data


def _wallet_for(user):
    wallet, _ = CreditWallet.objects.get_or_create(user=user, defaults={"balance": 5})
    return wallet


def _change_credits(user, points, transaction_type, note):
    wallet = _wallet_for(user)
    wallet.balance += points
    wallet.save(update_fields=["balance", "updated_at"])
    CreditTransaction.objects.create(
        user=user,
        points=points,
        transaction_type=transaction_type,
        note=note,
    )
    return wallet


def _userskill_to_dict(item):
    return {
        "id": item.id,
        "name": item.name,
        "skill_type": item.skill_type,
        "level": item.level,
    }


def _swap_to_dict(swap, current_user=None):
    offer_count = swap.sessions.filter(status="completed").count()
    review_count = swap.reviews.count()
    return {
        "id": swap.id,
        "from_user": {"id": swap.from_user_id, "name": swap.from_user.name, "email": swap.from_user.email},
        "to_user": {"id": swap.to_user_id, "name": swap.to_user.name, "email": swap.to_user.email},
        "offered_skill": swap.offered_skill,
        "requested_skill": swap.requested_skill,
        "message": swap.message,
        "status": swap.status,
        "created_at": swap.created_at.isoformat(),
        "updated_at": swap.updated_at.isoformat(),
        "accepted_at": swap.accepted_at.isoformat() if swap.accepted_at else None,
        "completed_at": swap.completed_at.isoformat() if swap.completed_at else None,
        "session_count": swap.sessions.count(),
        "completed_sessions": offer_count,
        "review_count": review_count,
        "is_mine": current_user.id == swap.from_user_id if current_user else False,
    }


def _swap_review_to_dict(review):
    return {
        "id": review.id,
        "swap_id": review.swap_id,
        "from_user_id": review.from_user_id,
        "from_user_name": review.from_user.name,
        "to_user_id": review.to_user_id,
        "to_user_name": review.to_user.name,
        "rating": review.rating,
        "comment": review.comment,
        "created_at": review.created_at.isoformat(),
    }


def _swap_session_room_to_dict(session, current_user=None):
    partner = None
    if current_user:
        partner = session.swap.to_user if session.swap.from_user_id == current_user.id else session.swap.from_user

    message_count = SwapMessage.objects.filter(swap=session.swap).count()

    trust_progress = 0
    days_left = 3

    if session.chat_started_at:
        unlock_date = session.chat_started_at + timedelta(days=3)
        now = timezone.now()

        total_seconds = 3 * 24 * 60 * 60
        passed_seconds = max(0, (now - session.chat_started_at).total_seconds())
        trust_progress = min(100, int((passed_seconds / total_seconds) * 100))

        if now >= unlock_date and message_count >= 10:
            if not session.video_unlocked:
                session.video_unlocked = True
                session.save(update_fields=["video_unlocked", "updated_at"])

        days_left = max(0, (unlock_date.date() - now.date()).days)

    return {
        "id": session.id,
        "swap_id": session.swap_id,
        "partner_name": partner.name if partner else "",
        "scheduled_for": session.scheduled_for.isoformat(),
        "duration_minutes": session.duration_minutes,
        "meeting_link": session.meeting_link,
        "notes": session.notes,
        "status": session.status,
        "room_status": session.room_status,
        "is_muted": session.is_muted,
        "is_camera_off": session.is_camera_off,
        "is_screen_sharing": session.is_screen_sharing,
        "started_at": session.started_at.isoformat() if session.started_at else None,
        "ended_at": session.ended_at.isoformat() if session.ended_at else None,
        "scheduled_by": session.scheduled_by.name,
        "chat_started_at": session.chat_started_at.isoformat() if session.chat_started_at else None,
        "video_unlocked": session.video_unlocked,
        "trust_progress": trust_progress,
        "days_left": days_left,
        "message_count": message_count,
        "required_messages": 10,
    }


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def skills_list_create(request):
    if request.method == "GET":
        skills = Skill.objects.all().prefetch_related("lessons", "reviews", "enrollments").order_by("-id")

        search = request.GET.get("search")
        category = request.GET.get("category")
        level = request.GET.get("level")
        sort = request.GET.get("sort", "newest")

        if search:
            skills = skills.filter(title__icontains=search)
        if category:
            skills = skills.filter(category__iexact=category)
        if level:
            skills = skills.filter(level__iexact=level)

        skills = list(skills)
        if sort == "popular":
            skills.sort(key=lambda s: s.enrollments.count(), reverse=True)
        elif sort == "rating":
            skills.sort(key=lambda s: s.average_rating(), reverse=True)

        return Response([skill_to_dict(request, skill) for skill in skills])

    if not request.user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    if request.user.role != "mentor":
        return Response({"error": "Only mentors can create skills"}, status=403)

    title = request.data.get("title", "").strip()
    category = request.data.get("category", "").strip()
    level = request.data.get("level", "").strip()
    description = request.data.get("description", "").strip()
    mentor_name = request.data.get("mentor_name", request.user.name).strip()
    thumbnail_url = request.data.get("thumbnail_url", "").strip()
    tags = request.data.get("tags", "").strip()

    if not all([title, category, level, description]):
        return Response({"error": "Title, category, level, and description are required"}, status=400)

    skill = Skill.objects.create(
        mentor=request.user,
        title=title,
        category=category,
        level=level,
        description=description,
        mentor_name=mentor_name or request.user.name,
        thumbnail_url=thumbnail_url or None,
        tags=tags,
    )

    Lesson.objects.create(skill=skill, title="Introduction", description="Overview of the learning path", order=1)
    Lesson.objects.create(skill=skill, title="Core Concepts", description="Understand the essential concepts", order=2)
    Lesson.objects.create(skill=skill, title="Practice Task", description="Apply the skill through a simple task", order=3)

    return Response(
        {"message": "Skill added successfully", "skill": skill_to_dict(request, skill, True)},
        status=201,
    )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([AllowAny])
def skill_detail(request, pk):
    try:
        skill = Skill.objects.prefetch_related("lessons", "reviews", "enrollments").get(pk=pk)
    except Skill.DoesNotExist:
        return Response({"error": "Skill not found"}, status=404)

    if request.method == "GET":
        return Response(skill_to_dict(request, skill, True))

    if not request.user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    if request.method == "PUT":
        if request.user != skill.mentor:
            return Response({"error": "Only the owner mentor can update this skill"}, status=403)

        skill.title = request.data.get("title", skill.title).strip()
        skill.category = request.data.get("category", skill.category).strip()
        skill.level = request.data.get("level", skill.level).strip()
        skill.description = request.data.get("description", skill.description).strip()
        skill.mentor_name = request.data.get("mentor_name", skill.mentor_name).strip()
        skill.thumbnail_url = request.data.get("thumbnail_url", skill.thumbnail_url) or None
        skill.tags = request.data.get("tags", skill.tags)
        skill.save()
        return Response({"message": "Skill updated successfully", "skill": skill_to_dict(request, skill, True)})

    if request.user != skill.mentor:
        return Response({"error": "Only the owner mentor can delete this skill"}, status=403)

    skill.delete()
    return Response({"message": "Skill deleted successfully"})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def enroll_skill(request, pk):
    try:
        skill = Skill.objects.get(pk=pk)
    except Skill.DoesNotExist:
        return Response({"error": "Skill not found"}, status=404)

    enrollment, created = Enrollment.objects.get_or_create(user=request.user, skill=skill)
    if not created:
        return Response({"message": "Already enrolled", "progress": enrollment.progress})

    Notification.objects.create(
        user=skill.mentor,
        type="enrollment",
        title="New Enrollment",
        message=f'{request.user.name} enrolled in your skill "{skill.title}"',
    )
    return Response({"message": "Enrollment successful", "progress": enrollment.progress}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_enrollments(request):
    enrollments = Enrollment.objects.filter(user=request.user).select_related("skill").order_by("-last_accessed")
    data = [{
        "id": e.id,
        "skill": e.skill.id,
        "skill_title": e.skill.title,
        "skill_category": e.skill.category,
        "skill_level": e.skill.level,
        "skill_mentor": e.skill.mentor_name,
        "progress": e.progress,
        "completed_lessons": [int(x) for x in e.completed_lessons.split(",") if x.strip().isdigit()],
        "enrolled_at": e.enrolled_at.isoformat(),
        "last_accessed": e.last_accessed.isoformat(),
    } for e in enrollments]
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_progress(request, pk):
    try:
        enrollment = Enrollment.objects.get(user=request.user, skill_id=pk)
    except Enrollment.DoesNotExist:
        return Response({"error": "Enroll first"}, status=400)

    lesson_id = request.data.get("lesson_id")
    if lesson_id:
        completed = set(x for x in enrollment.completed_lessons.split(",") if x.strip())
        completed.add(str(lesson_id))
        enrollment.completed_lessons = ",".join(completed)

        total_lessons = enrollment.skill.lessons.count()
        if total_lessons > 0:
            enrollment.progress = min(100, int(len(completed) / total_lessons * 100))
    else:
        progress = int(request.data.get("progress", enrollment.progress))
        enrollment.progress = max(0, min(progress, 100))

    enrollment.save()
    return Response({"message": "Progress updated", "progress": enrollment.progress})


@api_view(["GET"])
@permission_classes([AllowAny])
def skill_lessons(request, pk):
    lessons = Lesson.objects.filter(skill_id=pk).order_by("order")
    return Response([lesson_to_dict(request, l) for l in lessons])


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def lesson_create(request, pk):
    try:
        skill = Skill.objects.get(pk=pk)
    except Skill.DoesNotExist:
        return Response({"error": "Skill not found"}, status=404)

    if request.user != skill.mentor:
        return Response({"error": "Only the owner mentor can add lessons"}, status=403)

    title = request.data.get("title", "").strip()
    description = request.data.get("description", "").strip()
    video_url = request.data.get("video_url", "").strip()
    order = int(request.data.get("order", skill.lessons.count() + 1))
    duration_minutes = int(request.data.get("duration_minutes", 0))

    if not title or not description:
        return Response({"error": "Lesson title and description are required"}, status=400)

    lesson = Lesson.objects.create(
        skill=skill,
        title=title,
        description=description,
        video_url=video_url or None,
        video_file=request.FILES.get("video_file"),
        pdf_file=request.FILES.get("pdf_file"),
        order=order,
        duration_minutes=duration_minutes,
    )
    return Response({"message": "Lesson added successfully", "lesson": lesson_to_dict(request, lesson)}, status=201)


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def skill_reviews(request, pk):
    if request.method == "GET":
        reviews = Review.objects.filter(skill_id=pk).select_related("user").order_by("-id")
        return Response([{
            "id": r.id,
            "user_name": r.user.name,
            "rating": r.rating,
            "comment": r.comment,
            "created_at": r.created_at.isoformat(),
        } for r in reviews])

    if not request.user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    if Review.objects.filter(user=request.user, skill_id=pk).exists():
        return Response({"error": "You have already reviewed this skill"}, status=400)

    rating = int(request.data.get("rating", 5))
    comment = request.data.get("comment", "").strip()

    if not comment:
        return Response({"error": "Comment is required"}, status=400)
    if not (1 <= rating <= 5):
        return Response({"error": "Rating must be between 1 and 5"}, status=400)

    review = Review.objects.create(user=request.user, skill_id=pk, rating=rating, comment=comment)

    try:
        skill = Skill.objects.get(pk=pk)
        Notification.objects.create(
            user=skill.mentor,
            type="review",
            title="New Review",
            message=f'{request.user.name} left a {rating}/5 review on "{skill.title}"',
        )
    except Exception:
        pass

    return Response({"message": "Review added", "id": review.id}, status=201)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def favorites_list_create(request):
    if request.method == "GET":
        favorites = Favorite.objects.filter(user=request.user).select_related("skill")
        return Response([{
            "id": f.id,
            "skill_id": f.skill.id,
            "skill_data": skill_to_dict(request, f.skill),
        } for f in favorites])

    skill_id = request.data.get("skill_id")
    if not skill_id:
        return Response({"error": "skill_id is required"}, status=400)

    favorite, created = Favorite.objects.get_or_create(user=request.user, skill_id=skill_id)
    if not created:
        return Response({"message": "Already saved"}, status=200)
    return Response({"message": "Saved to favorites"}, status=201)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def favorite_delete(request, pk):
    Favorite.objects.filter(user=request.user, skill_id=pk).delete()
    return Response({"message": "Removed from favorites"})


@api_view(["POST"])
@permission_classes([AllowAny])
def contact_message(request):
    name = request.data.get("name", "").strip()
    email = request.data.get("email", "").strip()
    message = request.data.get("message", "").strip()

    if not all([name, email, message]):
        return Response({"error": "All fields are required"}, status=400)

    ContactMessage.objects.create(name=name, email=email, message=message)
    return Response({"message": "Message sent successfully"}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def mentor_summary(request):
    if request.user.role != "mentor":
        return Response({"error": "Only mentors allowed"}, status=403)

    skills = Skill.objects.filter(mentor=request.user)
    lessons = Lesson.objects.filter(skill__mentor=request.user)
    enrollments = Enrollment.objects.filter(skill__mentor=request.user)
    reviews = Review.objects.filter(skill__mentor=request.user)

    avg_rating = 0
    if reviews.exists():
        avg_rating = round(sum(r.rating for r in reviews) / reviews.count(), 1)

    return Response({
        "skills": skills.count(),
        "lessons": lessons.count(),
        "enrollments": enrollments.count(),
        "reviews": reviews.count(),
        "average_rating": avg_rating,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def mentor_skills(request):
    if request.user.role != "mentor":
        return Response({"error": "Only mentors allowed"}, status=403)

    skills = Skill.objects.filter(mentor=request.user).prefetch_related("lessons", "reviews", "enrollments").order_by("-id")
    return Response([skill_to_dict(request, skill) for skill in skills])


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def chat_messages(request):
    if request.method == "GET":
        messages = ChatMessage.objects.filter(sender=request.user).select_related("sender").order_by("-timestamp")[:50]
        return Response([{
            "id": m.id,
            "sender_name": m.sender.name,
            "message": m.message,
            "timestamp": m.timestamp.isoformat(),
            "is_read": m.is_read,
        } for m in messages][::-1])

    message = request.data.get("message", "").strip()
    receiver_id = request.data.get("receiver_id")
    skill_id = request.data.get("skill_id")

    if not message:
        return Response({"error": "Message is required"}, status=400)

    receiver = None
    if receiver_id:
        receiver = User.objects.filter(id=receiver_id).first()

    chat = ChatMessage.objects.create(
        sender=request.user,
        receiver=receiver,
        skill_id=skill_id,
        message=message,
    )

    if receiver:
        Notification.objects.create(
            user=receiver,
            type="message",
            title="New Message",
            message=f'{request.user.name} sent you a message: "{message[:60]}..."' if len(message) > 60 else f'{request.user.name} sent you a message: "{message}"',
        )

    return Response({"message": "Sent", "id": chat.id}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def notifications_list(request):
    notifications = Notification.objects.filter(user=request.user)[:30]
    return Response([{
        "id": n.id,
        "type": n.type,
        "title": n.title,
        "message": n.message,
        "is_read": n.is_read,
        "created_at": n.created_at.isoformat(),
    } for n in notifications])


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def notifications_mark_read(request):
    Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    return Response({"message": "All notifications marked as read"})


@api_view(["GET"])
@permission_classes([AllowAny])
def search_suggestions(request):
    query = request.GET.get("q", "").strip()
    if len(query) < 2:
        return Response([])

    skills = Skill.objects.filter(title__icontains=query)[:6]
    return Response([{"id": s.id, "title": s.title, "category": s.category} for s in skills])


@api_view(["GET"])
@permission_classes([AllowAny])
def categories_list(request):
    cats = Skill.objects.values_list("category", flat=True).distinct()
    return Response(sorted(set(c for c in cats if c)))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def leaderboard(request):
    from django.db.models import Avg, Count

    top = (
        Enrollment.objects
        .values("user__id", "user__name")
        .annotate(total_enrolled=Count("id"), avg_progress=Avg("progress"))
        .order_by("-total_enrolled", "-avg_progress")[:10]
    )

    return Response([{
        "rank": i + 1,
        "name": t["user__name"],
        "enrolled": t["total_enrolled"],
        "avg_progress": round(t["avg_progress"] or 0, 1),
    } for i, t in enumerate(top)])


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def my_user_skills(request):
    if request.method == "GET":
        skills = UserSkill.objects.filter(user=request.user)
        return Response([_userskill_to_dict(item) for item in skills])

    name = request.data.get("name", "").strip()
    skill_type = request.data.get("skill_type", "").strip()
    level = request.data.get("level", "Beginner").strip() or "Beginner"

    if not name or skill_type not in ["offer", "learn"]:
        return Response({"error": "name and valid skill_type are required"}, status=400)

    item, created = UserSkill.objects.get_or_create(
        user=request.user,
        name=name,
        skill_type=skill_type,
        defaults={"level": level},
    )

    if not created:
        item.level = level
        item.save(update_fields=["level"])
        return Response({"message": "Skill updated", "item": _userskill_to_dict(item)})

    return Response({"message": "Skill added", "item": _userskill_to_dict(item)}, status=201)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def my_user_skill_delete(request, pk):
    deleted, _ = UserSkill.objects.filter(user=request.user, pk=pk).delete()
    if not deleted:
        return Response({"error": "Skill not found"}, status=404)
    return Response({"message": "Skill removed"})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def recommended_matches(request):
    my_offers = set(
        skill.strip().lower()
        for skill in UserSkill.objects.filter(user=request.user, skill_type="offer").values_list("name", flat=True)
        if skill and skill.strip()
    )
    my_wants = set(
        skill.strip().lower()
        for skill in UserSkill.objects.filter(user=request.user, skill_type="learn").values_list("name", flat=True)
        if skill and skill.strip()
    )

    if not my_offers and not my_wants:
        return Response([])

    users = User.objects.exclude(id=request.user.id)
    results = []

    for user in users:
        their_offers = set(
            skill.strip().lower()
            for skill in UserSkill.objects.filter(user=user, skill_type="offer").values_list("name", flat=True)
            if skill and skill.strip()
        )
        their_wants = set(
            skill.strip().lower()
            for skill in UserSkill.objects.filter(user=user, skill_type="learn").values_list("name", flat=True)
            if skill and skill.strip()
        )

        they_can_teach = sorted(my_wants & their_offers)
        they_want_from_me = sorted(my_offers & their_wants)

        if not they_can_teach and not they_want_from_me:
            continue

        score = 0
        reasons = []

        if they_can_teach:
            score += 50
            reasons.append(f"Can teach you {', '.join(they_can_teach)}")

        if they_want_from_me:
            score += 30
            reasons.append(f"Wants from you {', '.join(they_want_from_me)}")

        if they_can_teach and they_want_from_me:
            score += 20

        user_reviews = SwapReview.objects.filter(to_user=user)
        review_count = user_reviews.count()
        avg_rating = round(sum(r.rating for r in user_reviews) / review_count, 1) if review_count else 0

        score = min(score, 100)

        if they_can_teach and they_want_from_me:
            match_type = "perfect"
        elif they_can_teach:
            match_type = "learning"
        else:
            match_type = "teaching"

        results.append({
            "user_id": user.id,
            "name": user.name,
            "email": user.email,
            "teach_me": they_can_teach,
            "learn_from_me": they_want_from_me,
            "match_score": score,
            "match_reason": " and ".join(reasons) if reasons else "Basic skill match",
            "match_type": match_type,
            "average_rating": avg_rating,
            "review_count": review_count,
        })

    results.sort(key=lambda x: (-x["match_score"], x["name"].lower()))
    return Response(results)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def swap_requests(request):
    if request.method == "GET":
        swaps = (
            SwapRequest.objects.filter(Q(from_user=request.user) | Q(to_user=request.user))
            .select_related("from_user", "to_user")
            .prefetch_related("sessions", "reviews")
        )
        return Response([_swap_to_dict(item, request.user) for item in swaps])

    to_user_id = request.data.get("to_user_id")
    offered_skill = request.data.get("offered_skill", "").strip()
    requested_skill = request.data.get("requested_skill", "").strip()
    message = request.data.get("message", "").strip()

    if not to_user_id or not offered_skill or not requested_skill:
        return Response({"error": "to_user_id, offered_skill and requested_skill are required"}, status=400)
    if str(to_user_id) == str(request.user.id):
        return Response({"error": "You cannot send a swap to yourself"}, status=400)

    target = User.objects.filter(id=to_user_id).first()
    if not target:
        return Response({"error": "Target user not found"}, status=404)

    if SwapRequest.objects.filter(
        from_user=request.user,
        to_user=target,
        offered_skill__iexact=offered_skill,
        requested_skill__iexact=requested_skill,
        status="pending",
    ).exists():
        return Response({"error": "A pending request already exists for this pair of skills"}, status=400)

    swap = SwapRequest.objects.create(
        from_user=request.user,
        to_user=target,
        offered_skill=offered_skill,
        requested_skill=requested_skill,
        message=message,
    )

    Notification.objects.create(
        user=target,
        type="system",
        title="New Swap Request",
        message=f"{request.user.name} wants to swap {offered_skill} for {requested_skill}.",
    )
    return Response({"message": "Swap request sent", "swap": _swap_to_dict(swap, request.user)}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def swap_request_respond(request, pk):
    swap = SwapRequest.objects.filter(pk=pk).select_related("from_user", "to_user").first()
    if not swap:
        return Response({"error": "Swap request not found"}, status=404)
    if swap.to_user_id != request.user.id:
        return Response({"error": "Only the receiver can respond"}, status=403)

    action = request.data.get("action", "").strip().lower()
    if action not in ["accept", "reject", "complete"]:
        return Response({"error": "action must be accept, reject or complete"}, status=400)

    if action == "accept":
        swap.status = "accepted"
        swap.accepted_at = timezone.now()
        swap.save(update_fields=["status", "accepted_at", "updated_at"])

        if _wallet_for(swap.from_user).balance < 1:
            return Response({"error": "Requester does not have enough credits"}, status=400)

        _change_credits(swap.from_user, -1, "spent", f"Swap accepted with {swap.to_user.name}")
        _change_credits(swap.to_user, 1, "earned", f"Accepted swap with {swap.from_user.name}")

        Notification.objects.create(
            user=swap.from_user,
            type="system",
            title="Swap Accepted",
            message=f"{swap.to_user.name} accepted your skill swap request.",
        )
        return Response({"message": "Swap request accepted", "swap": _swap_to_dict(swap, request.user)})

    if action == "reject":
        swap.status = "rejected"
        swap.save(update_fields=["status", "updated_at"])
        Notification.objects.create(
            user=swap.from_user,
            type="system",
            title="Swap Rejected",
            message=f"{swap.to_user.name} rejected your skill swap request.",
        )
        return Response({"message": "Swap request rejected", "swap": _swap_to_dict(swap, request.user)})

    if swap.status != "accepted":
        return Response({"error": "Only accepted swaps can be completed"}, status=400)

    swap.status = "completed"
    swap.completed_at = timezone.now()
    swap.save(update_fields=["status", "completed_at", "updated_at"])
    _change_credits(swap.from_user, 1, "earned", f"Completed swap with {swap.to_user.name}")
    _change_credits(swap.to_user, 1, "earned", f"Completed swap with {swap.from_user.name}")

    Notification.objects.create(
        user=swap.from_user,
        type="system",
        title="Swap Completed",
        message=f"Your swap with {swap.to_user.name} was marked as completed.",
    )
    return Response({"message": "Swap completed", "swap": _swap_to_dict(swap, request.user)})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def active_swaps(request):
    swaps = (
        SwapRequest.objects.filter(
            Q(from_user=request.user) | Q(to_user=request.user),
            status="accepted",
        )
        .select_related("from_user", "to_user")
        .prefetch_related("sessions", "reviews")
    )
    return Response([_swap_to_dict(item, request.user) for item in swaps])


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def swap_sessions(request):
    if request.method == "GET":
        sessions = (
            SwapSession.objects.filter(Q(swap__from_user=request.user) | Q(swap__to_user=request.user))
            .select_related("swap", "scheduled_by", "swap__from_user", "swap__to_user")
            .order_by("scheduled_for")
        )
        return Response([_swap_session_room_to_dict(s, request.user) for s in sessions])

    swap_id = request.data.get("swap_id")
    scheduled_for = request.data.get("scheduled_for")
    if not swap_id or not scheduled_for:
        return Response({"error": "swap_id and scheduled_for are required"}, status=400)

    swap = SwapRequest.objects.filter(pk=swap_id).select_related("from_user", "to_user").first()
    if not swap:
        return Response({"error": "Swap not found"}, status=404)
    if request.user.id not in [swap.from_user_id, swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)
    if swap.status != "accepted":
        return Response({"error": "Only accepted swaps can be scheduled"}, status=400)

    try:
        dt = timezone.datetime.fromisoformat(scheduled_for.replace("Z", "+00:00"))
        if timezone.is_naive(dt):
            dt = timezone.make_aware(dt, timezone.get_current_timezone())
    except Exception:
        return Response({"error": "Invalid scheduled_for datetime"}, status=400)

    session = SwapSession.objects.create(
        swap=swap,
        scheduled_by=request.user,
        scheduled_for=dt,
        duration_minutes=int(request.data.get("duration_minutes", 60) or 60),
        meeting_link=request.data.get("meeting_link", "").strip(),
        notes=request.data.get("notes", "").strip(),
        room_status="not_started",
    )

    other = swap.to_user if request.user.id == swap.from_user_id else swap.from_user
    Notification.objects.create(
        user=other,
        type="system",
        title="New Session Scheduled",
        message=f"{request.user.name} scheduled a session for your active swap.",
    )
    return Response({"message": "Session scheduled", "id": session.id}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def swap_session_update(request, pk):
    session = SwapSession.objects.filter(pk=pk).select_related("swap").first()
    if not session:
        return Response({"error": "Session not found"}, status=404)
    if request.user.id not in [session.swap.from_user_id, session.swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)

    status_value = request.data.get("status", "").strip().lower()
    if status_value not in ["scheduled", "completed", "cancelled"]:
        return Response({"error": "Invalid status"}, status=400)

    session.status = status_value
    session.save(update_fields=["status", "updated_at"])

    if status_value == "completed" and session.swap.status == "accepted":
        session.swap.status = "completed"
        session.swap.completed_at = timezone.now()
        session.swap.save(update_fields=["status", "completed_at", "updated_at"])
        _change_credits(session.swap.from_user, 1, "earned", f"Completed session with {session.swap.to_user.name}")
        _change_credits(session.swap.to_user, 1, "earned", f"Completed session with {session.swap.from_user.name}")

    return Response({"message": "Session updated"})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def swap_chat(request, pk):
    swap = SwapRequest.objects.filter(pk=pk).select_related("from_user", "to_user").first()

    if not swap:
        return Response({"error": "Swap not found"}, status=404)

    if request.user.id not in [swap.from_user_id, swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)

    if request.method == "GET":
        msgs = SwapMessage.objects.filter(swap=swap).select_related("sender")
        return Response([{
            "id": m.id,
            "sender_id": m.sender_id,
            "sender_name": m.sender.name,
            "message": m.message,
            "created_at": m.created_at.isoformat(),
        } for m in msgs])

    message = request.data.get("message", "").strip()

    if not message:
        return Response({"error": "Message is required"}, status=400)

    m = SwapMessage.objects.create(
        swap=swap,
        sender=request.user,
        message=message,
    )

    session = SwapSession.objects.filter(swap=swap).order_by("-id").first()

    if session:
        if not session.chat_started_at:
            session.chat_started_at = timezone.now()

        message_count = SwapMessage.objects.filter(swap=swap).count()
        unlock_date = session.chat_started_at + timedelta(days=3)

        if timezone.now() >= unlock_date and message_count >= 10:
            session.video_unlocked = True

        session.save(update_fields=[
            "chat_started_at",
            "video_unlocked",
            "updated_at",
        ])

    other = swap.to_user if request.user.id == swap.from_user_id else swap.from_user

    Notification.objects.create(
        user=other,
        type="message",
        title="New Swap Message",
        message=f"{request.user.name}: {message[:60]}",
    )

    return Response({"id": m.id, "message": "Sent"}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def wallet_summary(request):
    wallet = _wallet_for(request.user)
    txns = CreditTransaction.objects.filter(user=request.user)[:20]
    return Response({
        "balance": wallet.balance,
        "transactions": [{
            "id": t.id,
            "points": t.points,
            "transaction_type": t.transaction_type,
            "note": t.note,
            "created_at": t.created_at.isoformat(),
        } for t in txns]
    })


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def swap_reviews(request, pk):
    swap = SwapRequest.objects.filter(pk=pk).select_related("from_user", "to_user").first()
    if not swap:
        return Response({"error": "Swap not found"}, status=404)

    if request.user.id not in [swap.from_user_id, swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)

    if request.method == "GET":
        reviews = SwapReview.objects.filter(swap=swap).select_related("from_user", "to_user").order_by("-created_at")
        return Response([_swap_review_to_dict(r) for r in reviews])

    if swap.status != "completed":
        return Response({"error": "You can review only completed swaps"}, status=400)

    rating = int(request.data.get("rating", 0))
    comment = request.data.get("comment", "").strip()

    if rating < 1 or rating > 5:
        return Response({"error": "Rating must be between 1 and 5"}, status=400)

    target_user = swap.to_user if request.user.id == swap.from_user_id else swap.from_user

    if SwapReview.objects.filter(swap=swap, from_user=request.user).exists():
        return Response({"error": "You have already reviewed this swap"}, status=400)

    review = SwapReview.objects.create(
        swap=swap,
        from_user=request.user,
        to_user=target_user,
        rating=rating,
        comment=comment,
    )

    Notification.objects.create(
        user=target_user,
        type="review",
        title="New Swap Review",
        message=f"{request.user.name} rated your completed swap {rating}/5.",
    )

    return Response({
        "message": "Review submitted successfully",
        "review": _swap_review_to_dict(review),
    }, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def user_swap_rating(request, user_id):
    target = User.objects.filter(id=user_id).first()
    if not target:
        return Response({"error": "User not found"}, status=404)

    reviews = SwapReview.objects.filter(to_user=target).select_related("from_user", "to_user")
    total_reviews = reviews.count()
    avg_rating = round(sum(r.rating for r in reviews) / total_reviews, 1) if total_reviews else 0

    return Response({
        "user_id": target.id,
        "name": target.name,
        "average_rating": avg_rating,
        "review_count": total_reviews,
        "recent_reviews": [_swap_review_to_dict(r) for r in reviews.order_by("-created_at")[:5]],
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def certificate_detail(request, pk):
    try:
        enrollment = Enrollment.objects.select_related("skill").get(
            user=request.user,
            skill_id=pk,
        )
    except Enrollment.DoesNotExist:
        return Response({"error": "You are not enrolled in this skill"}, status=404)

    if enrollment.progress < 100:
        return Response({"error": "Complete all lessons to unlock certificate"}, status=400)

    skill = enrollment.skill
    completed_on = enrollment.last_accessed.date().isoformat()
    certificate_id = f"CERT-{request.user.id}-{skill.id}-{enrollment.last_accessed.strftime('%Y%m%d')}"

    return Response({
        "certificate_id": certificate_id,
        "user_name": request.user.name,
        "skill_title": skill.title,
        "mentor_name": skill.mentor_name,
        "category": skill.category,
        "level": skill.level,
        "completed_on": completed_on,
        "issued_by": "SkillSphere",
        "message": f"This is to certify that {request.user.name} has successfully completed {skill.title}.",
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def session_room_detail(request, pk):
    session = (
        SwapSession.objects.filter(pk=pk)
        .select_related("swap", "scheduled_by", "swap__from_user", "swap__to_user")
        .first()
    )

    if not session:
        return Response({"error": "Session not found"}, status=404)

    if request.user.id not in [session.swap.from_user_id, session.swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)

    if session.chat_started_at and not session.video_unlocked:
        unlock_time = session.chat_started_at + timedelta(days=3)

        if timezone.now() >= unlock_time:
            session.video_unlocked = True
            session.save(update_fields=["video_unlocked", "updated_at"])

    return Response(_swap_session_room_to_dict(session, request.user))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def session_room_update(request, pk):
    session = (
        SwapSession.objects.filter(pk=pk)
        .select_related("swap", "scheduled_by", "swap__from_user", "swap__to_user")
        .first()
    )

    if not session:
        return Response({"error": "Session not found"}, status=404)

    if request.user.id not in [session.swap.from_user_id, session.swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)

    action = request.data.get("action", "").strip().lower()

    if action == "start":
        if not session.video_unlocked:
            return Response({
                "error": "🔒 Video locked. Chat for 3 days + 10 messages required."
            }, status=403)

        if session.room_status == "ended":
            return Response({"error": "Session already ended"}, status=400)

        session.room_status = "live"

        if not session.started_at:
            session.started_at = timezone.now()

        session.save(update_fields=["room_status", "started_at", "updated_at"])

        return Response({
            "message": "Session started",
            "session": _swap_session_room_to_dict(session, request.user),
        })

    if action == "toggle_mute":
        session.is_muted = not session.is_muted
        session.save(update_fields=["is_muted", "updated_at"])
        return Response({"session": _swap_session_room_to_dict(session, request.user)})

    if action == "toggle_camera":
        session.is_camera_off = not session.is_camera_off
        session.save(update_fields=["is_camera_off", "updated_at"])
        return Response({"session": _swap_session_room_to_dict(session, request.user)})

    if action == "toggle_share":
        session.is_screen_sharing = not session.is_screen_sharing
        session.save(update_fields=["is_screen_sharing", "updated_at"])
        return Response({"session": _swap_session_room_to_dict(session, request.user)})

    if action == "save_notes":
        session.notes = request.data.get("notes", "").strip()
        session.save(update_fields=["notes", "updated_at"])
        return Response({"session": _swap_session_room_to_dict(session, request.user)})

    return Response({"error": "Invalid action"}, status=400)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def session_room_end(request, pk):
    session = (
        SwapSession.objects.filter(pk=pk)
        .select_related("swap", "scheduled_by", "swap__from_user", "swap__to_user")
        .first()
    )

    if not session:
        return Response({"error": "Session not found"}, status=404)

    if request.user.id not in [session.swap.from_user_id, session.swap.to_user_id]:
        return Response({"error": "Not allowed"}, status=403)

    session.room_status = "ended"
    session.status = "completed"
    session.ended_at = timezone.now()
    session.save(update_fields=["room_status", "status", "ended_at", "updated_at"])

    if session.swap.status == "accepted":
        session.swap.status = "completed"
        session.swap.completed_at = timezone.now()
        session.swap.save(update_fields=["status", "completed_at", "updated_at"])

        _change_credits(session.swap.from_user, 1, "earned", f"Completed session with {session.swap.to_user.name}")
        _change_credits(session.swap.to_user, 1, "earned", f"Completed session with {session.swap.from_user.name}")

    other = session.swap.to_user if request.user.id == session.swap.from_user_id else session.swap.from_user
    Notification.objects.create(
        user=other,
        type="system",
        title="Session Ended",
        message=f"{request.user.name} ended the live session.",
    )

    return Response({
        "message": "Session ended successfully",
        "session": _swap_session_room_to_dict(session, request.user)
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    wallet = _wallet_for(request.user)
    my_skills_count = UserSkill.objects.filter(user=request.user).count()
    sent = SwapRequest.objects.filter(from_user=request.user).count()
    received = SwapRequest.objects.filter(to_user=request.user).count()
    accepted = SwapRequest.objects.filter(
        Q(from_user=request.user) | Q(to_user=request.user),
        status="accepted",
    ).count()
    completed = SwapRequest.objects.filter(
        Q(from_user=request.user) | Q(to_user=request.user),
        status="completed",
    ).count()
    pending = SwapRequest.objects.filter(to_user=request.user, status="pending").count()

    monthly = []
    now = timezone.now()

    for offset in range(0, 6):
        month = now.month + offset
        year = now.year + (month - 1) // 12
        month = ((month - 1) % 12) + 1
        d = now.replace(year=year, month=month, day=1)

        monthly.append({
            "label": d.strftime("%b"),
            "completed": SwapRequest.objects.filter(
                Q(from_user=request.user) | Q(to_user=request.user),
                status="completed",
                updated_at__year=year,
                updated_at__month=month,
            ).count(),
            "sessions": SwapSession.objects.filter(
                Q(swap__from_user=request.user) | Q(swap__to_user=request.user),
                scheduled_for__year=year,
                scheduled_for__month=month,
            ).count(),
        })

    return Response({
        "credits": wallet.balance,
        "my_skills_count": my_skills_count,
        "sent_requests": sent,
        "received_requests": received,
        "active_swaps": accepted,
        "completed_swaps": completed,
        "pending_incoming": pending,
        "chart": monthly,
    })


# ===============================
# SESSION PDF UPLOAD
# ===============================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def upload_session_pdf(request, session_id):
    session = SwapSession.objects.filter(id=session_id).first()

    if not session:
        return Response({"error": "Session not found"}, status=404)

    file = request.FILES.get("file")

    if not file:
        return Response({"error": "No file uploaded"}, status=400)

    resource = SessionResource.objects.create(
        session=session,
        uploaded_by=request.user,
        file=file,
        file_name=file.name
    )

    return Response({
        "id": resource.id,
        "file": resource.file.url,
        "file_name": resource.file_name
    })


# ===============================
# GET PDFs
# ===============================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_session_pdfs(request, session_id):
    resources = SessionResource.objects.filter(session_id=session_id)

    return Response([
        {
            "id": r.id,
            "file": r.file.url,
            "file_name": r.file_name
        } for r in resources
    ])


# ===============================
# ADD ACTION ITEM
# ===============================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def add_action_item(request, session_id):
    text = request.data.get("text")

    if not text:
        return Response({"error": "Text required"}, status=400)

    item = SessionActionItem.objects.create(
        session_id=session_id,
        text=text,
        created_by=request.user
    )

    return Response({
        "id": item.id,
        "text": item.text,
        "is_done": item.is_done
    })


# ===============================
# TOGGLE ACTION ITEM
# ===============================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def toggle_action_item(request, item_id):
    item = SessionActionItem.objects.filter(id=item_id).first()

    if not item:
        return Response({"error": "Not found"}, status=404)

    item.is_done = not item.is_done
    item.save()

    return Response({"is_done": item.is_done})


# ===============================
# GET ACTION ITEMS
# ===============================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_action_items(request, session_id):
    items = SessionActionItem.objects.filter(session_id=session_id)

    return Response([
        {
            "id": i.id,
            "text": i.text,
            "is_done": i.is_done
        } for i in items
    ])


# ===============================
# AI CHATBOT — Powered by Groq (Free)
# ===============================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def custom_ai_chat(request):
    user_message = request.data.get("message", "").strip()

    if not user_message:
        return Response({"error": "Message is required"}, status=400)

    try:
        client = Groq(api_key=config("GROQ_API_KEY"))

        chat = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are SkillSwap AI Assistant. "
                        "SkillSwap is a platform where users exchange skills — they teach one skill and learn another. "
                        "Features include: skill matching, session rooms, PDF sharing, action items, "
                        "video calls (unlocked after 3 days of chat + 10 messages), credits wallet, leaderboard, and swap requests. "
                        "Help users with SkillSwap features, coding questions (React, Django, JavaScript, Python, HTML, CSS), "
                        "and general learning guidance. Be friendly, clear, and concise. Keep answers short and helpful."
                    )
                },
                {"role": "user", "content": user_message}
            ]
        )

        reply = chat.choices[0].message.content
        return Response({"reply": reply, "suggestions": []})

    except Exception as e:
        return Response({
            "reply": "Sorry, I could not answer right now. Please try again!",
            "suggestions": [
                "What is React?",
                "How does SkillSwap work?",
                "How to unlock video call?"
            ]
        }, status=500)
