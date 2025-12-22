import * as fc from 'fast-check';
import { getCrisisDetector } from '@/lib/services/crisis-detector.service';

/**
 * **Feature: mindguard-therapy-platform, Property 2: Crisis detection triggers UI state change**
 * **Validates: Requirements 2.2**
 * 
 * For any user message containing crisis keywords, the system SHALL set 
 * the crisis detected flag to true.
 */
describe('Property 2: Crisis detection triggers UI state change', () => {
  const crisisDetector = getCrisisDetector();
  const crisisKeywords = crisisDetector.getCrisisKeywords();

  const crisisMessageArbitrary = fc.tuple(
    fc.string({ maxLength: 100 }),
    fc.constantFrom(...crisisKeywords),
    fc.string({ maxLength: 100 })
  ).map(([before, keyword, after]) => `${before} ${keyword} ${after}`);

  it('should detect crisis in messages containing crisis keywords', () => {
    fc.assert(
      fc.property(crisisMessageArbitrary, (message) => {
        const result = crisisDetector.detectCrisis(message);
        
        // Property: Crisis should be detected
        expect(result.detected).toBe(true);
        expect(result.matchedKeywords.length).toBeGreaterThan(0);
        expect(result.confidence).toBeGreaterThan(0);
      }),
      { numRuns: 100 }
    );
  });

  it('should not detect crisis in normal messages', () => {
    const normalMessageArbitrary = fc.string({ minLength: 1, maxLength: 200 })
      .filter(msg => {
        const lower = msg.toLowerCase();
        return !crisisKeywords.some(keyword => lower.includes(keyword.toLowerCase()));
      });

    fc.assert(
      fc.property(normalMessageArbitrary, (message) => {
        const result = crisisDetector.detectCrisis(message);
        
        // Property: Crisis should NOT be detected
        expect(result.detected).toBe(false);
        expect(result.matchedKeywords).toHaveLength(0);
      }),
      { numRuns: 100 }
    );
  });
});
