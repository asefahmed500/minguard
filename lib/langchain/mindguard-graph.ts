/**
 * MindGuard LangGraph State Machine - Simplified
 * Orchestrates the therapy workflow with deterministic routing
 * 
 * Flow:
 * Entry → Risk Classifier → Validation Agent → Router
 *                                               ↓
 *                 ┌──────────────────┬──────────┴──────────┐
 *                 ↓                  ↓                     ↓
 *         risk=crisis          risk=high            risk=low/medium
 *                 ↓                  ↓                     ↓
 *          Crisis Agent       Crisis Agent            CBT Agent
 *                 ↓                  ↓                     ↓
 *              FINISH             FINISH                FINISH
 */

import {
    MindGuardState,
    createInitialState,
} from './mindguard-state';
import { classifyRisk } from './chains/risk-classifier.chain';
import { runValidationAgent } from './chains/validation-agent.chain';
import { runCBTAgent } from './chains/cbt-agent.chain';
import { runCrisisAgent, CRISIS_RESOURCES } from './chains/crisis-agent.chain';

/**
 * Run the MindGuard therapy pipeline
 * Simplified implementation without complex LangGraph state typing
 */
export async function runMindGuardPipeline(
    sessionId: string,
    userInput: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
    faceEmotion?: string
): Promise<MindGuardState> {
    // Create initial state
    let state = createInitialState(sessionId, userInput, history, faceEmotion);

    try {
        // Step 1: Risk Classification
        console.log('[MindGuard] Running risk classifier...');
        const riskResult = await classifyRisk(state);
        state = { ...state, ...riskResult };

        // Step 2: Emotional Validation
        console.log('[MindGuard] Running validation agent...');
        const validationResult = await runValidationAgent(state);
        state = { ...state, ...validationResult };

        // Step 3: Route based on risk level
        if (state.risk_level === 'crisis' || state.risk_level === 'high') {
            // Crisis path
            console.log('[MindGuard] Routing to crisis agent...');
            const crisisResult = await runCrisisAgent(state);
            state = { ...state, ...crisisResult };
        } else {
            // CBT path
            console.log('[MindGuard] Routing to CBT agent...');
            const cbtResult = await runCBTAgent(state, false);
            state = { ...state, ...cbtResult };
        }

        // Step 4: Format final response
        state = formatFinalResponse(state);

        console.log('[MindGuard] Pipeline complete. Agent path:', state.agent_path);
        return state;

    } catch (error) {
        console.error('[MindGuard] Pipeline error:', error);

        // Return a safe fallback state
        return {
            ...state,
            response: "I'm here to listen. I'm having a moment of difficulty, but please know that your feelings are valid. " +
                "If you need immediate support, please reach out to the 988 Suicide & Crisis Lifeline.",
            agent_path: [...state.agent_path, 'error_fallback'],
            safety_disclaimer_shown: true,
        };
    }
}

/**
 * Format the final response
 */
function formatFinalResponse(state: MindGuardState): MindGuardState {
    const updatedPath = [...state.agent_path, 'formatter'];

    // Combine validation with the appropriate agent response
    const validationPart = state.validation_response || '';

    let mainResponse = '';

    if (state.risk_level === 'crisis' || state.risk_level === 'high') {
        mainResponse = state.crisis_response || '';
    } else {
        mainResponse = state.cbt_response || '';
    }

    // Build final response
    let finalResponse = '';

    if (validationPart && mainResponse) {
        // Combine validation and main response
        finalResponse = `${validationPart}\n\n${mainResponse}`;
    } else if (mainResponse) {
        finalResponse = mainResponse;
    } else if (validationPart) {
        finalResponse = validationPart;
    } else {
        // Fallback
        finalResponse = "I'm here to listen. Please share what's on your mind.";
    }

    // Add safety disclaimer for sensitive topics
    if ((state.risk_level === 'medium' || state.risk_level === 'high') && !state.safety_disclaimer_shown) {
        finalResponse += '\n\n*I\'m an AI companion, not a substitute for professional mental health care. ' +
            'If you\'re struggling, please consider reaching out to a licensed professional.*';
    }

    return {
        ...state,
        response: finalResponse,
        agent_path: updatedPath,
        safety_disclaimer_shown: true,
    };
}

// Re-export for compatibility
export { createInitialState } from './mindguard-state';
export { CRISIS_RESOURCES } from './chains/crisis-agent.chain';
