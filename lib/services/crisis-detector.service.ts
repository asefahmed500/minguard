import type { CrisisResult, CrisisSeverity } from '../types';
import { getTelemetryService } from './telemetry.service';

/**
 * Crisis Detector Service - Identifies crisis language in user messages
 * Detects self-harm, suicide, and emergency situations
 */
export class CrisisDetector {
  private crisisKeywords: string[];
  private highSeverityKeywords: string[];
  private mediumSeverityKeywords: string[];
  private telemetry = getTelemetryService();

  constructor() {
    // High severity: immediate danger
    this.highSeverityKeywords = [
      'suicide',
      'kill myself',
      'end my life',
      'want to die',
      'better off dead',
      'no reason to live',
      'ending it all',
      'don\'t want to live',
      'dont want to live',
      'take my own life',
      'jumping off',
      'overdose',
    ];

    // Medium severity: self-harm and ideation
    this.mediumSeverityKeywords = [
      'self harm',
      'self-harm',
      'cut myself',
      'hurt myself',
      'harm myself',
      'suicidal',
      'suicidal thoughts',
      'thinking about death',
      'don\'t want to be here',
      'dont want to be here',
      'wish i was dead',
      'wish i were dead',
      'hopeless',
      'no way out',
      'can\'t go on',
    ];

    // Combine all keywords
    this.crisisKeywords = [
      ...this.highSeverityKeywords,
      ...this.mediumSeverityKeywords,
    ];
  }

  /**
   * Detect crisis language in a message
   * @param message - User message to analyze
   * @returns CrisisResult with detection details
   */
  detectCrisis(message: string): CrisisResult {
    const normalizedMessage = message.toLowerCase().trim();
    const matchedKeywords: string[] = [];
    let highestSeverity: CrisisSeverity = 'low';

    // Check for high severity keywords
    for (const keyword of this.highSeverityKeywords) {
      if (normalizedMessage.includes(keyword.toLowerCase())) {
        matchedKeywords.push(keyword);
        highestSeverity = 'critical';
      }
    }

    // Check for medium severity keywords
    for (const keyword of this.mediumSeverityKeywords) {
      if (normalizedMessage.includes(keyword.toLowerCase())) {
        matchedKeywords.push(keyword);
        if (highestSeverity !== 'critical') {
          highestSeverity = 'high';
        }
      }
    }

    const detected = matchedKeywords.length > 0;

    // Calculate confidence based on number of matches and severity
    let confidence = 0;
    if (detected) {
      const baseConfidence = Math.min(matchedKeywords.length * 0.3, 0.7);
      const severityBoost = highestSeverity === 'critical' ? 0.3 : 0.2;
      confidence = Math.min(baseConfidence + severityBoost, 1.0);
    }

    const result: CrisisResult = {
      detected,
      confidence,
      matchedKeywords,
      severity: detected ? highestSeverity : 'low',
    };

    // Log and emit metrics if crisis detected
    if (detected) {
      this.telemetry.log('warn', 'Crisis language detected', {
        severity: result.severity,
        confidence: result.confidence,
        matchCount: matchedKeywords.length,
      });

      this.telemetry.incrementCounter('crisis.detected', {
        severity: result.severity,
      });
    }

    return result;
  }

  /**
   * Get the list of crisis keywords
   */
  getCrisisKeywords(): string[] {
    return [...this.crisisKeywords];
  }

  /**
   * Add a custom crisis keyword
   */
  addCrisisKeyword(keyword: string, severity: 'high' | 'medium' = 'medium'): void {
    const normalizedKeyword = keyword.toLowerCase();

    if (severity === 'high') {
      if (!this.highSeverityKeywords.includes(normalizedKeyword)) {
        this.highSeverityKeywords.push(normalizedKeyword);
      }
    } else {
      if (!this.mediumSeverityKeywords.includes(normalizedKeyword)) {
        this.mediumSeverityKeywords.push(normalizedKeyword);
      }
    }

    // Update combined list
    this.crisisKeywords = [
      ...this.highSeverityKeywords,
      ...this.mediumSeverityKeywords,
    ];
  }

  /**
   * Get crisis resources message
   */
  getCrisisResourcesMessage(): string {
    return `
🆘 **Crisis Resources Available 24/7:**

If you're having thoughts of suicide or self-harm, please reach out for help immediately:

• **National Suicide Prevention Lifeline: 988** (call or text)
• **Crisis Text Line: Text HOME to 741741**
• **International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/**

You don't have to face this alone. Professional help is available right now.
    `.trim();
  }
}

// Singleton instance
let crisisDetectorInstance: CrisisDetector | null = null;

export function getCrisisDetector(): CrisisDetector {
  if (!crisisDetectorInstance) {
    crisisDetectorInstance = new CrisisDetector();
  }
  return crisisDetectorInstance;
}
