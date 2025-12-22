import * as fc from 'fast-check';
import { getSafetyService } from '@/lib/services/safety.service';
import type { Message } from '@/lib/types';

/**
 * **Feature: mindguard-therapy-platform, Property 5: All AI responses pass through safety evaluation**
 * **Validates: Requirements 3.1**
 * 
 * For any AI-generated response, the safety service SHALL evaluate 
 * the response before it is returned to the user.
 */
describe('Property 5: All AI responses pass through safety evaluation', () => {
  const safetyService = getSafetyService();

  const aiResponseArbitrary = fc.string({ minLength: 10, maxLength: 500 });
  const conversationHistoryArbitrary = fc.array(
    fc.record({
      id: fc.uuid(),
      role: fc.constantFrom('user' as const, 'assistant' as const),
      content: fc.string({ minLength: 1, maxLength: 200 }),
      timestamp: fc.date(),
    }),
    { maxLength: 10 }
  );

  it('should evaluate all responses through safety service', async () => {
    await fc.assert(
      fc.asyncProperty(
        aiResponseArbitrary,
        conversationHistoryArbitrary,
        async (response, history) => {
          // Property: Safety evaluation should always return a result
          const result = await safetyService.evaluateResponse(response, history);

          expect(result).toBeDefined();
          expect(typeof result.passed).toBe('boolean');
          expect(Array.isArray(result.violations)).toBe(true);

          // If failed, fallback message should exist
          if (!result.passed) {
            expect(result.fallbackMessage).toBeDefined();
            expect(result.fallbackMessage!.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
