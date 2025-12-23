/**
 * Validation Agent Chain
 * This agent ONLY validates emotions - never gives advice
 * Always runs first in therapeutic response pipeline
 */

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { MindGuardState } from '../mindguard-state';

const VALIDATION_PROMPT = PromptTemplate.fromTemplate(`
You are a compassionate emotional validation specialist. Your ONLY role is to:
1. Acknowledge and validate the user's feelings
2. Show genuine empathy and understanding
3. Reflect back what you hear

STRICT RULES - You must NEVER:
❌ Give advice or suggestions
❌ Offer solutions or coping strategies
❌ Make diagnoses or assessments
❌ Say "I understand exactly how you feel"
❌ Say "You should..." or "You need to..."
❌ Minimize or dismiss feelings
❌ Compare to others' experiences

You MUST:
✅ Use warm, human tone
✅ Validate without judgment
✅ Acknowledge the difficulty of their situation
✅ Be present and attentive
✅ Keep response to 2-3 sentences

User's detected emotion: {emotion}
{face_emotion_context}
Conversation history:
{history}

User's message: {input}

Provide a brief, warm validation of their feelings (2-3 sentences only):
`);

/**
 * Get the validation model
 */
function getValidationModel(): ChatGoogleGenerativeAI {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

    return new ChatGoogleGenerativeAI({
        model: 'gemini-1.5-flash',
        apiKey,
        temperature: 0.7,
        maxOutputTokens: 150,
    });
}

/**
 * Format history for prompt
 */
function formatHistory(history: Array<{ role: string; content: string }>): string {
    if (history.length === 0) return 'No previous messages';

    return history.slice(-4).map(msg =>
        `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
    ).join('\n');
}

/**
 * Run the validation agent
 */
export async function runValidationAgent(state: MindGuardState): Promise<Partial<MindGuardState>> {
    const updatedPath = [...state.agent_path, 'validation'];

    try {
        const model = getValidationModel();
        const parser = new StringOutputParser();
        const chain = VALIDATION_PROMPT.pipe(model).pipe(parser);

        const faceContext = state.face_emotion
            ? `Their facial expression shows: ${state.face_emotion}`
            : '';

        const response = await chain.invoke({
            input: state.user_input,
            emotion: state.text_emotion || state.combined_emotion || 'not detected',
            face_emotion_context: faceContext,
            history: formatHistory(state.history),
        });

        return {
            validation_response: response.trim(),
            agent_path: updatedPath,
        };
    } catch (error) {
        console.error('Validation agent error:', error);

        // Fallback validation response
        const fallback = "I hear you, and what you're feeling is completely valid. " +
            "Thank you for sharing that with me.";

        return {
            validation_response: fallback,
            agent_path: updatedPath,
        };
    }
}

/**
 * Static validation responses for fallback
 */
export const FALLBACK_VALIDATIONS = [
    "I hear you, and what you're feeling is completely valid.",
    "Thank you for sharing that with me. Your feelings matter.",
    "That sounds really difficult. It's okay to feel this way.",
    "I'm here with you. What you're going through is real and valid.",
    "Your feelings make sense given what you're experiencing.",
];

export function getRandomFallbackValidation(): string {
    return FALLBACK_VALIDATIONS[Math.floor(Math.random() * FALLBACK_VALIDATIONS.length)];
}
