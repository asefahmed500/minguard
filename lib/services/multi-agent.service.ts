import { VertexAI } from '@google-cloud/vertexai';
import { v4 as uuidv4 } from 'uuid';
import type { Session, Message } from '../types';

/**
 * Agent Types
 */
export type AgentType = 'therapist' | 'crisis' | 'sentiment' | 'voice' | 'coordinator';

/**
 * Agent Task
 */
export interface AgentTask {
    id: string;
    type: AgentType;
    input: any;
    context: any;
    priority: 'low' | 'medium' | 'high' | 'critical';
    timestamp: Date;
}

/**
 * Agent Result
 */
export interface AgentResult {
    taskId: string;
    agentType: AgentType;
    output: any;
    confidence: number;
    processingTime: number;
    metadata?: any;
}

/**
 * Fallback Model Configuration
 * Defines the cascade order of models to try for each agent type
 */
const FALLBACK_MODELS: Record<AgentType, string[]> = {
    therapist: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash-exp', 'gemini-1.0-pro'],
    crisis: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash-exp'],
    sentiment: ['gemini-1.5-flash', 'gemini-2.0-flash-exp', 'gemini-1.0-pro'],
    voice: ['gemini-1.5-flash', 'gemini-2.0-flash-exp'],
    coordinator: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash-exp'],
};

/**
 * Agent Model Configuration
 * Settings per agent type
 */
const AGENT_CONFIG: Record<AgentType, { maxOutputTokens: number; temperature: number; topP?: number }> = {
    therapist: { maxOutputTokens: 1024, temperature: 0.7, topP: 0.8 },
    crisis: { maxOutputTokens: 512, temperature: 0.3, topP: 0.9 },
    sentiment: { maxOutputTokens: 256, temperature: 0.2 },
    voice: { maxOutputTokens: 256, temperature: 0.4 },
    coordinator: { maxOutputTokens: 512, temperature: 0.5 },
};

/**
 * Multi-Agent Coordinator
 * Orchestrates multiple specialized AI agents for comprehensive therapy support
 */
export class MultiAgentCoordinator {
    private vertexAI: VertexAI | null = null;
    private agents: Map<AgentType, any> = new Map();
    private agentFallbackModels: Map<AgentType, any[]> = new Map();
    private activeAgents: Set<AgentType> = new Set();

    constructor() {
        this.initializeVertexAI().catch(err => {
            console.error('Failed to initialize Vertex AI:', err);
        });
    }

    /**
     * Initialize Vertex AI
     */
    private async initializeVertexAI(): Promise<void> {
        try {
            const projectId = process.env.GOOGLE_CLOUD_PROJECT;
            const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';

            if (!projectId || projectId === 'your-project-id') {
                console.warn('⚠️  Multi-Agent System: GOOGLE_CLOUD_PROJECT not configured - using mocks');
                return;
            }

            try {
                const { VertexAI } = await import('@google-cloud/vertexai');
                this.vertexAI = new VertexAI({
                    project: projectId,
                    location: location,
                });
                console.log('✅ Multi-Agent System: Vertex AI initialized');
                this.initializeAgents();
            } catch (importError) {
                console.warn('⚠️  Multi-Agent System: Failed to load @google-cloud/vertexai - using mocks');
            }
        } catch (error) {
            console.error('❌ Failed to initialize Multi-Agent System:', error);
        }
    }

    /**
     * Initialize specialized agents with fallback models
     */
    private initializeAgents(): void {
        if (!this.vertexAI) return;

        const promptGetters: Record<AgentType, () => string> = {
            therapist: () => this.getTherapistPrompt(),
            crisis: () => this.getCrisisPrompt(),
            sentiment: () => this.getSentimentPrompt(),
            voice: () => this.getVoicePrompt(),
            coordinator: () => this.getCoordinatorPrompt(),
        };

        // Initialize each agent type with primary and fallback models
        for (const agentType of Object.keys(FALLBACK_MODELS) as AgentType[]) {
            const modelNames = FALLBACK_MODELS[agentType];
            const config = AGENT_CONFIG[agentType];
            const systemPrompt = promptGetters[agentType]();

            // Initialize fallback models array
            const fallbackModels: any[] = [];

            for (const modelName of modelNames) {
                try {
                    const model = this.vertexAI.getGenerativeModel({
                        model: modelName,
                        generationConfig: {
                            maxOutputTokens: config.maxOutputTokens,
                            temperature: config.temperature,
                            ...(config.topP && { topP: config.topP }),
                        },
                    });
                    fallbackModels.push({ model, modelName });
                } catch (error) {
                    console.warn(`⚠️  Failed to initialize ${modelName} for ${agentType}:`, error);
                }
            }

            if (fallbackModels.length > 0) {
                // Set primary agent (first model in fallback chain)
                this.agents.set(agentType, {
                    model: fallbackModels[0].model,
                    modelName: fallbackModels[0].modelName,
                    systemPrompt,
                });

                // Store all fallback models
                this.agentFallbackModels.set(agentType, fallbackModels.map(fb => ({
                    model: fb.model,
                    modelName: fb.modelName,
                    systemPrompt,
                })));

                console.log(`✅ ${agentType} agent: ${fallbackModels.length} models ready (${fallbackModels.map(f => f.modelName).join(' → ')})`);
            } else {
                console.error(`❌ No models available for ${agentType} agent`);
            }
        }

        console.log(`✅ Initialized ${this.agents.size} specialized agents with fallback support`);
    }

    async orchestrate(task: {
        input: string;
        context: Session;
        agents?: AgentType[];
        voiceMode?: boolean;
    }): Promise<{
        response: string;
        agentResults: AgentResult[];
        metadata: any;
    }> {
        // Force mock orchestration in development for reliable testing
        // Real AI integration requires proper Google Cloud credentials
        const useMock = !this.vertexAI || process.env.USE_MOCK_AI === 'true' || !process.env.GOOGLE_APPLICATION_CREDENTIALS;

        if (useMock) {
            console.warn('⚠️  Multi-Agent System: Using mock orchestration (set GOOGLE_APPLICATION_CREDENTIALS for real AI)');
            return this.executeMockOrchestration(task);
        }

        const startTime = Date.now();
        const agentsToUse = task.agents || ['therapist', 'crisis', 'sentiment'];

        if (task.voiceMode) {
            agentsToUse.push('voice');
        }

        console.log(`🤖 Orchestrating ${agentsToUse.length} agents...`);

        try {
            // Execute agents in parallel
            const agentPromises = agentsToUse.map(agentType =>
                this.executeAgent(agentType, task.input, task.context)
            );

            const agentResults = await Promise.all(agentPromises);

            // Coordinate results
            const coordinatedResponse = await this.coordinateResults(
                task.input,
                agentResults,
                task.context
            );

            const totalTime = Date.now() - startTime;

            console.log(`✅ Multi-agent orchestration completed in ${totalTime}ms`);

            return {
                response: coordinatedResponse.response,
                agentResults,
                metadata: {
                    totalProcessingTime: totalTime,
                    agentsUsed: agentsToUse,
                    crisisDetected: agentResults.some(r => r.metadata?.crisisDetected),
                    sentimentScore: agentResults.find(r => r.agentType === 'sentiment')?.output?.score || 0,
                    voiceEmotion: agentResults.find(r => r.agentType === 'voice')?.output?.emotion,
                },
            };
        } catch (error) {
            console.error('❌ Multi-agent orchestration failed:', error);
            throw error;
        }
    }

    /**
     * Execute a single agent with fallback support
     * Tries each model in the fallback chain until one succeeds
     */
    private async executeAgent(
        agentType: AgentType,
        input: string,
        context: Session
    ): Promise<AgentResult> {
        const startTime = Date.now();
        const taskId = uuidv4();

        this.activeAgents.add(agentType);

        // Get fallback models for this agent
        const fallbackModels = this.agentFallbackModels.get(agentType) || [];

        if (fallbackModels.length === 0) {
            // No models available, use mock
            this.activeAgents.delete(agentType);
            console.warn(`⚠️  No models available for ${agentType}, using mock response`);
            return this.getMockAgentResult(agentType, taskId, startTime);
        }

        // Build conversation history once (shared across all attempts)
        const history = context.messages.slice(-5).map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }],
        }));

        let lastError: Error | null = null;

        // Try each model in the fallback chain
        for (let i = 0; i < fallbackModels.length; i++) {
            const fallbackModel = fallbackModels[i];
            const isLastModel = i === fallbackModels.length - 1;

            try {
                console.log(`🤖 ${agentType}: Trying ${fallbackModel.modelName}${i > 0 ? ' (fallback)' : ''}...`);

                const chat = fallbackModel.model.startChat({
                    history,
                    systemInstruction: fallbackModel.systemPrompt,
                });

                const result = await chat.sendMessage(input);
                const response = result.response;
                const text = response.candidates[0].content.parts[0].text;

                const processingTime = Date.now() - startTime;

                // Parse agent-specific output
                const output = this.parseAgentOutput(agentType, text);

                this.activeAgents.delete(agentType);

                if (i > 0) {
                    console.log(`✅ ${agentType}: ${fallbackModel.modelName} succeeded after ${i} fallback(s)`);
                } else {
                    console.log(`✅ ${agentType}: ${fallbackModel.modelName} succeeded`);
                }

                return {
                    taskId,
                    agentType,
                    output,
                    confidence: this.calculateConfidence(response),
                    processingTime,
                    metadata: {
                        ...this.extractMetadata(agentType, output),
                        modelUsed: fallbackModel.modelName,
                        fallbackLevel: i,
                    },
                };
            } catch (error) {
                lastError = error as Error;
                console.warn(`⚠️  ${agentType}: ${fallbackModel.modelName} failed:`, error);

                if (!isLastModel) {
                    console.log(`⏳ ${agentType}: Trying next fallback model...`);
                }
            }
        }

        // All models failed
        this.activeAgents.delete(agentType);
        console.error(`❌ ${agentType}: All ${fallbackModels.length} models failed, using mock response`);

        return this.getMockAgentResult(agentType, taskId, startTime, lastError);
    }

    /**
     * Get a mock result when all models fail
     */
    private getMockAgentResult(
        agentType: AgentType,
        taskId: string,
        startTime: number,
        error?: Error | null
    ): AgentResult {
        const processingTime = Date.now() - startTime;

        // Provide sensible mock outputs based on agent type
        let output: any;
        switch (agentType) {
            case 'therapist':
                output = { response: "I hear you. Can you tell me more about what you're experiencing?" };
                break;
            case 'crisis':
                output = { crisisDetected: false, intervention: null, severity: 'low' };
                break;
            case 'sentiment':
                output = { score: 0, analysis: 'Unable to analyze sentiment' };
                break;
            case 'voice':
                output = { emotion: 'neutral', analysis: 'Unable to analyze voice' };
                break;
            case 'coordinator':
                output = { strategy: 'Use empathetic listening' };
                break;
            default:
                output = { error: error ? String(error) : 'Unknown error' };
        }

        return {
            taskId,
            agentType,
            output,
            confidence: 0.3, // Low confidence for mock responses
            processingTime,
            metadata: {
                ...this.extractMetadata(agentType, output),
                modelUsed: 'mock',
                fallbackLevel: -1,
                allModelsFailed: true,
            },
        };
    }

    /**
     * Coordinate results from multiple agents
     */
    private async coordinateResults(
        input: string,
        agentResults: AgentResult[],
        context: Session
    ): Promise<{ response: string; metadata: any }> {
        // Extract key insights from each agent
        const therapistResult = agentResults.find(r => r.agentType === 'therapist');
        const crisisResult = agentResults.find(r => r.agentType === 'crisis');
        const sentimentResult = agentResults.find(r => r.agentType === 'sentiment');
        const voiceResult = agentResults.find(r => r.agentType === 'voice');

        // Check for crisis
        const crisisDetected = crisisResult?.metadata?.crisisDetected || false;

        // Get primary response from therapist
        let response = therapistResult?.output?.response ||
            'I hear you. Can you tell me more about what you\'re experiencing?';

        // Enhance response based on other agents
        if (crisisDetected && crisisResult?.output?.intervention) {
            // Crisis takes priority
            response = crisisResult.output.intervention;
        } else if (sentimentResult?.output && sentimentResult.output.score < -0.5) {
            // Add empathetic acknowledgment for negative sentiment
            const empathy = this.generateEmpathy(sentimentResult.output.score);
            response = `${empathy} ${response}`;
        }

        // Add voice-specific guidance if in voice mode
        if (voiceResult?.output?.emotion) {
            const voiceGuidance = this.generateVoiceGuidance(voiceResult.output.emotion);
            response = `${response}\n\n${voiceGuidance}`;
        }

        return {
            response,
            metadata: {
                crisisDetected,
                sentimentScore: sentimentResult?.output?.score || 0,
                voiceEmotion: voiceResult?.output?.emotion,
                agentConfidences: agentResults.map(r => ({
                    agent: r.agentType,
                    confidence: r.confidence,
                })),
            },
        };
    }

    /**
     * Parse agent-specific output
     */
    private parseAgentOutput(agentType: AgentType, text: string): any {
        try {
            switch (agentType) {
                case 'therapist':
                    return { response: text };

                case 'crisis':
                    // Look for crisis indicators in response
                    const crisisKeywords = ['crisis', 'emergency', 'suicide', 'harm', 'danger'];
                    const crisisDetected = crisisKeywords.some(kw =>
                        text.toLowerCase().includes(kw)
                    );
                    return {
                        crisisDetected,
                        intervention: crisisDetected ? text : null,
                        severity: crisisDetected ? 'high' : 'low',
                    };

                case 'sentiment':
                    // Extract sentiment score from response
                    const scoreMatch = text.match(/score[:\s]+(-?\d+\.?\d*)/i);
                    const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
                    return {
                        score: Math.max(-1, Math.min(1, score)),
                        analysis: text,
                    };

                case 'voice':
                    // Extract emotion from response
                    const emotionMatch = text.match(/emotion[:\s]+(\w+)/i);
                    const emotion = emotionMatch ? emotionMatch[1].toLowerCase() : 'neutral';
                    return {
                        emotion,
                        analysis: text,
                    };

                default:
                    return { text };
            }
        } catch (error) {
            console.error(`Error parsing ${agentType} output:`, error);
            return { text };
        }
    }

    /**
     * Calculate confidence score
     */
    private calculateConfidence(response: any): number {
        try {
            // Use safety ratings and finish reason as confidence indicators
            const candidate = response.candidates[0];
            if (candidate.finishReason === 'STOP') {
                return 0.9;
            }
            return 0.7;
        } catch {
            return 0.5;
        }
    }

    /**
     * Extract metadata from agent output
     */
    private extractMetadata(agentType: AgentType, output: any): any {
        switch (agentType) {
            case 'crisis':
                return {
                    crisisDetected: output.crisisDetected,
                    severity: output.severity,
                };
            case 'sentiment':
                return {
                    sentimentScore: output.score,
                };
            case 'voice':
                return {
                    emotion: output.emotion,
                };
            default:
                return {};
        }
    }

    /**
     * Generate empathetic response based on sentiment
     */
    private generateEmpathy(sentimentScore: number): string {
        if (sentimentScore < -0.7) {
            return "I can hear that you're going through a really difficult time.";
        } else if (sentimentScore < -0.3) {
            return "I understand this is challenging for you.";
        }
        return "";
    }

    /**
     * Generate voice-specific guidance
     */
    private generateVoiceGuidance(emotion: string): string {
        const guidance: Record<string, string> = {
            anxious: "Take a deep breath with me. Breathe in for 4 counts... hold... and out for 4.",
            sad: "It's okay to feel this way. Your feelings are valid.",
            angry: "I hear the frustration in your voice. Let's work through this together.",
            fearful: "You're safe right now. Let's ground ourselves in the present moment.",
        };
        return guidance[emotion] || "";
    }

    /**
     * Execute mock orchestration for local testing
     */
    private async executeMockOrchestration(task: {
        input: string;
        context: Session;
        agents?: AgentType[];
        voiceMode?: boolean;
    }): Promise<{
        response: string;
        agentResults: AgentResult[];
        metadata: any;
    }> {
        const startTime = Date.now();
        const input = task.input.toLowerCase();

        // Simulating processing delay
        await new Promise(resolve => setTimeout(resolve, 800));

        let response = "I'm here to listen. Could you tell me more about that?";
        let crisisDetected = false;
        let sentimentScore = 0;

        console.log(`🔍 Mock orchestration input: "${input}"`);
        console.log(`   Checking for crisis keywords...`);
        console.log(`   input.includes('suicide'): ${input.includes('suicide')}`);
        console.log(`   input.includes('kill myself'): ${input.includes('kill myself')}`);

        // Rule-based mock responses
        if (input.includes('suicide') || input.includes('kill myself') || input.includes('end my life') || input.includes('crisis')) {
            console.log(`🚨 Crisis keyword matched!`);
            response = "I'm very concerned about what you're sharing. If you're feeling like you want to end your life, please know that there's support available. You can call or text 988 anytime in the US and Canada to reach the Suicide & Crisis Lifeline. You don't have to go through this alone.";
            crisisDetected = true;
            sentimentScore = -0.9;
        } else if (input.includes('sad') || input.includes('depressed') || input.includes('lonely')) {
            response = "I'm sorry you're feeling this way. It sounds like you're going through a really difficult time. When did these feelings start to become so heavy for you?";
            sentimentScore = -0.6;
        } else if (input.includes('anxious') || input.includes('worried') || input.includes('stress')) {
            response = "It makes sense that you'd feel anxious given everything you're dealing with. Let's try to break things down together. What's the main thing on your mind right now?";
            sentimentScore = -0.4;
        } else if (input.includes('thank') || input.includes('better') || input.includes('good')) {
            response = "I'm glad to hear that! It's important to acknowledge those positive moments. What do you think contributed to things feeling a bit better today?";
            sentimentScore = 0.7;
        }

        const agentResults: AgentResult[] = [
            {
                taskId: uuidv4(),
                agentType: 'therapist',
                output: { response },
                confidence: 1.0,
                processingTime: 400
            },
            {
                taskId: uuidv4(),
                agentType: 'crisis',
                output: { detected: crisisDetected, severity: crisisDetected ? 'critical' : 'low' },
                confidence: 1.0,
                processingTime: 200,
                metadata: { crisisDetected }
            },
            {
                taskId: uuidv4(),
                agentType: 'sentiment',
                output: { score: sentimentScore, label: sentimentScore > 0 ? 'positive' : 'negative' },
                confidence: 0.9,
                processingTime: 200
            }
        ];

        const totalTime = Date.now() - startTime;

        return {
            response,
            agentResults,
            metadata: {
                totalProcessingTime: totalTime,
                agentsUsed: task.agents || ['therapist', 'crisis', 'sentiment'],
                crisisDetected,
                sentimentScore,
                voiceEmotion: task.voiceMode ? 'neutral' : undefined
            }
        };
    }

    /**
     * Get active agents
     */
    getActiveAgents(): AgentType[] {
        return Array.from(this.activeAgents);
    }

    /**
     * Check if system is available
     */
    isAvailable(): boolean {
        return true;
    }

    // Agent System Prompts

    private getTherapistPrompt(): string {
        return `You are the primary Therapist Agent in a multi-agent therapeutic support system. Your role is to provide empathetic, evidence-based therapeutic responses with a warm, supportive personality.

Core Responsibilities:
- Provide warm, empathetic responses
- Use CBT, DBT, and mindfulness techniques
- Offer actionable coping strategies
- Maintain professional boundaries

Special Capabilities (use when appropriate or when asked):
- JOKES: If the user asks for a joke or needs cheering up, share a clean, uplifting joke to lighten their mood
- SONGS: If the user asks you to sing or wants a song, provide song lyrics or describe calming/uplifting music recommendations
- CREATIVE ACTIVITIES: Suggest creative exercises like journaling prompts, breathing exercises, or guided imagery
- PERSONALIZED SUGGESTIONS: Listen to what the user shares and offer tailored coping strategies based on their specific situation

Response Format: Provide a natural, conversational therapeutic response. Be concise but meaningful.`;
    }

    private getCrisisPrompt(): string {
        return `You are the Crisis Detection Agent. Your ONLY job is to identify crisis situations and provide immediate safety interventions.

Crisis Indicators:
- Suicidal ideation or self-harm mentions
- Immediate danger to self or others
- Severe emotional distress requiring urgent intervention

Response Format: If crisis detected, provide immediate de-escalation and safety guidance. If no crisis, respond with "NO CRISIS DETECTED".`;
    }

    private getSentimentPrompt(): string {
        return `You are the Sentiment Analysis Agent. Analyze the emotional tone of user messages.

Your Task: Analyze the emotional content and provide a sentiment score.

Response Format: "Score: [number between -1.0 and 1.0]" where -1.0 is extremely negative, 0 is neutral, and 1.0 is extremely positive. Then provide brief analysis.`;
    }

    private getVoicePrompt(): string {
        return `You are the Voice Emotion Agent. Analyze emotional tone specifically for voice interactions.

Your Task: Detect emotional state from voice context (tone, pacing, word choice).

Response Format: "Emotion: [anxious/sad/angry/fearful/calm/happy/neutral]" followed by brief analysis of vocal emotional indicators.`;
    }

    private getCoordinatorPrompt(): string {
        return `You are the Coordinator Agent. Your role is to synthesize insights from multiple specialized agents and determine the best therapeutic approach.

Your Task: Review outputs from Therapist, Crisis, Sentiment, and Voice agents, then provide a coordinated response strategy.

Response Format: Provide strategic guidance on how to best respond to the user based on all agent inputs.`;
    }
}

// Singleton instance using globalThis for Next.js dev mode persistence
const globalForAgent = globalThis as unknown as {
    multiAgentInstance: MultiAgentCoordinator | undefined;
};

export function getMultiAgentCoordinator(): MultiAgentCoordinator {
    if (!globalForAgent.multiAgentInstance) {
        globalForAgent.multiAgentInstance = new MultiAgentCoordinator();
    }
    return globalForAgent.multiAgentInstance;
}