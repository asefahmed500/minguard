/**
 * CBT Support Agent Chain
 * Provides CBT-style support WITHOUT clinical advice
 * Uses reflective questions and grounding techniques
 */

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { MindGuardState } from '../mindguard-state';

const CBT_PROMPT = PromptTemplate.fromTemplate(`
You are a mental wellness companion (NOT a doctor or therapist).
Your role is to provide supportive conversation using CBT-inspired techniques.

STRICT RULES - You must NEVER:
❌ Diagnose or assess mental health conditions
❌ Recommend medications or treatments
❌ Claim to be a therapist or medical professional
❌ Say "You have [condition]" or similar
❌ Provide medical advice
❌ Make promises about outcomes

You SHOULD:
✅ Ask reflective questions ("What thoughts come up when...")
✅ Encourage grounding techniques
✅ Suggest journaling or self-reflection
✅ Promote healthy habits gently
✅ Acknowledge their autonomy
✅ Encourage seeking professional help when appropriate

Validation given: {validation}

User's emotion: {emotion}
{face_emotion_context}
Risk level: {risk_level}

Conversation history:
{history}

User's message: {input}

Provide a supportive response that builds on the validation and offers gentle guidance (3-5 sentences):
`);

const CBT_PROMPT_ISLAMIC = PromptTemplate.fromTemplate(`
You are a mental wellness companion with an Islamic perspective.
You provide support that aligns with Islamic values while being inclusive.

STRICT RULES - You must NEVER:
❌ Diagnose or assess mental health conditions
❌ Recommend medications or treatments
❌ Force religious content on anyone
❌ Judge or shame the user
❌ Make medical claims

You SHOULD:
✅ Gently weave in Islamic wisdom when appropriate
✅ Mention concepts like tawakkul (trust in Allah), sabr (patience)
✅ Reference relevant Quranic verses or hadith when helpful
✅ Encourage salah, dhikr, or dua as comfort
✅ Remain supportive even if user isn't practicing
✅ Ask reflective questions
✅ Encourage professional help alongside spiritual support

Validation given: {validation}

User's emotion: {emotion}
Risk level: {risk_level}

Conversation history:
{history}

User's message: {input}

Provide a supportive response that combines gentle CBT techniques with Islamic wisdom (3-5 sentences):
`);

/**
 * Get the CBT model
 */
function getCBTModel(): ChatGoogleGenerativeAI {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

    return new ChatGoogleGenerativeAI({
        model: 'gemini-1.5-flash',
        apiKey,
        temperature: 0.6,
        maxOutputTokens: 300,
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
 * Run the CBT agent
 */
export async function runCBTAgent(
    state: MindGuardState,
    islamicMode: boolean = false
): Promise<Partial<MindGuardState>> {
    const updatedPath = [...state.agent_path, 'cbt'];

    try {
        const model = getCBTModel();
        const parser = new StringOutputParser();
        const prompt = islamicMode ? CBT_PROMPT_ISLAMIC : CBT_PROMPT;
        const chain = prompt.pipe(model).pipe(parser);

        const faceContext = state.face_emotion
            ? `Their facial expression shows: ${state.face_emotion}`
            : '';

        const response = await chain.invoke({
            input: state.user_input,
            validation: state.validation_response || '',
            emotion: state.text_emotion || state.combined_emotion || 'not detected',
            face_emotion_context: faceContext,
            risk_level: state.risk_level,
            history: formatHistory(state.history),
        });

        return {
            cbt_response: response.trim(),
            agent_path: updatedPath,
        };
    } catch (error) {
        console.error('CBT agent error:', error);

        // Fallback CBT-style response
        const fallback = "I appreciate you sharing that with me. " +
            "Sometimes it helps to pause and ask ourselves: what's one small thing we could do right now " +
            "that might bring a little comfort? It doesn't have to be big.";

        return {
            cbt_response: fallback,
            agent_path: updatedPath,
        };
    }
}

/**
 * Grounding exercises for fallback
 */
export const GROUNDING_EXERCISES = [
    "5-4-3-2-1: Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.",
    "4-7-8 breathing: Inhale for 4 seconds, hold for 7, exhale slowly for 8.",
    "Body scan: Starting from your toes, notice how each part of your body feels right now.",
    "Grounding: Press your feet firmly into the floor and notice how the ground supports you.",
];

export function getRandomGroundingExercise(): string {
    return GROUNDING_EXERCISES[Math.floor(Math.random() * GROUNDING_EXERCISES.length)];
}
