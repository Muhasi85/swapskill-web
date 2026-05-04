from django.db import models
from users.models import User

class Skill(models.Model):
    mentor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='skills')
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=100)
    level = models.CharField(max_length=100)
    description = models.TextField()
    mentor_name = models.CharField(max_length=150, default='Community Mentor')
    thumbnail_url = models.URLField(blank=True, null=True)
    tags = models.CharField(max_length=300, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    def average_rating(self):
        reviews = self.reviews.all()
        if not reviews:
            return 0
        return round(sum(r.rating for r in reviews) / len(reviews), 1)


class Lesson(models.Model):
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='lessons')
    title = models.CharField(max_length=200)
    description = models.TextField()
    video_url = models.URLField(blank=True, null=True)
    video_file = models.FileField(upload_to='lesson_videos/', blank=True, null=True)
    pdf_file = models.FileField(upload_to='lesson_pdfs/', blank=True, null=True)
    duration_minutes = models.PositiveIntegerField(default=0)
    order = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.skill.title} - {self.title}"


class Enrollment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='enrollments')
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='enrollments')
    progress = models.PositiveIntegerField(default=0)
    completed_lessons = models.TextField(default='')
    enrolled_at = models.DateTimeField(auto_now_add=True)
    last_accessed = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'skill')


class Favorite(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='favorites')
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='favorited_by')

    class Meta:
        unique_together = ('user', 'skill')


class Review(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews')
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveIntegerField(default=5)
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class ChatMessage(models.Model):
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='received_messages')
    skill = models.ForeignKey(Skill, on_delete=models.SET_NULL, null=True, blank=True, related_name='messages')
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)


class ContactMessage(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField()
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    TYPES = (
        ('enrollment', 'Enrollment'),
        ('review', 'Review'),
        ('message', 'Message'),
        ('system', 'System'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=30, choices=TYPES, default='system')
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class UserSkill(models.Model):
    SKILL_TYPES = (
        ('offer', 'Offer'),
        ('learn', 'Learn'),
    )
    LEVELS = (
        ('Beginner', 'Beginner'),
        ('Intermediate', 'Intermediate'),
        ('Advanced', 'Advanced'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_skills')
    name = models.CharField(max_length=120)
    skill_type = models.CharField(max_length=20, choices=SKILL_TYPES)
    level = models.CharField(max_length=20, choices=LEVELS, default='Beginner')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'name', 'skill_type')
        ordering = ['name']


class CreditWallet(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='wallet')
    balance = models.IntegerField(default=5)
    updated_at = models.DateTimeField(auto_now=True)


class CreditTransaction(models.Model):
    TYPES = (
        ('earned', 'Earned'),
        ('spent', 'Spent'),
        ('bonus', 'Bonus'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='credit_transactions')
    points = models.IntegerField()
    transaction_type = models.CharField(max_length=20, choices=TYPES)
    note = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class SwapRequest(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
    )
    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_swap_requests')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_swap_requests')
    offered_skill = models.CharField(max_length=120)
    requested_skill = models.CharField(max_length=120)
    message = models.TextField(blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-updated_at']


class SwapSession(models.Model):
    STATUS_CHOICES = (
        ('scheduled', 'Scheduled'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    )

    ROOM_STATUS_CHOICES = (
        ('not_started', 'Not Started'),
        ('live', 'Live'),
        ('ended', 'Ended'),
    )
    chat_started_at = models.DateTimeField(null=True, blank=True)
    video_unlocked = models.BooleanField(default=False)

    swap = models.ForeignKey(SwapRequest, on_delete=models.CASCADE, related_name='sessions')
    scheduled_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='scheduled_swaps')
    scheduled_for = models.DateTimeField()
    duration_minutes = models.PositiveIntegerField(default=60)
    meeting_link = models.URLField(blank=True, default='')
    notes = models.TextField(blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')

    room_status = models.CharField(max_length=20, choices=ROOM_STATUS_CHOICES, default='not_started')
    is_muted = models.BooleanField(default=False)
    is_camera_off = models.BooleanField(default=False)
    is_screen_sharing = models.BooleanField(default=False)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['scheduled_for']


class SwapMessage(models.Model):
    swap = models.ForeignKey(SwapRequest, on_delete=models.CASCADE, related_name='chat_messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='swap_messages')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class SwapReview(models.Model):
    swap = models.ForeignKey(SwapRequest, on_delete=models.CASCADE, related_name='reviews')
    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='given_swap_reviews')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_swap_reviews')
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('swap', 'from_user')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.from_user.name} → {self.to_user.name} ({self.rating})"


class SessionResource(models.Model):
    session = models.ForeignKey(SwapSession, on_delete=models.CASCADE, related_name="resources")
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    file = models.FileField(upload_to="session_pdfs/")
    file_name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.file_name


class SessionActionItem(models.Model):
    session = models.ForeignKey(SwapSession, on_delete=models.CASCADE, related_name="action_items")
    text = models.CharField(max_length=300)
    is_done = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.text