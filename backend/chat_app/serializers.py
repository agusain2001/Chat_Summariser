from rest_framework import serializers
from .models import Conversation, Message

class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ['id', 'conversation', 'sender', 'content', 'timestamp']
        read_only_fields = ['timestamp']

class ConversationSerializer(serializers.ModelSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta:
        model = Conversation
        fields = ['id', 'title', 'start_time', 'end_time', 'status', 'summary', 'messages']
        read_only_fields = ['start_time', 'end_time', 'status', 'summary']

class ConversationListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Conversation
        fields = ['id', 'title', 'start_time', 'end_time', 'status', 'summary']
        read_only_fields = ['start_time', 'end_time', 'status', 'summary']
