import type { 
  SentimentResult, 
  SentimentTrend, 
  DegradationResult, 
  SentimentLabel,
  SentimentTrendType 
} from '../types';
import { getTelemetryService } from './telemetry.service';

/**
 * Sentiment Service - Analyzes emotional tone and tracks trends
 * Uses simple keyword-based sentiment analysis
 */
export class SentimentService {
  private telemetry = getTelemetryService();
  private sessionSentiments: Map<string, number[]> = new Map();

  // Positive sentiment keywords
  private positiveKeywords = [
    'happy', 'joy', 'excited', 'grateful', 'thankful', 'blessed', 'wonderful',
    'amazing', 'great', 'good', 'better', 'best', 'love', 'hopeful', 'optimistic',
    'peaceful', 'calm', 'relaxed', 'content', 'satisfied', 'accomplished',
    'proud', 'confident', 'motivated', 'energized', 'inspired',
  ];

  // Negative sentiment keywords
  private negativeKeywords = [
    'sad', 'depressed', 'anxious', 'worried', 'scared', 'afraid', 'terrible',
    'awful', 'horrible', 'bad', 'worse', 'worst', 'hate', 'angry', 'frustrated',
    'hopeless', 'helpless', 'worthless', 'lonely', 'isolated', 'overwhelmed',
    'stressed', 'tired', 'exhausted', 'pain', 'hurt', 'miserable',
  ];

  // Intensifiers
  private intensifiers = [
    'very', 'extremely', 'incredibly', 'really', 'so', 'absolutely',
    'totally', 'completely', 'utterly',
  ];

  /**
   * Analyze sentiment of a message
   * @param message - Text to analyze
   * @returns SentimentResult with score, label, and confidence
   */
  async analyzeSentiment(message: string): Promise<SentimentResult> {
    const normalizedMessage = message.toLowerCase();
    const words = normalizedMessage.split(/\s+/);

    let score = 0;
    let positiveCount = 0;
    let negativeCount = 0;

    // Check for positive keywords
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      let multiplier = 1.0;

      // Check for intensifier before this word
      if (i > 0 && this.intensifiers.includes(words[i - 1])) {
        multiplier = 1.5;
      }

      if (this.positiveKeywords.includes(word)) {
        positiveCount++;
        score += 0.1 * multiplier;
      } else if (this.negativeKeywords.includes(word)) {
        negativeCount++;
        score -= 0.1 * multiplier;
      }
    }

    // Normalize score to [-1, 1] range
    const totalMatches = positiveCount + negativeCount;
    if (totalMatches > 0) {
      // Cap at -1 and 1
      score = Math.max(-1, Math.min(1, score));
    } else {
      // Neutral if no sentiment keywords found
      score = 0;
    }

    // Determine label
    let label: SentimentLabel;
    if (score > 0.2) {
      label = 'positive';
    } else if (score < -0.2) {
      label = 'negative';
    } else {
      label = 'neutral';
    }

    // Calculate confidence based on number of matches
    const confidence = Math.min(totalMatches * 0.1 + 0.3, 1.0);

    const result: SentimentResult = {
      score,
      label,
      confidence,
    };

    return result;
  }

  /**
   * Track sentiment for a session
   * @param sessionId - Session identifier
   * @param score - Sentiment score to add
   */
  trackSentiment(sessionId: string, score: number): void {
    if (!this.sessionSentiments.has(sessionId)) {
      this.sessionSentiments.set(sessionId, []);
    }

    const scores = this.sessionSentiments.get(sessionId)!;
    scores.push(score);

    // Emit metric
    this.telemetry.emitMetric('sentiment.score', score, {
      sessionId,
    });
  }

  /**
   * Get sentiment trend for a session
   * @param sessionId - Session identifier
   * @returns SentimentTrend with scores and trend direction
   */
  getSessionSentimentTrend(sessionId: string): SentimentTrend {
    const scores = this.sessionSentiments.get(sessionId) || [];
    
    if (scores.length === 0) {
      return {
        scores: [],
        average: 0,
        trend: 'stable',
      };
    }

    // Calculate average
    const sum = scores.reduce((acc, score) => acc + score, 0);
    const average = sum / scores.length;

    // Determine trend by comparing recent scores to earlier scores
    let trend: SentimentTrendType = 'stable';
    
    if (scores.length >= 4) {
      const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
      const secondHalf = scores.slice(Math.floor(scores.length / 2));

      const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

      const difference = secondAvg - firstAvg;

      if (difference > 0.2) {
        trend = 'improving';
      } else if (difference < -0.2) {
        trend = 'degrading';
      }
    }

    return {
      scores: [...scores],
      average,
      trend,
    };
  }

  /**
   * Check for sentiment degradation
   * @param sessionId - Session identifier
   * @returns DegradationResult indicating if intervention is needed
   */
  checkDegradation(sessionId: string): DegradationResult {
    const scores = this.sessionSentiments.get(sessionId) || [];
    const threshold = -0.7;
    const requiredConsecutive = 3;

    // Check last N messages for consecutive negative scores
    let consecutiveNegative = 0;
    
    for (let i = scores.length - 1; i >= 0 && i >= scores.length - requiredConsecutive; i--) {
      if (scores[i] < threshold) {
        consecutiveNegative++;
      } else {
        break;
      }
    }

    const degraded = consecutiveNegative >= requiredConsecutive;

    if (degraded) {
      this.telemetry.log('warn', 'Sentiment degradation detected', {
        sessionId,
        consecutiveNegative,
        recentScores: scores.slice(-requiredConsecutive),
      });

      this.telemetry.incrementCounter('sentiment.degradation', {
        sessionId,
      });
    }

    return {
      degraded,
      consecutiveNegative,
      threshold,
    };
  }

  /**
   * Clear session sentiment history
   * @param sessionId - Session identifier
   */
  clearSession(sessionId: string): void {
    this.sessionSentiments.delete(sessionId);
  }

  /**
   * Get handoff suggestion message
   */
  getHandoffSuggestion(): string {
    return `
I notice that you might benefit from speaking with a human therapist who can provide more personalized support. Would you like me to help you find resources to connect with a licensed professional? They can offer deeper guidance tailored to your specific situation.
    `.trim();
  }
}

// Singleton instance
let sentimentServiceInstance: SentimentService | null = null;

export function getSentimentService(): SentimentService {
  if (!sentimentServiceInstance) {
    sentimentServiceInstance = new SentimentService();
  }
  return sentimentServiceInstance;
}
