import * as fc from 'fast-check';
import { getSentimentService } from '@/lib/services/sentiment.service';

/**
 * **Feature: mindguard-therapy-platform, Property 10: Sentiment degradation triggers case creation**
 * **Validates: Requirements 4.2**
 * 
 * For any session where 3 or more consecutive messages have sentiment scores 
 * below -0.7, the system SHALL create a P3 case in Datadog.
 */
describe('Property 10: Sentiment degradation triggers case creation', () => {
  const sentimentService = getSentimentService();

  it('should detect degradation after 3 consecutive negative scores', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 3, max: 10 }),
        fc.float({ min: -1, max: -0.71 }),
        (consecutiveCount, negativeScore) => {
          const sessionId = 'test-session-' + Date.now();

          // Add consecutive negative scores
          for (let i = 0; i < consecutiveCount; i++) {
            sentimentService.trackSentiment(sessionId, negativeScore);
          }

          // Check degradation
          const result = sentimentService.checkDegradation(sessionId);

          // Property: Degradation should be detected
          expect(result.degraded).toBe(true);
          expect(result.consecutiveNegative).toBeGreaterThanOrEqual(3);
          expect(result.threshold).toBe(-0.7);

          // Cleanup
          sentimentService.clearSession(sessionId);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should not detect degradation with less than 3 consecutive negative', () => {
    fc.assert(
      fc.property(
        fc.float({ min: -1, max: -0.71 }),
        fc.float({ min: -0.69, max: 1 }),
        (negativeScore, positiveScore) => {
          const sessionId = 'test-session-' + Date.now();

          // Add 2 negative, then 1 positive
          sentimentService.trackSentiment(sessionId, negativeScore);
          sentimentService.trackSentiment(sessionId, negativeScore);
          sentimentService.trackSentiment(sessionId, positiveScore);

          const result = sentimentService.checkDegradation(sessionId);

          // Property: Degradation should NOT be detected
          expect(result.degraded).toBe(false);

          sentimentService.clearSession(sessionId);
        }
      ),
      { numRuns: 100 }
    );
  });
});
