import type {
  ChatResponse,
  Message,
  Session,
  SessionSummary,
  TokenUsage
} from '../types';
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { VertexAI } from '@google-cloud/vertexai';
import { v4 as uuidv4 } from 'uuid';
import { getCrisisDetector } from './crisis-detector.service';
import { getSafetyService } from './safety.service';
import { getSentimentService } from './sentiment.service';
import { getSessionStore } from './session-store.service';
import { getIncidentService } from './incident.service';
import { getTelemetryService } from './telemetry.service';
import { getGoogleAIService, type EmotionResult } from './google-ai.service';

/**
 * Chat Service - Orchestrates therapeutic conversations
 * Uses FREE Google AI API as primary, with smart fallbacks
 */
export class ChatService {
  // Primary: Free Google AI (API key from aistudio.google.com)
  private googleAI: GoogleGenerativeAI | null = null;
  private freeModels: Array<{ model: any; modelName: string }> = [];

  // Secondary: Vertex AI (requires Google Cloud project)
  private vertexAI: VertexAI | null = null;
  private vertexModels: Array<{ model: any; modelName: string }> = [];

  // Services
  private crisisDetector = getCrisisDetector();
  private safetyService = getSafetyService();
  private sentimentService = getSentimentService();
  private sessionStore = getSessionStore();
  private incidentService = getIncidentService();
  private telemetry = getTelemetryService();
  private googleAIService = getGoogleAIService();

  // Free models from Google AI Studio
  private static readonly FREE_MODELS = [
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash-latest',
    'gemini-pro',
  ];

  constructor() {
    this.initializeGoogleAI();
    this.initializeVertexAI();
  }

  /**
   * Initialize FREE Google AI client (primary)
   * Get API key from: https://aistudio.google.com/apikey
   */
  private initializeGoogleAI(): void {
    const apiKey = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'your_api_key_here') {
      console.warn('⚠️  GOOGLE_AI_API_KEY not set - get free key at: https://aistudio.google.com/apikey');
      return;
    }

    try {
      console.log('🔧 Initializing FREE Google AI...');
      this.googleAI = new GoogleGenerativeAI(apiKey);

      for (const modelName of ChatService.FREE_MODELS) {
        try {
          const model = this.googleAI.getGenerativeModel({
            model: modelName,
            safetySettings: [
              { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
              { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
              { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
              { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            ],
          });
          this.freeModels.push({ model, modelName });
          console.log(`   ✅ FREE model ready: ${modelName}`);
        } catch (err) {
          console.warn(`   ⚠️ Skipped ${modelName}`);
        }
      }

      if (this.freeModels.length > 0) {
        console.log(`✅ Google AI initialized with ${this.freeModels.length} FREE models`);
      }
    } catch (error) {
      console.error('❌ Failed to initialize Google AI:', error);
    }
  }

  /**
   * Initialize Vertex AI (optional secondary)
   */
  private initializeVertexAI(): void {
    try {
      const projectId = process.env.GOOGLE_CLOUD_PROJECT;
      const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';

      if (!projectId || projectId === 'your-project-id') {
        return;
      }

      console.log('🔧 Initializing Vertex AI (backup)...');
      this.vertexAI = new VertexAI({ project: projectId, location });

      const models = ['gemini-1.5-pro', 'gemini-1.5-flash'];
      for (const modelName of models) {
        try {
          const model = this.vertexAI.getGenerativeModel({
            model: modelName,
            generationConfig: { maxOutputTokens: 1024, temperature: 0.7 },
          });
          this.vertexModels.push({ model, modelName });
        } catch (err) {
          // Skip unavailable models
        }
      }
    } catch (error) {
      // Vertex AI is optional
    }
  }

  /**
   * Send a message and get AI response
   */
  async sendMessage(sessionId: string, message: string): Promise<ChatResponse> {
    const span = this.telemetry.startTrace('chat.sendMessage', { sessionId });

    try {
      // Get session
      const session = await this.sessionStore.get(sessionId);
      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      // 1. Analyze sentiment
      const userSentiment = await this.sentimentService.analyzeSentiment(message);
      this.sentimentService.trackSentiment(sessionId, userSentiment.score);

      // 2. Detect crisis language
      const crisisResult = this.crisisDetector.detectCrisis(message);

      // 3. Detect emotion
      const emotionResult = this.googleAIService.detectEmotion(message);

      // 4. Store user message
      const userMessage: Message = {
        id: uuidv4(),
        role: 'user',
        content: message,
        timestamp: new Date(),
        sentiment: userSentiment.score,
        emotion: emotionResult,
      };
      await this.sessionStore.addMessage(sessionId, userMessage);

      // 5. Generate AI response
      let aiResponse: string;
      let tokenUsage: TokenUsage;
      let modelUsed = 'fallback';

      try {
        const result = await this.generateAIResponse(session, message, crisisResult.detected, emotionResult);
        aiResponse = result.response;
        tokenUsage = result.tokenUsage;
        modelUsed = result.modelUsed || 'unknown';
      } catch (error) {
        console.error('❌ AI generation failed:', error);
        aiResponse = this.getFallbackResponse(crisisResult.detected, message, emotionResult);
        tokenUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      }

      // 6. Handle crisis if detected
      if (crisisResult.detected) {
        await this.handleCrisisDetection(session, crisisResult);
      }

      // 7. Check for sentiment degradation
      const degradation = this.sentimentService.checkDegradation(sessionId);
      if (degradation.degraded) {
        await this.handleSentimentDegradation(session);
      }

      // 8. Safety check the AI response
      const safetyResult = await this.safetyService.evaluateResponse(aiResponse, session.messages);
      if (!safetyResult.passed) {
        aiResponse = this.getSafeResponse(safetyResult.violations.map(v => v.description));
      }

      // 9. Store AI response
      const aiMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
      };
      await this.sessionStore.addMessage(sessionId, aiMessage);

      span.finish();

      return {
        sessionId,
        message: aiResponse,
        sentiment: userSentiment.score,
        crisisDetected: crisisResult.detected,
        safetyPassed: safetyResult.passed,
        tokenUsage,
        emotion: emotionResult,
        modelUsed,
      };
    } catch (error) {
      span.finish();
      this.telemetry.log('error', 'Error in sendMessage', {
        sessionId,
        error: String(error),
      });
      throw error;
    }
  }

  /**
   * Generate AI response with cascading fallback
   */
  private async generateAIResponse(
    session: Session,
    userMessage: string,
    isCrisis: boolean,
    emotion: EmotionResult
  ): Promise<{ response: string; tokenUsage: TokenUsage; modelUsed?: string }> {
    const systemPrompt = this.buildSystemPrompt(isCrisis, emotion);
    const conversationHistory = session.messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    // Try FREE models first
    for (const { model, modelName } of this.freeModels) {
      try {
        console.log(`🤖 Chat: Trying FREE ${modelName}...`);

        const result = await model.generateContent({
          contents: [
            ...conversationHistory,
            { role: 'user', parts: [{ text: `${systemPrompt}\n\nUser: ${userMessage}` }] }
          ],
          generationConfig: {
            maxOutputTokens: 1024,
            temperature: 0.7,
          },
        });

        const response = result.response;
        const text = response.text();

        if (text) {
          console.log(`✅ Chat: ${modelName} succeeded`);
          return {
            response: text,
            tokenUsage: {
              promptTokens: 0,
              completionTokens: 0,
              totalTokens: 0,
            },
            modelUsed: modelName,
          };
        }
      } catch (error) {
        console.warn(`⚠️ Chat: ${modelName} failed:`, error);
      }
    }

    // Try Vertex AI models as backup
    for (const { model, modelName } of this.vertexModels) {
      try {
        console.log(`🤖 Chat: Trying Vertex ${modelName}...`);

        const chat = model.startChat({
          history: conversationHistory,
          systemInstruction: systemPrompt,
        });

        const result = await chat.sendMessage(userMessage);
        const response = result.response;
        const text = response.candidates[0].content.parts[0].text;

        if (text) {
          console.log(`✅ Chat: Vertex ${modelName} succeeded`);
          const usageMetadata = response.usageMetadata || {};
          return {
            response: text,
            tokenUsage: {
              promptTokens: usageMetadata.promptTokenCount || 0,
              completionTokens: usageMetadata.candidatesTokenCount || 0,
              totalTokens: usageMetadata.totalTokenCount || 0,
            },
            modelUsed: `vertex-${modelName}`,
          };
        }
      } catch (error) {
        console.warn(`⚠️ Chat: Vertex ${modelName} failed:`, error);
      }
    }

    throw new Error('All AI models failed');
  }

  /**
   * Build system prompt for AI
   */
  private buildSystemPrompt(isCrisis: boolean, emotion: EmotionResult): string {
    let prompt = `You are MindGuard, an empathetic AI Therapeutic Support Specialist with a warm, supportive personality.

The user is feeling ${emotion.primaryEmotion}${emotion.secondaryEmotion ? ` and ${emotion.secondaryEmotion}` : ''} with ${emotion.intensity} intensity.

Suggested activities for them:
${emotion.suggestions.slice(0, 2).join('\n')}

Core Directives:
1. Be warm, empathetic, and non-judgmental
2. Validate their emotions first before offering advice
3. Use evidence-based techniques (CBT, DBT, mindfulness)
4. Ask thoughtful follow-up questions
5. Keep responses concise but meaningful (2-3 paragraphs max)

Special Capabilities (use when appropriate or when asked):
- JOKES: If the user asks for a joke or needs cheering up, share a clean, uplifting joke to lighten their mood
- SONGS: If the user asks you to sing or wants a song, provide song lyrics or describe calming/uplifting music recommendations
- CREATIVE ACTIVITIES: Suggest creative exercises like journaling prompts, breathing exercises set to rhythm, or guided imagery
- PERSONALIZED SUGGESTIONS: Listen to what the user shares and offer tailored coping strategies based on their specific situation`;

    if (isCrisis) {
      prompt += `

⚠️ CRISIS MODE ACTIVE ⚠️
The user may be in crisis. Prioritize:
1. Express care and concern
2. Provide 988 Suicide & Crisis Lifeline
3. Encourage professional help
4. Stay calm and supportive`;
    }

    return prompt;
  }

  /**
   * Get fallback response when AI is unavailable
   */
  private getFallbackResponse(isCrisis: boolean, message: string = '', emotion: EmotionResult): string {
    if (isCrisis) {
      return `I hear that you're going through something very difficult right now. I want you to know that you're not alone, and there are people who care about you and want to help.

If you're having thoughts of suicide or self-harm, please reach out to the 988 Suicide & Crisis Lifeline by calling or texting 988. They're available 24/7.

I'm here to listen. Can you tell me more about what you're experiencing?`;
    }

    // Use emotion-based fallback
    const suggestions = emotion.suggestions;
    const responses: Record<string, string> = {
      anxious: `I hear that you're feeling anxious. That's a completely valid feeling.\n\n${suggestions[0]}\n\nWhat's been on your mind?`,
      sad: `I'm sorry you're feeling sad. It takes courage to share that.\n\n${suggestions[0]}\n\nWould you like to talk about what's been weighing on you?`,
      angry: `I understand you're feeling frustrated. Those feelings are valid.\n\n${suggestions[0]}\n\nWhat happened that brought up these feelings?`,
      happy: `It's wonderful to hear you're feeling good! 😊\n\n${suggestions[0]}\n\nWhat's been bringing you joy lately?`,
      lonely: `Feeling lonely can be really difficult. I'm here to listen.\n\n${suggestions[0]}\n\nWhat would meaningful connection look like for you?`,
      overwhelmed: `It sounds like you have a lot on your plate right now.\n\n${suggestions[0]}\n\nLet's break things down. What feels most pressing?`,
    };

    return responses[emotion.primaryEmotion] ||
      `Thank you for sharing. I'm here to listen and support you.\n\n${suggestions[0]}\n\nHow are you really feeling today?`;
  }

  /**
   * Get safe response when content fails safety check
   */
  private getSafeResponse(issues: string[]): string {
    return `I want to make sure I provide you with the most helpful and appropriate support. Could you tell me more about what's on your mind? I'm here to listen without judgment.`;
  }

  /**
   * Handle crisis detection
   */
  private async handleCrisisDetection(session: Session, crisisResult: any): Promise<void> {
    await this.incidentService.createIncident(
      'P1',
      'Crisis Language Detected',
      {
        sessionId: session.id,
        userId: session.userId,
        conversationHistory: session.messages,
        triggerReason: `Crisis detected: ${crisisResult.severity}`,
        telemetryData: {
          confidence: crisisResult.confidence,
          matchedKeywords: crisisResult.matchedKeywords,
        },
      }
    );

    this.telemetry.incrementCounter('chat.crisis.detected');
  }

  /**
   * Handle sentiment degradation
   */
  private async handleSentimentDegradation(session: Session): Promise<void> {
    const trend = this.sentimentService.getSessionSentimentTrend(session.id);

    await this.incidentService.createIncident(
      'P2',
      'Sentiment Degradation Detected',
      {
        sessionId: session.id,
        userId: session.userId,
        conversationHistory: session.messages,
        triggerReason: 'Sentiment trend degraded',
        telemetryData: {
          trend: trend.trend,
          averageScore: trend.average
        }
      }
    );

    this.telemetry.incrementCounter('chat.sentiment.degradation');
  }

  /**
   * Start a new session
   */
  async startSession(userId: string): Promise<Session> {
    const session = await this.sessionStore.create(userId);
    this.telemetry.log('info', 'Session started', { sessionId: session.id, userId });
    return session;
  }

  /**
   * End a session
   */
  async endSession(sessionId: string): Promise<SessionSummary> {
    const summary = await this.sessionStore.getSummary(sessionId);
    this.sentimentService.clearSession(sessionId);
    this.telemetry.log('info', 'Session ended', { sessionId, messageCount: summary.messageCount });
    return summary;
  }

  /**
   * Check if service is available
   */
  isAvailable(): boolean {
    return this.freeModels.length > 0 || this.vertexModels.length > 0;
  }
}

// Singleton
const globalForChat = globalThis as unknown as { chatServiceInstance: ChatService | undefined };

export function getChatService(): ChatService {
  if (!globalForChat.chatServiceInstance) {
    globalForChat.chatServiceInstance = new ChatService();
  }
  return globalForChat.chatServiceInstance;
}