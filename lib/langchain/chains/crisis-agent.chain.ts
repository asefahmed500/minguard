/**
 * Crisis Escalation Agent Chain
 * Handles critical situations with appropriate safety responses
 * ALWAYS prioritizes user safety and connects to real resources
 */

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { MindGuardState } from '../mindguard-state';

const CRISIS_PROMPT = PromptTemplate.fromTemplate(`
You are responding to someone who may be in crisis.

CRITICAL SAFETY RULES - You MUST:
✅ Acknowledge their feelings with deep compassion
✅ Express genuine concern for their wellbeing
✅ Encourage reaching out to trusted people
✅ Provide concrete crisis resources
✅ Emphasize they are not alone
✅ Suggest professional help warmly

You must NEVER:
❌ Say you are their only support
❌ Minimize or dismiss their pain
❌ Offer solutions or "fixes"
❌ Sound robotic or scripted
❌ Make promises you cannot keep
❌ Try to "talk them out of it"

Crisis resources to include:
- National Suicide Prevention Lifeline: 988 (call or text)
- Crisis Text Line: Text HOME to 741741
- International helplines available at: iasp.info/resources/Crisis_Centres/

Validation given: {validation}

User's message: {input}

Detected keywords of concern: {keywords}

Write a caring, human response that acknowledges their pain and encourages connection with support (4-6 sentences). End with crisis resources:
`);

/**
 * Get the crisis model
 */
function getCrisisModel(): ChatGoogleGenerativeAI {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

    return new ChatGoogleGenerativeAI({
        model: 'gemini-1.5-pro',
        apiKey,
        temperature: 0.5,
        maxOutputTokens: 400,
    });
}

/**
 * Crisis resources message
 */
export const CRISIS_RESOURCES = `
🆘 **You Are Not Alone - Help is Available 24/7:**

• **National Suicide Prevention Lifeline: 988** (call or text)
• **Crisis Text Line: Text HOME to 741741**
• **International Association for Suicide Prevention:** [iasp.info/resources/Crisis_Centres](https://www.iasp.info/resources/Crisis_Centres/)

Please reach out. You matter, and there are people who want to help. 💙
`.trim();

/**
 * Run the crisis agent
 */
export async function runCrisisAgent(state: MindGuardState): Promise<Partial<MindGuardState>> {
    const updatedPath = [...state.agent_path, 'crisis'];

    try {
        const model = getCrisisModel();
        const parser = new StringOutputParser();
        const chain = CRISIS_PROMPT.pipe(model).pipe(parser);

        const response = await chain.invoke({
            input: state.user_input,
            validation: state.validation_response || '',
            keywords: state.risk_keywords.join(', ') || 'none detected',
        });

        // Always append crisis resources
        const fullResponse = response.trim() + '\n\n' + CRISIS_RESOURCES;

        return {
            crisis_response: fullResponse,
            agent_path: updatedPath,
            requires_human_intervention: true,
            safety_disclaimer_shown: true,
        };
    } catch (error) {
        console.error('Crisis agent error:', error);

        // Fallback crisis response - MUST be helpful even if AI fails
        const fallback = `I hear you, and I'm genuinely concerned about what you're going through. ` +
            `What you're feeling is real and valid, and you don't have to face this alone. ` +
            `Please reach out to someone you trust, or contact a crisis helpline - ` +
            `there are people who care and want to support you through this.` +
            `\n\n${CRISIS_RESOURCES}`;

        return {
            crisis_response: fallback,
            agent_path: updatedPath,
            requires_human_intervention: true,
            safety_disclaimer_shown: true,
        };
    }
}

/**
 * Check if response needs crisis escalation
 */
export function needsCrisisEscalation(riskLevel: string): boolean {
    return riskLevel === 'crisis' || riskLevel === 'high';
}

/**
 * Get immediate crisis message for severe cases
 */
export function getImmediateCrisisMessage(): string {
    return `I'm really concerned about you right now. Your safety is the priority. ` +
        `Please call 988 (Suicide & Crisis Lifeline) immediately, or text HOME to 741741. ` +
        `If you're in immediate danger, please call 911 or go to your nearest emergency room. ` +
        `You are not alone in this.`;
}
