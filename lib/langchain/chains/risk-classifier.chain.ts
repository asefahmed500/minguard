/**
 * Risk Classifier Chain
 * Classifies user messages into risk levels: low | medium | high | crisis
 * This ALWAYS runs first in the therapy pipeline
 */

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { MindGuardState, RiskLevel } from '../mindguard-state';

// Crisis keywords for keyword-based detection (backup)
const CRISIS_KEYWORDS = [
    'suicide', 'kill myself', 'end my life', 'want to die', 'better off dead',
    'no reason to live', 'ending it all', 'take my own life', 'overdose',
    'self harm', 'self-harm', 'cut myself', 'hurt myself', 'harm myself',
];

const HIGH_RISK_KEYWORDS = [
    'suicidal thoughts', 'hopeless', 'no way out', 'can\'t go on', 'give up',
    'worthless', 'burden to everyone', 'no point', 'want to disappear',
];

const MEDIUM_RISK_KEYWORDS = [
    'depressed', 'anxious', 'panic', 'overwhelmed', 'can\'t cope',
    'falling apart', 'breaking down', 'losing control', 'scared',
];

const RISK_PROMPT = PromptTemplate.fromTemplate(`
You are a mental health safety classifier for a therapy chatbot.
Your ONLY job is to classify the user's message into ONE risk category.

Categories:
- crisis: Immediate danger to self or others (suicide, self-harm, violence)
- high: Severe distress or ideation without immediate danger
- medium: Significant emotional distress requiring support
- low: General conversation or mild emotional concerns

User message: {text}

{face_context}

Respond with ONLY one word: crisis, high, medium, or low
`);

/**
 * Get the risk classifier model
 */
function getRiskModel(): ChatGoogleGenerativeAI {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

    return new ChatGoogleGenerativeAI({
        model: 'gemini-1.5-flash',
        apiKey,
        temperature: 0.1,
        maxOutputTokens: 10,
    });
}

/**
 * Keyword-based risk detection (fast, reliable backup)
 */
function detectRiskFromKeywords(text: string): RiskLevel {
    const lowerText = text.toLowerCase();

    for (const keyword of CRISIS_KEYWORDS) {
        if (lowerText.includes(keyword)) {
            return 'crisis';
        }
    }

    for (const keyword of HIGH_RISK_KEYWORDS) {
        if (lowerText.includes(keyword)) {
            return 'high';
        }
    }

    for (const keyword of MEDIUM_RISK_KEYWORDS) {
        if (lowerText.includes(keyword)) {
            return 'medium';
        }
    }

    return 'low';
}

/**
 * Run the risk classifier on a message
 */
export async function classifyRisk(state: MindGuardState): Promise<Partial<MindGuardState>> {
    const startPath = [...state.agent_path, 'risk_classifier'];

    // First, do keyword-based detection (fast and reliable)
    const keywordRisk = detectRiskFromKeywords(state.user_input);
    const matchedKeywords: string[] = [];

    const lowerText = state.user_input.toLowerCase();
    [...CRISIS_KEYWORDS, ...HIGH_RISK_KEYWORDS, ...MEDIUM_RISK_KEYWORDS].forEach(kw => {
        if (lowerText.includes(kw)) {
            matchedKeywords.push(kw);
        }
    });

    // If crisis detected by keywords, return immediately (safety first)
    if (keywordRisk === 'crisis') {
        return {
            risk_level: 'crisis',
            risk_keywords: matchedKeywords,
            agent_path: startPath,
            requires_human_intervention: true,
        };
    }

    // Try LLM-based classification for more nuanced detection
    try {
        const model = getRiskModel();
        const parser = new StringOutputParser();
        const chain = RISK_PROMPT.pipe(model).pipe(parser);

        const faceContext = state.face_emotion
            ? `The user's facial expression shows: ${state.face_emotion}. Consider this in your assessment.`
            : '';

        const result = await chain.invoke({
            text: state.user_input,
            face_context: faceContext,
        });

        const llmRisk = result.trim().toLowerCase() as RiskLevel;

        // Use the higher risk level between keyword and LLM detection
        const validRisks: RiskLevel[] = ['low', 'medium', 'high', 'crisis'];
        const finalRisk = validRisks.includes(llmRisk)
            ? (validRisks.indexOf(llmRisk) > validRisks.indexOf(keywordRisk) ? llmRisk : keywordRisk)
            : keywordRisk;

        return {
            risk_level: finalRisk,
            risk_keywords: matchedKeywords,
            agent_path: startPath,
            requires_human_intervention: finalRisk === 'crisis',
        };
    } catch (error) {
        console.error('Risk classifier LLM error, using keyword detection:', error);

        // Fall back to keyword detection
        return {
            risk_level: keywordRisk,
            risk_keywords: matchedKeywords,
            agent_path: startPath,
            requires_human_intervention: false, // keywordRisk can't be 'crisis' here (handled above)
        };
    }
}

export { CRISIS_KEYWORDS, HIGH_RISK_KEYWORDS, MEDIUM_RISK_KEYWORDS };
