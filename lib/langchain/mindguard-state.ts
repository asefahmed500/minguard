/**
 * MindGuard State - Shared state for LangGraph therapy workflow
 * This state flows between all agents in the therapy pipeline
 */

export type RiskLevel = 'low' | 'medium' | 'high' | 'crisis';

export interface MindGuardState {
    // User input
    user_input: string;

    // Detected emotions
    text_emotion: string;
    face_emotion?: string;
    combined_emotion: string;
    emotion_confidence: number;

    // Risk assessment
    risk_level: RiskLevel;
    risk_keywords: string[];

    // Conversation history
    history: Array<{ role: 'user' | 'assistant'; content: string }>;

    // Agent outputs
    validation_response?: string;
    cbt_response?: string;
    crisis_response?: string;

    // Final output
    response: string;
    agent_path: string[];

    // Metadata
    session_id: string;
    timestamp: Date;

    // Safety flags
    requires_human_intervention: boolean;
    safety_disclaimer_shown: boolean;
}

/**
 * Create initial state for a new conversation
 */
export function createInitialState(
    sessionId: string,
    userInput: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
    faceEmotion?: string
): MindGuardState {
    return {
        user_input: userInput,
        text_emotion: 'neutral',
        face_emotion: faceEmotion,
        combined_emotion: 'neutral',
        emotion_confidence: 0,
        risk_level: 'low',
        risk_keywords: [],
        history,
        response: '',
        agent_path: [],
        session_id: sessionId,
        timestamp: new Date(),
        requires_human_intervention: false,
        safety_disclaimer_shown: false,
    };
}

/**
 * Risk level severity mapping
 */
export const RISK_SEVERITY: Record<RiskLevel, number> = {
    low: 0,
    medium: 1,
    high: 2,
    crisis: 3,
};

/**
 * Compare risk levels
 */
export function isHigherRisk(a: RiskLevel, b: RiskLevel): boolean {
    return RISK_SEVERITY[a] > RISK_SEVERITY[b];
}
