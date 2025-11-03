from django.db import models
from django.utils import timezone
from django.contrib.postgres.fields import ArrayField

class Conversation(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('ended', 'Ended'),
    ]

    title = models.CharField(max_length=255, default="New Conversation")
    start_time = models.DateTimeField(default=timezone.now)
    end_time = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='active')
    summary = models.TextField(blank=True, null=True)
    # Field to store the embedding of the entire conversation summary for semantic search
    # Using ArrayField of floats as a placeholder for vector storage (768 is a common embedding size)
    summary_embedding = ArrayField(models.FloatField(), blank=True, null=True, size=768) 

    class Meta:
        ordering = ['-start_time']

    def __str__(self):
        return f"Conversation {self.id}: {self.title}"

class Message(models.Model):
    SENDER_CHOICES = [
        ('user', 'User'),
        ('ai', 'AI'),
    ]

    conversation = models.ForeignKey(Conversation, related_name='messages', on_delete=models.CASCADE)
    sender = models.CharField(max_length=10, choices=SENDER_CHOICES)
    content = models.TextField()
    timestamp = models.DateTimeField(default=timezone.now)
    # Field to store the embedding of the message content for semantic search (optional, but good for fine-grained search)
    content_embedding = ArrayField(models.FloatField(), blank=True, null=True, size=768)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"Message {self.id} from {self.sender} in Conversation {self.conversation.id}"
