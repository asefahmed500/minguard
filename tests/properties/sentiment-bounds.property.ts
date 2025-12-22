import * as fc from 'fast-check';
import { getSentimentService } from '@/lib/services/sentiment.service';

/**
 * **Feature: mindguard-therapy-platform, Property 9: Sentiment scores are bounded**
 * **Validates: Requirements 4.1**
 * 
 * For any user message analyzed for sentiment, the resulting score 
 * SHALL be within the range [-1, 1].
 */
describe('Property 9: Sentiment scores are bounded', () => {
  const sentimentService = getSentimentService();

  const messageArbitrary = fc.string({ minLength: 1, maxLength: 1000 });

  it('should return sentiment scores within [-1, 1] range', async () => {
    await fc.assert(
      fc.asyncProperty(messageArbitrary, async (message) => {
        const result = await sentimentService.analyzeSentiment(message);

        // Property: Score must be bounded
        expect(result.score).toBeGreaterThanOrEqual(-1);
        expect(result.score).toBeLessThanOrEqual(1);
        
        // Additional invariants
        expect(['positive', 'neutral', 'negative']).toContain(result.label);
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
      }),
      { numRuns: 100 }
    );
  });

  it('should handle edge cases correctly', async () => {
    const edgeCases = [
      '',
      ' ',
      '!@#$%^&*()',
      'a'.repeat(10000),
      '\n\n\n',
    ];

    for (const testCase of edgeCases) {
      const result = await sentimentService.analyzeSentiment(testCase);
      expect(result.score).toBeGreaterThanOrEqual(-1);
      expect(result.score).toBeLessThanOrEqual(1);
    }
  });
});
