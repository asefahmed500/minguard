import { v4 as uuidv4 } from 'uuid';
import { getWebSocketService } from './websocket.service';
import { getMultiAgentCoordinator } from './multi-agent.service';
import { getElevenLabsService } from './elevenlabs.service';
import { getSessionStore } from './session-store.service';
import { getIncidentService } from './incident.service';
import { getTelemetryService } from './telemetry.service';
import type { Session } from '../types';

/**
 * Voice Call Status
 */
export type CallStatus = 'initiated' | 'ringing' | 'active' | 'ended' | 'failed';

/**
 * Call Trigger Type
 */
export type CallTrigger = 'crisis' | 'scheduled' | 'manual' | 'auto';

/**
 * Voice Call
 */
export interface VoiceCall {
    id: string;
    sessionId: string;
    userId: string;
    status: CallStatus;
    trigger: CallTrigger;
    startedAt: Date;
    endedAt?: Date;
    duration?: number; // seconds
    transcriptSegments: TranscriptSegment[];
    agentActivities: AgentActivity[];
    metadata: {
        crisisDetected: boolean;
        sentimentScore: number;
        interventionPoints: number;
        voiceEmotion?: string;
    };
}

/**
 * Transcript Segment
 */
export interface TranscriptSegment {
    id: string;
    speaker: 'user' | 'ai';
    text: string;
    timestamp: Date;
    confidence: number;
    sentiment?: number;
    emotion?: string;
}

/**
 * Agent Activity
 */
export interface AgentActivity {
    id: string;
    agentType: string;
    action: string;
    timestamp: Date;
    result: any;
    processingTime: number;
}

/**
 * Voice Call Service
 * Manages automated voice calls with multi-agent processing
 */
export class VoiceCallService {
    private activeCalls: Map<string, VoiceCall> = new Map();
    private multiAgent = getMultiAgentCoordinator();
    private elevenLabs = getElevenLabsService();
    private sessionStore = getSessionStore();
    private incidentService = getIncidentService();
    private telemetry = getTelemetryService();
    private callHistory: VoiceCall[] = [];

    /**
     * Initiate an automated voice call
     */
    async initiateCall(params: {
        sessionId: string;
        userId: string;
        trigger: CallTrigger;
        priority?: 'low' | 'medium' | 'high' | 'critical';
    }): Promise<VoiceCall> {
        const callId = uuidv4();

        console.log(`📞 Initiating voice call: ${callId} `);
        console.log(`   Trigger: ${params.trigger} `);
        console.log(`   Session: ${params.sessionId} `);

        const call: VoiceCall = {
            id: callId,
            sessionId: params.sessionId,
            userId: params.userId,
            status: 'initiated',
            trigger: params.trigger,
            startedAt: new Date(),
            transcriptSegments: [],
            agentActivities: [],
            metadata: {
                crisisDetected: false,
                sentimentScore: 0,
                interventionPoints: 0,
            },
        };

        this.activeCalls.set(callId, call);

        // Log telemetry
        this.telemetry.log('info', 'Voice call initiated', {
            callId,
            sessionId: params.sessionId,
            trigger: params.trigger,
        });

        this.telemetry.incrementCounter('voice.call.initiated');

        // Auto-start the call
        await this.startCall(callId);

        return call;
    }

    /**
     * Start an active call
     */
    private async startCall(callId: string): Promise<void> {
        const call = this.activeCalls.get(callId);
        if (!call) {
            throw new Error('Call not found');
        }

        console.log(`🎙️ Starting call: ${callId} `);

        // Update status
        call.status = 'active';

        // Get session context
        const session = await this.sessionStore.get(call.sessionId);
        if (!session) {
            throw new Error('Session not found');
        }

        // Generate opening message
        const openingMessage = this.generateOpeningMessage(call.trigger);

        // Synthesize opening speech
        const audioBuffer = await this.elevenLabs.generateSpeech(openingMessage);

        // Add to transcript
        this.addTranscriptSegment(call, {
            speaker: 'ai',
            text: openingMessage,
            confidence: 1.0,
        });

        console.log(`✅ Call started: ${callId} `);

        // Emit event for real-time dashboard
        this.emitCallEvent(call, 'call:started');
    }

    /**
     * Process user voice input
     */
    async processVoiceInput(callId: string, audioData: Buffer): Promise<{
        transcript: string;
        response: string;
        audioResponse: Buffer | null;
    }> {
        const call = this.activeCalls.get(callId);
        if (!call) {
            throw new Error('Call not found');
        }

        const startTime = Date.now();

        try {
            // 1. Transcribe audio (simulated for now - would use Google Speech-to-Text)
            const transcript = await this.transcribeAudio(audioData);

            console.log(`🎤 User said: ${transcript} `);

            // Add to transcript
            this.addTranscriptSegment(call, {
                speaker: 'user',
                text: transcript,
                confidence: 0.95,
            });

            // 2. Get session
            const session = await this.sessionStore.get(call.sessionId);
            if (!session) {
                throw new Error('Session not found');
            }

            // 3. Process through multi-agent system
            const agentResult = await this.multiAgent.orchestrate({
                input: transcript,
                context: session,
                agents: ['therapist', 'crisis', 'sentiment', 'voice'],
                voiceMode: true,
            });

            // Log agent activities
            agentResult.agentResults.forEach(result => {
                this.addAgentActivity(call, {
                    agentType: result.agentType,
                    action: 'process_input',
                    result: result.output,
                    processingTime: result.processingTime,
                });
            });

            // Update call metadata
            call.metadata.crisisDetected = agentResult.metadata.crisisDetected;
            call.metadata.sentimentScore = agentResult.metadata.sentimentScore;
            call.metadata.voiceEmotion = agentResult.metadata.voiceEmotion;

            // Emit sentiment update
            this.emitCallEvent(call, 'sentiment:update');

            // Handle crisis if detected
            if (agentResult.metadata.crisisDetected) {
                await this.handleCrisisInCall(call, session);
            }

            // 4. Generate voice response
            const responseText = agentResult.response;
            const audioResponse = await this.elevenLabs.generateSpeech(responseText);

            // Add to transcript
            this.addTranscriptSegment(call, {
                speaker: 'ai',
                text: responseText,
                confidence: 1.0,
                sentiment: agentResult.metadata.sentimentScore,
                emotion: agentResult.metadata.voiceEmotion,
            });

            const processingTime = Date.now() - startTime;
            console.log(`✅ Voice processing completed in ${processingTime} ms`);

            // Emit real-time update
            this.emitCallEvent(call, 'transcript:update');

            return {
                transcript,
                response: responseText,
                audioResponse,
            };
        } catch (error) {
            console.error('❌ Voice processing failed:', error);
            throw error;
        }
    }

    /**
     * Process text input (for testing without actual voice)
     */
    async processTextInput(callId: string, text: string): Promise<{
        response: string;
        audioResponse: Buffer | null;
    }> {
        const call = this.activeCalls.get(callId);
        if (!call) {
            throw new Error('Call not found');
        }

        console.log(`💬 Processing text input: ${text} `);

        // Add to transcript
        this.addTranscriptSegment(call, {
            speaker: 'user',
            text,
            confidence: 1.0,
        });

        // Get session
        const session = await this.sessionStore.get(call.sessionId);
        if (!session) {
            throw new Error('Session not found');
        }

        // Process through multi-agent system
        const agentResult = await this.multiAgent.orchestrate({
            input: text,
            context: session,
            agents: ['therapist', 'crisis', 'sentiment', 'voice'],
            voiceMode: true,
        });

        // Log agent activities
        agentResult.agentResults.forEach(result => {
            this.addAgentActivity(call, {
                agentType: result.agentType,
                action: 'process_text',
                result: result.output,
                processingTime: result.processingTime,
            });
        });

        // Update metadata
        call.metadata.crisisDetected = agentResult.metadata.crisisDetected;
        call.metadata.sentimentScore = agentResult.metadata.sentimentScore;
        call.metadata.voiceEmotion = agentResult.metadata.voiceEmotion;

        console.log(`📊 Agent result metadata:`, agentResult.metadata);
        console.log(`   crisisDetected: ${agentResult.metadata.crisisDetected}`);
        console.log(`   sentimentScore: ${agentResult.metadata.sentimentScore}`);

        // Emit sentiment update
        this.emitCallEvent(call, 'sentiment:update');

        // Handle crisis if detected
        if (agentResult.metadata.crisisDetected) {
            console.log(`🚨 Crisis detected! Calling handleCrisisInCall...`);
            await this.handleCrisisInCall(call, session);
        }

        // Generate voice response
        const responseText = agentResult.response;
        const audioResponse = await this.elevenLabs.generateSpeech(responseText);

        // Add to transcript
        this.addTranscriptSegment(call, {
            speaker: 'ai',
            text: responseText,
            confidence: 1.0,
            sentiment: agentResult.metadata.sentimentScore,
            emotion: agentResult.metadata.voiceEmotion,
        });

        // Emit real-time update
        this.emitCallEvent(call, 'transcript:update');

        return {
            response: responseText,
            audioResponse,
        };
    }

    /**
     * End a call
     */
    async endCall(callId: string): Promise<VoiceCall> {
        const call = this.activeCalls.get(callId);
        if (!call) {
            throw new Error('Call not found');
        }

        console.log(`📴 Ending call: ${callId} `);

        call.status = 'ended';
        call.endedAt = new Date();
        call.duration = Math.floor((call.endedAt.getTime() - call.startedAt.getTime()) / 1000);

        // Generate closing message
        const closingMessage = this.generateClosingMessage(call);
        const audioResponse = await this.elevenLabs.generateSpeech(closingMessage);

        this.addTranscriptSegment(call, {
            speaker: 'ai',
            text: closingMessage,
            confidence: 1.0,
        });

        // Move to history
        this.callHistory.push(call);
        this.activeCalls.delete(callId);

        // Log telemetry
        this.telemetry.log('info', 'Voice call ended', {
            callId,
            duration: call.duration,
            segmentCount: call.transcriptSegments.length,
            crisisDetected: call.metadata.crisisDetected,
        });

        this.telemetry.incrementCounter('voice.call.ended');

        // Emit event
        this.emitCallEvent(call, 'call:ended');

        return call;
    }

    /**
     * Get call by ID
     */
    getCall(callId: string): VoiceCall | undefined {
        return this.activeCalls.get(callId) ||
            this.callHistory.find(c => c.id === callId);
    }

    /**
     * Get all active calls
     */
    getActiveCalls(): VoiceCall[] {
        return Array.from(this.activeCalls.values());
    }

    /**
     * Get call history
     */
    getCallHistory(limit: number = 10): VoiceCall[] {
        return this.callHistory.slice(-limit);
    }

    /**
     * Transcribe audio (placeholder - would integrate Google Speech-to-Text)
     */
    private async transcribeAudio(audioData: Buffer): Promise<string> {
        // TODO: Integrate Google Cloud Speech-to-Text
        // For now, return a placeholder
        return "This is a simulated transcription. In production, this would use Google Speech-to-Text API.";
    }

    /**
     * Add transcript segment
     */
    private addTranscriptSegment(call: VoiceCall, segment: Omit<TranscriptSegment, 'id' | 'timestamp'>): void {
        const newSegment: TranscriptSegment = {
            id: uuidv4(),
            timestamp: new Date(),
            ...segment,
        };
        call.transcriptSegments.push(newSegment);
    }

    /**
     * Add agent activity
     */
    private addAgentActivity(call: VoiceCall, activity: Omit<AgentActivity, 'id' | 'timestamp'>): void {
        const newActivity: AgentActivity = {
            id: uuidv4(),
            timestamp: new Date(),
            ...activity,
        };
        call.agentActivities.push(newActivity);
    }

    /**
     * Handle crisis detection in call
     */
    private async handleCrisisInCall(call: VoiceCall, session: Session): Promise<void> {
        console.log(`🚨 Crisis detected in call: ${call.id} `);

        call.metadata.interventionPoints++;

        // Create P1 incident
        await this.incidentService.createIncident(
            'P1',
            'Crisis Detected in Voice Call',
            {
                sessionId: call.sessionId,
                userId: call.userId,
                conversationHistory: session.messages,
                triggerReason: 'crisis_in_voice_call',
                telemetryData: {
                    callId: call.id,
                    transcript: call.transcriptSegments,
                    sentimentScore: call.metadata.sentimentScore,
                },
            }
        );

        // Emit crisis alert
        this.emitCallEvent(call, 'crisis:detected');
    }

    /**
     * Generate opening message based on trigger
     */
    private generateOpeningMessage(trigger: CallTrigger): string {
        switch (trigger) {
            case 'crisis':
                return "Hello, I'm here to help. I noticed you might be going through a difficult time. I'm here to listen and support you. How are you feeling right now?";
            case 'scheduled':
                return "Hello! This is your scheduled check-in. I'm here to see how you're doing. How have things been since we last talked?";
            case 'manual':
                return "Hello! I'm glad you reached out. I'm here to listen and support you. What's on your mind today?";
            default:
                return "Hello! I'm MindGuard, your AI therapy assistant. I'm here to provide support and guidance. How can I help you today?";
        }
    }

    /**
     * Generate closing message
     */
    private generateClosingMessage(call: VoiceCall): string {
        const duration = call.duration || 0;
        const minutes = Math.floor(duration / 60);

        return `Thank you for talking with me today.We spoke for about ${minutes} minutes.Remember, I'm always here if you need support. Take care of yourself.`;
    }

    /**
     * Emit call event (placeholder for WebSocket integration)
     */
    private emitCallEvent(call: VoiceCall, event: string): void {
        const wsService = getWebSocketService();

        console.log(`📡 emitCallEvent: ${event} for call ${call.id}`);
        console.log(`   wsService.isAvailable(): ${wsService.isAvailable()}`);
        console.log(`   globalThis.socketIO exists: ${!!(globalThis as any).socketIO}`);

        if (!wsService.isAvailable()) {
            console.warn('⚠️  WebSocket service not available - event not emitted');
            return;
        }

        console.log(`✅ Sending WS Event: ${event} for call ${call.id}`);

        switch (event) {
            case 'call:started':
                wsService.emitCallStarted(call);
                break;
            case 'call:ended':
                wsService.emitCallEnded(call);
                break;
            case 'crisis:detected':
                wsService.emitCrisisDetected(call.id, call.sessionId, {
                    sentimentScore: call.metadata.sentimentScore,
                    interventionPoints: call.metadata.interventionPoints,
                });
                break;
            case 'transcript:update':
                const latestSegment = call.transcriptSegments[call.transcriptSegments.length - 1];
                if (latestSegment) {
                    wsService.emitTranscriptUpdate(call.id, latestSegment);
                }
                break;
            case 'sentiment:update':
                wsService.emitSentimentUpdate(call.id, call.sessionId, call.metadata.sentimentScore);
                break;
        }
    }

    /**
     * Check if service is available
     */
    isAvailable(): boolean {
        return true;
    }
}

// Singleton instance using globalThis for Next.js dev mode persistence
const globalForVoice = globalThis as unknown as {
    voiceCallInstance: VoiceCallService | undefined;
};

export function getVoiceCallService(): VoiceCallService {
    if (!globalForVoice.voiceCallInstance) {
        globalForVoice.voiceCallInstance = new VoiceCallService();
    }
    return globalForVoice.voiceCallInstance;
}
