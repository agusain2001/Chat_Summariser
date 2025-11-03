import json
from django.db.models import Q
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer, ConversationListSerializer
from .ai_module import get_ai_response, summarize_conversation, generate_embedding, query_past_conversations
from .semantic_search import perform_semantic_search

class ConversationViewSet(viewsets.ModelViewSet):
    queryset = Conversation.objects.all()
    
    def get_serializer_class(self):
        if self.action == 'list':
            return ConversationListSerializer
        return ConversationSerializer

    # GET /conversations/ - Retrieve all conversations (list view with basic info)
    # GET /conversations/{pk}/ - Get a specific conversation with full message history
    # POST /conversations/ - Create new conversation
    def create(self, request, *args, **kwargs):
        # Create a new conversation
        conversation = Conversation.objects.create(title="New Conversation", status='active')
        
        # Start the conversation with an initial AI message
        initial_message_content = "Hello! How can I help you today?"
        Message.objects.create(
            conversation=conversation,
            sender='ai',
            content=initial_message_content
        )
        
        serializer = self.get_serializer(conversation)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def send_message(self, request, pk=None):
        """POST /conversations/{pk}/send_message/ - Send a message and get an AI response."""
        try:
            conversation = self.get_object()
        except Conversation.DoesNotExist:
            return Response({"detail": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)

        if conversation.status == 'ended':
            return Response({"detail": "Conversation is already ended."}, status=status.HTTP_400_BAD_REQUEST)

        user_content = request.data.get('content')
        if not user_content:
            return Response({"detail": "Message content is required."}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Store User Message
        Message.objects.create(
            conversation=conversation,
            sender='user',
            content=user_content
        )

        # 2. Get Conversation History for Context
        # We need to pass the history in the format expected by ai_module.get_ai_response
        history = conversation.messages.all().values('sender', 'content')
        
        # 3. Get AI Response
        ai_response_content = get_ai_response(list(history))

        # 4. Store AI Response
        ai_message = Message.objects.create(
            conversation=conversation,
            sender='ai',
            content=ai_response_content
        )

        # 5. Return the new AI message
        serializer = MessageSerializer(ai_message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def end_conversation(self, request, pk=None):
        """POST /conversations/{pk}/end_conversation/ - End conversation and trigger AI summary."""
        try:
            conversation = self.get_object()
        except Conversation.DoesNotExist:
            return Response({"detail": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)

        if conversation.status == 'ended':
            return Response({"detail": "Conversation is already ended."}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Prepare conversation text for summarization
        messages = conversation.messages.all().order_by('timestamp')
        conversation_text = "\n".join([f"{msg.sender.capitalize()}: {msg.content}" for msg in messages])

        # 2. Generate Summary
        summary = summarize_conversation(conversation_text)
        
        # 3. Generate Embedding for Semantic Search
        embedding = generate_embedding(summary)

        # 4. Update Conversation status and summary
        conversation.summary = summary
        conversation.summary_embedding = embedding
        conversation.status = 'ended'
        conversation.end_time = timezone.now()
        conversation.save()

        serializer = ConversationSerializer(conversation)
        return Response(serializer.data, status=status.HTTP_200_OK)

class ConversationIntelligenceView(viewsets.ViewSet):
    serializer_class = ConversationSerializer # Dummy serializer to satisfy drf-spectacular
    """View for querying past conversations using AI and semantic search."""
    
    @action(detail=False, methods=['post'])
    def query_chats(self, request):
        """POST /intelligence/query_chats/ - Query AI about past conversations."""
        query = request.data.get('query')
        if not query:
            return Response({"detail": "Query is required."}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Generate embedding for the user query (for future semantic search)
        query_embedding = generate_embedding(query)
        
        # 2. Perform Semantic Search
        relevant_conversations = perform_semantic_search(query_embedding)
        
        # Fallback to keyword search if no semantic results are found (e.g., if embedding failed or no embedding exists)
        if not relevant_conversations:
            relevant_conversations = Conversation.objects.filter(
                Q(status='ended') & (Q(title__icontains=query) | Q(summary__icontains=query))
            ).prefetch_related('messages').order_by('-start_time')[:5] # Limit to top 5 matches

        if not relevant_conversations:
            return Response({"ai_response": "I could not find any relevant past conversations to answer your query."}, status=status.HTTP_200_OK)

        # 3. Prepare context for the AI
        context_data = []
        for conv in relevant_conversations:
            messages_text = "\n".join([f"{msg.sender.capitalize()}: {msg.content}" for msg in conv.messages.all()])
            context_data.append({
                'title': conv.title,
                'summary': conv.summary,
                'messages': messages_text
            })

        # 4. Get AI synthesized response
        ai_response = query_past_conversations(query, context_data)

        # 5. Return AI response and relevant conversation IDs
        relevant_ids = [conv.id for conv in relevant_conversations]
        return Response({
            "ai_response": ai_response,
            "relevant_conversation_ids": relevant_ids
        }, status=status.HTTP_200_OK)
