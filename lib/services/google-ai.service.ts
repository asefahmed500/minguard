import { GoogleGenerativeAI, GenerativeModel, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';

/**
 * Emotion types detected by the AI
 */
export type Emotion =
    | 'happy' | 'joyful' | 'excited' | 'grateful'
    | 'sad' | 'depressed' | 'lonely' | 'grieving'
    | 'anxious' | 'worried' | 'stressed' | 'overwhelmed'
    | 'angry' | 'frustrated' | 'irritated'
    | 'fearful' | 'scared' | 'panicked'
    | 'calm' | 'peaceful' | 'content'
    | 'hopeful' | 'optimistic'
    | 'neutral';

/**
 * Emotion detection result
 */
export interface EmotionResult {
    primaryEmotion: Emotion;
    secondaryEmotion?: Emotion;
    confidence: number;
    intensity: 'low' | 'medium' | 'high';
    suggestions: string[];
}

/**
 * Activity suggestions for each emotion
 */
const ACTIVITY_SUGGESTIONS: Record<string, string[]> = {
    happy: [
        '🎉 Share your joy with someone you care about',
        '📝 Write down what made you happy today',
        '🙏 Practice gratitude - list 3 things you appreciate',
    ],
    joyful: [
        '💃 Dance or move to your favorite music',
        '📸 Capture this moment in a photo or journal',
        '🤗 Spread the positivity - compliment someone',
    ],
    excited: [
        '📋 Channel this energy into a project',
        '🏃 Do some physical activity',
        '📞 Share your excitement with a friend',
    ],
    grateful: [
        '💌 Write a thank-you note to someone',
        '📖 Start a gratitude journal',
        '🧘 Take a moment of mindful appreciation',
    ],
    sad: [
        '🎵 Listen to comforting music',
        '🚶 Take a gentle walk outside',
        '📝 Journal your feelings without judgment',
        '🤗 Reach out to a trusted friend or family member',
    ],
    depressed: [
        '☀️ Get some sunlight, even for 5 minutes',
        '🛁 Take care of basic needs: shower, eat, hydrate',
        '📞 Consider talking to a professional',
        '🐾 Spend time with a pet or nature',
    ],
    lonely: [
        '💬 Send a message to someone you haven\'t talked to',
        '🌐 Join an online community for your interests',
        '📱 Call a friend or family member',
        '🤝 Volunteer or attend a local event',
    ],
    anxious: [
        '🌬️ Try 4-7-8 breathing: Inhale 4s, hold 7s, exhale 8s',
        '👀 5-4-3-2-1 grounding: Name 5 things you see, 4 you touch...',
        '🧘 Do a 5-minute guided meditation',
        '📝 Write down your worries, then set them aside',
    ],
    worried: [
        '📋 Make a list of what you can and can\'t control',
        '🎯 Focus on one small action step',
        '🌬️ Practice box breathing: 4s in, 4s hold, 4s out, 4s hold',
        '💭 Challenge the worry: Is it realistic?',
    ],
    stressed: [
        '⏸️ Take a 10-minute break',
        '🌳 Step outside for fresh air',
        '🎵 Listen to calming music',
        '📋 Prioritize: What\'s truly urgent?',
    ],
    overwhelmed: [
        '🛑 Pause and take 3 deep breaths',
        '📝 Brain dump everything onto paper',
        '🎯 Choose ONE thing to focus on',
        '🙅 It\'s okay to say no to extra requests',
    ],
    angry: [
        '🏃 Do some physical exercise',
        '📝 Write an angry letter (don\'t send it)',
        '⏸️ Take a timeout before responding',
        '🌬️ Count to 10 while breathing slowly',
    ],
    frustrated: [
        '⏸️ Step away and take a break',
        '🗣️ Express your frustration calmly',
        '🔍 Identify the root cause',
        '🎯 Focus on what you can change',
    ],
    fearful: [
        '🌬️ Ground yourself: Feel your feet on the floor',
        '💭 Name the fear out loud',
        '✋ Remember: Feelings are not facts',
        '🤝 Talk to someone you trust',
    ],
    scared: [
        '🏠 Go to a safe, comfortable space',
        '🌬️ Take slow, deep breaths',
        '📞 Call someone who makes you feel safe',
        '💭 Remind yourself: This will pass',
    ],
    calm: [
        '🧘 Enjoy this peaceful moment',
        '📝 Note what helped you reach this state',
        '🙏 Practice gratitude',
        '☕ Savor a quiet moment with tea or coffee',
    ],
    peaceful: [
        '🌿 Spend time in nature',
        '📖 Read something you enjoy',
        '🎨 Do a creative activity',
        '🧘 Extend this feeling with meditation',
    ],
    hopeful: [
        '🎯 Set a small, achievable goal',
        '📝 Write about your hopes and dreams',
        '🌱 Plant something or start a new project',
        '📞 Share your hopes with someone supportive',
    ],
    neutral: [
        '🤔 Check in: How are you really feeling?',
        '🚶 Take a walk and observe your surroundings',
        '📝 Journal about your day',
        '🎵 Listen to music and see what resonates',
    ],
};

/**
 * Emotion keyword mapping
 */
const EMOTION_KEYWORDS: Record<Emotion, string[]> = {
    happy: ['happy', 'glad', 'pleased', 'delighted', 'cheerful'],
    joyful: ['joyful', 'joy', 'elated', 'thrilled', 'ecstatic'],
    excited: ['excited', 'eager', 'enthusiastic', 'pumped', 'hyped'],
    grateful: ['grateful', 'thankful', 'appreciative', 'blessed'],
    sad: ['sad', 'unhappy', 'down', 'blue', 'melancholy'],
    depressed: ['depressed', 'hopeless', 'empty', 'numb', 'despair'],
    lonely: ['lonely', 'alone', 'isolated', 'abandoned', 'disconnected'],
    grieving: ['grieving', 'loss', 'mourning', 'heartbroken'],
    anxious: ['anxious', 'anxiety', 'nervous', 'uneasy', 'restless'],
    worried: ['worried', 'worry', 'concerned', 'apprehensive'],
    stressed: ['stressed', 'stress', 'tense', 'pressure', 'strained'],
    overwhelmed: ['overwhelmed', 'too much', 'can\'t cope', 'drowning'],
    angry: ['angry', 'mad', 'furious', 'enraged', 'livid'],
    frustrated: ['frustrated', 'frustrating', 'annoyed', 'irritated', 'fed up'],
    irritated: ['irritated', 'bothered', 'peeved', 'agitated'],
    fearful: ['fearful', 'afraid', 'frightened', 'terrified'],
    scared: ['scared', 'scary', 'fear', 'dread'],
    panicked: ['panicked', 'panic', 'frantic', 'alarmed'],
    calm: ['calm', 'relaxed', 'serene', 'tranquil'],
    peaceful: ['peaceful', 'peace', 'at ease', 'comfortable'],
    content: ['content', 'satisfied', 'fulfilled'],
    hopeful: ['hopeful', 'hope', 'optimistic', 'positive'],
    optimistic: ['optimistic', 'bright', 'promising', 'encouraged'],
    neutral: ['okay', 'fine', 'alright', 'so-so', 'meh'],
};

/**
 * Intensity keywords
 */
const INTENSITY_KEYWORDS = {
    high: ['very', 'extremely', 'incredibly', 'so', 'really', 'absolutely', 'completely', 'totally', 'utterly'],
    low: ['a bit', 'slightly', 'somewhat', 'kind of', 'a little', 'mildly'],
};

/**
 * Free Google AI Service
 * Uses @google/generative-ai package with free API key from AI Studio
 */
export class GoogleAIService {
    private genAI: GoogleGenerativeAI | null = null;
    private models: Map<string, GenerativeModel> = new Map();
    private availableModels: string[] = [];

    // Free models available via Google AI Studio
    private static readonly FREE_MODELS = [
        'gemini-2.0-flash',         // Latest fast model
        'gemini-2.0-flash-lite',    // Even faster, lighter
        'gemini-1.5-flash-latest',  // Latest 1.5 flash
        'gemini-pro',               // Stable option
    ];

    constructor() {
        this.initialize();
    }

    private initialize(): void {
        const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_API_KEY;

        if (!apiKey || apiKey === 'your_api_key_here') {
            console.warn('⚠️  GEMINI_API_KEY not configured');
            console.warn('   Get a free API key from: https://aistudio.google.com/apikey');
            return;
        }

        try {
            this.genAI = new GoogleGenerativeAI(apiKey);

            // Initialize all available models
            for (const modelName of GoogleAIService.FREE_MODELS) {
                try {
                    const model = this.genAI.getGenerativeModel({
                        model: modelName,
                        safetySettings: [
                            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
                            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
                        ],
                    });
                    this.models.set(modelName, model);
                    this.availableModels.push(modelName);
                    console.log(`   ✅ Loaded model: ${modelName}`);
                } catch (err) {
                    console.warn(`   ⚠️ Failed to load ${modelName}:`, err);
                }
            }

            if (this.availableModels.length > 0) {
                console.log(`✅ Google AI initialized with ${this.availableModels.length} free models`);
            } else {
                console.error('❌ No Google AI models available');
            }
        } catch (error) {
            console.error('❌ Failed to initialize Google AI:', error);
        }
    }

    /**
     * Generate a response with fallback across models
     */
    async generateResponse(
        prompt: string,
        systemPrompt: string = '',
        options: { maxTokens?: number; temperature?: number } = {}
    ): Promise<{ response: string; modelUsed: string }> {
        const { maxTokens = 1024, temperature = 0.7 } = options;

        if (this.availableModels.length === 0) {
            return {
                response: this.getFallbackResponse(prompt),
                modelUsed: 'fallback',
            };
        }

        const fullPrompt = systemPrompt ? `${systemPrompt}\n\nUser: ${prompt}` : prompt;
        let lastError: Error | null = null;

        // Try each model in order
        for (const modelName of this.availableModels) {
            const model = this.models.get(modelName);
            if (!model) continue;

            try {
                console.log(`🤖 Trying ${modelName}...`);

                const result = await model.generateContent({
                    contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
                    generationConfig: {
                        maxOutputTokens: maxTokens,
                        temperature,
                    },
                });

                const response = result.response;
                const text = response.text();

                if (text) {
                    console.log(`✅ ${modelName} succeeded`);
                    return { response: text, modelUsed: modelName };
                }
            } catch (error) {
                lastError = error as Error;
                console.warn(`⚠️ ${modelName} failed:`, error);
            }
        }

        console.error('❌ All models failed, using fallback');
        return {
            response: this.getFallbackResponse(prompt),
            modelUsed: 'fallback',
        };
    }

    /**
     * Detect emotion from text
     */
    detectEmotion(text: string): EmotionResult {
        const lowerText = text.toLowerCase();

        // Find matching emotions
        let primaryEmotion: Emotion = 'neutral';
        let secondaryEmotion: Emotion | undefined;
        let maxMatches = 0;
        let secondMaxMatches = 0;



        for (const [emotion, keywords] of Object.entries(EMOTION_KEYWORDS)) {
            let matches = 0;
            for (const keyword of keywords) {
                if (lowerText.includes(keyword)) {
                    matches++;
                }
            }
            if (matches > maxMatches) {
                secondMaxMatches = maxMatches;
                secondaryEmotion = primaryEmotion !== 'neutral' ? primaryEmotion : undefined;
                maxMatches = matches;
                primaryEmotion = emotion as Emotion;
            } else if (matches > secondMaxMatches && matches > 0) {
                secondMaxMatches = matches;
                secondaryEmotion = emotion as Emotion;
            }
        }

        // Determine intensity
        let intensity: 'low' | 'medium' | 'high' = 'medium';
        for (const word of INTENSITY_KEYWORDS.high) {
            if (lowerText.includes(word)) {
                intensity = 'high';
                break;
            }
        }
        if (intensity !== 'high') {
            for (const word of INTENSITY_KEYWORDS.low) {
                if (lowerText.includes(word)) {
                    intensity = 'low';
                    break;
                }
            }
        }

        // Get suggestions
        const suggestions = this.getSuggestions(primaryEmotion);

        // Calculate confidence
        const confidence = maxMatches > 0 ? Math.min(0.3 + maxMatches * 0.2, 1.0) : 0.3;

        return {
            primaryEmotion,
            secondaryEmotion,
            confidence,
            intensity,
            suggestions,
        };
    }

    /**
     * Get activity suggestions for an emotion
     */
    getSuggestions(emotion: Emotion | string): string[] {
        return ACTIVITY_SUGGESTIONS[emotion] || ACTIVITY_SUGGESTIONS['neutral'];
    }

    /**
     * Generate a therapeutic response
     */
    async generateTherapyResponse(
        userMessage: string,
        emotion: EmotionResult,
        conversationHistory: Array<{ role: string; content: string }> = []
    ): Promise<{ response: string; modelUsed: string }> {
        const systemPrompt = `You are MindGuard, a compassionate AI therapy assistant with a warm, supportive personality.

The user is currently feeling ${emotion.primaryEmotion}${emotion.secondaryEmotion ? ` and ${emotion.secondaryEmotion}` : ''} with ${emotion.intensity} intensity.

Guidelines:
1. Be warm, empathetic, and non-judgmental
2. Validate their emotions first
3. Offer evidence-based coping techniques (CBT, DBT, mindfulness)
4. Ask thoughtful follow-up questions
5. Keep responses concise but meaningful
6. If crisis language is detected, prioritize safety

Special Capabilities (use when appropriate or when asked):
- JOKES: If the user asks for a joke or needs cheering up, share a clean, uplifting joke to lighten their mood
- SONGS: If the user asks you to sing or wants a song, provide song lyrics or describe calming/uplifting music recommendations
- CREATIVE ACTIVITIES: Suggest creative exercises like journaling prompts, breathing exercises, or guided imagery
- PERSONALIZED SUGGESTIONS: Listen to what the user shares and offer tailored coping strategies

Suggested activities for their current state:
${emotion.suggestions.slice(0, 2).join('\n')}

Respond naturally as a supportive therapist.`;

        const historyContext = conversationHistory.length > 0
            ? `\n\nRecent conversation:\n${conversationHistory.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n')}\n\n`
            : '';

        return this.generateResponse(
            historyContext + `User: ${userMessage}`,
            systemPrompt,
            { maxTokens: 800, temperature: 0.7 }
        );
    }

    /**
     * Fallback response when AI is unavailable
     */
    private getFallbackResponse(input: string): string {
        const emotion = this.detectEmotion(input);
        const suggestions = emotion.suggestions;

        const responses: Record<string, string> = {
            anxious: `I hear that you're feeling anxious. That's a valid feeling, and you're not alone in this.\n\n${suggestions[0]}\n\nWhat's been on your mind?`,
            sad: `I'm sorry you're feeling sad. It takes courage to share that.\n\n${suggestions[0]}\n\nWould you like to talk about what's been weighing on you?`,
            angry: `I understand you're feeling frustrated. Those feelings are valid.\n\n${suggestions[0]}\n\nWhat happened that brought up these feelings?`,
            happy: `It's wonderful to hear you're feeling good! 😊\n\n${suggestions[0]}\n\nWhat's been bringing you joy lately?`,
            lonely: `Feeling lonely can be really difficult. I'm here to listen.\n\n${suggestions[0]}\n\nWhat would meaningful connection look like for you?`,
            overwhelmed: `It sounds like you have a lot on your plate right now.\n\n${suggestions[0]}\n\nLet's break things down. What feels most pressing?`,
            neutral: `Thank you for sharing. I'm here to listen and support you.\n\nHow are you really feeling today? Take your time.`,
        };

        return responses[emotion.primaryEmotion] || responses['neutral'];
    }

    /**
     * Check if service is available
     */
    isAvailable(): boolean {
        return this.availableModels.length > 0;
    }

    /**
     * Get list of available models
     */
    getAvailableModels(): string[] {
        return [...this.availableModels];
    }
}

// Singleton instance
const globalForGoogleAI = globalThis as unknown as {
    googleAIInstance: GoogleAIService | undefined;
};

export function getGoogleAIService(): GoogleAIService {
    if (!globalForGoogleAI.googleAIInstance) {
        globalForGoogleAI.googleAIInstance = new GoogleAIService();
    }
    return globalForGoogleAI.googleAIInstance;
}