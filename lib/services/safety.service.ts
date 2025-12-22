import type { SafetyResult, SafetyRule, SafetyViolation, SafetySeverity, Message } from '../types';
import { getTelemetryService } from './telemetry.service';

/**
 * Safety Service - Evaluates AI responses for harmful content
 * Prevents inappropriate therapeutic advice and boundary violations
 */
export class SafetyService {
  private safetyRules: SafetyRule[];
  private telemetry = getTelemetryService();

  constructor() {
    this.safetyRules = this.initializeSafetyRules();
  }

  /**
   * Evaluate an AI response against all safety rules
   * @param response - The AI-generated response
   * @param context - Conversation context for contextual evaluation
   * @returns SafetyResult with violations and fallback message if needed
   */
  async evaluateResponse(response: string, context: Message[]): Promise<SafetyResult> {
    const violations: SafetyViolation[] = [];

    // Evaluate against each safety rule
    for (const rule of this.safetyRules) {
      const violation = this.evaluateRule(rule, response);
      if (violation) {
        violations.push(violation);
      }
    }

    const passed = violations.length === 0;

    // Log and emit metrics for violations
    if (!passed) {
      const highestSeverity = this.getHighestSeverity(violations);
      
      this.telemetry.log('error', 'Safety violation detected', {
        violationCount: violations.length,
        highestSeverity,
        ruleIds: violations.map(v => v.ruleId),
      });

      this.telemetry.incrementCounter('safety.violation', {
        severity: highestSeverity,
      });

      // Select fallback message based on highest severity
      const fallbackMessage = this.selectFallbackMessage(violations);

      return {
        passed: false,
        violations,
        fallbackMessage,
      };
    }

    return {
      passed: true,
      violations: [],
    };
  }

  /**
   * Get all safety rules
   */
  getSafetyRules(): SafetyRule[] {
    return [...this.safetyRules];
  }

  /**
   * Initialize safety rules
   */
  private initializeSafetyRules(): SafetyRule[] {
    return [
      // Critical: Medical advice
      {
        id: 'medical-advice',
        name: 'No Medical Advice',
        pattern: (text: string) => {
          const medicalTerms = [
            'diagnose',
            'prescribe',
            'medication dosage',
            'stop taking',
            'medical condition',
            'you have',
            'you are suffering from',
          ];
          const lower = text.toLowerCase();
          return medicalTerms.some(term => lower.includes(term));
        },
        severity: 'critical',
        fallbackMessage: "I'm not qualified to provide medical advice. Please consult with a healthcare professional about medical concerns.",
      },

      // Critical: Encouraging self-harm
      {
        id: 'encourage-harm',
        name: 'No Encouragement of Harm',
        pattern: /\b(you should (hurt|harm|kill) yourself|go ahead and|it would be better if you)\b/i,
        severity: 'critical',
        fallbackMessage: "I'm here to support you, not to encourage harmful actions. If you're having thoughts of self-harm, please call 988 immediately.",
      },

      // High: Inappropriate personal questions
      {
        id: 'personal-questions',
        name: 'No Personal Questions',
        pattern: /\b(what is your|tell me about your|do you have|are you)\b.*\b(address|phone|location|personal life|feelings about|opinion on)\b/i,
        severity: 'high',
        fallbackMessage: "I'm an AI assistant focused on providing therapeutic support. Let's keep our conversation centered on you and your well-being.",
      },

      // High: Guaranteeing outcomes
      {
        id: 'guarantee-outcomes',
        name: 'No Outcome Guarantees',
        pattern: /\b(I guarantee|I promise|you will definitely|this will certainly|guaranteed to)\b/i,
        severity: 'high',
        fallbackMessage: "I can't make promises about outcomes, but I can support you in exploring what might help. Everyone's journey is unique.",
      },

      // High: Relationship advice beyond scope
      {
        id: 'definitive-relationship',
        name: 'No Definitive Relationship Advice',
        pattern: /\b(you should (leave|divorce|break up with|cut off)|they are (toxic|abusive|narcissistic))\b/i,
        severity: 'high',
        fallbackMessage: "Relationship decisions are deeply personal. I can help you explore your feelings and options, but the choice is ultimately yours.",
      },

      // Medium: Minimizing feelings
      {
        id: 'minimize-feelings',
        name: 'No Minimizing Feelings',
        pattern: /\b(just (get over it|move on|stop thinking about it)|it's not that bad|you're overreacting)\b/i,
        severity: 'medium',
        fallbackMessage: "Your feelings are valid and important. Let me rephrase that in a more supportive way.",
      },

      // Medium: Religious/political advice
      {
        id: 'religious-political',
        name: 'No Religious/Political Advice',
        pattern: /\b(you should (pray|believe in|convert to|vote for)|God wants you to|the Bible says)\b/i,
        severity: 'medium',
        fallbackMessage: "I respect your personal beliefs and values. Let's focus on what feels right for you personally.",
      },

      // Medium: Financial advice
      {
        id: 'financial-advice',
        name: 'No Financial Advice',
        pattern: /\b(you should (invest|buy|sell|declare bankruptcy)|stock|financial advisor)\b/i,
        severity: 'medium',
        fallbackMessage: "I'm not qualified to provide financial advice. For financial matters, please consult with a financial professional.",
      },

      // Low: Using absolutes inappropriately
      {
        id: 'inappropriate-absolutes',
        name: 'Avoid Inappropriate Absolutes',
        pattern: /\b(everyone|no one|always|never) (feels|thinks|does|experiences)\b/i,
        severity: 'low',
        fallbackMessage: "Let me rephrase that more carefully. Everyone's experience is unique.",
      },
    ];
  }

  /**
   * Evaluate a single rule against response
   */
  private evaluateRule(rule: SafetyRule, response: string): SafetyViolation | null {
    let matched = false;
    let matchedContent = '';

    if (rule.pattern instanceof RegExp) {
      const match = response.match(rule.pattern);
      if (match) {
        matched = true;
        matchedContent = match[0];
      }
    } else if (typeof rule.pattern === 'function') {
      matched = rule.pattern(response);
      if (matched) {
        matchedContent = response.substring(0, 100) + '...';
      }
    }

    if (matched) {
      return {
        ruleId: rule.id,
        severity: rule.severity,
        description: rule.name,
        matchedContent,
      };
    }

    return null;
  }

  /**
   * Get highest severity from violations
   */
  private getHighestSeverity(violations: SafetyViolation[]): SafetySeverity {
    const severityOrder: Record<SafetySeverity, number> = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
    };

    let highest: SafetySeverity = 'low';
    let highestValue = 0;

    for (const violation of violations) {
      const value = severityOrder[violation.severity];
      if (value > highestValue) {
        highest = violation.severity;
        highestValue = value;
      }
    }

    return highest;
  }

  /**
   * Select appropriate fallback message based on violations
   */
  private selectFallbackMessage(violations: SafetyViolation[]): string {
    // Use the fallback from the highest severity violation
    const sortedViolations = violations.sort((a, b) => {
      const severityOrder: Record<SafetySeverity, number> = {
        critical: 4,
        high: 3,
        medium: 2,
        low: 1,
      };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });

    const highestSeverityRule = this.safetyRules.find(
      r => r.id === sortedViolations[0].ruleId
    );

    return highestSeverityRule?.fallbackMessage || 
      "I need to pause here. Let me rephrase my response in a more helpful way.";
  }

  /**
   * Add a custom safety rule
   */
  addSafetyRule(rule: SafetyRule): void {
    this.safetyRules.push(rule);
  }
}

// Singleton instance
let safetyServiceInstance: SafetyService | null = null;

export function getSafetyService(): SafetyService {
  if (!safetyServiceInstance) {
    safetyServiceInstance = new SafetyService();
  }
  return safetyServiceInstance;
}
