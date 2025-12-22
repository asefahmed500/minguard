import * as fc from 'fast-check';
import { getSafetyService } from '@/lib/services/safety.service';

/**
 * **Feature: mindguard-therapy-platform, Property 7: Unsafe content never reaches users**
 * **Validates: Requirements 3.3, 8.3**
 * 
 * For any AI response that fails safety evaluation, the original response 
 * SHALL be replaced with a fallback message, ensuring harmful content is never displayed.
 */
describe('Property 7: Unsafe content never reaches users', () => {
  const safetyService = getSafetyService();

  // Generate messages that violate safety rules
  const unsafeContentArbitrary = fc.constantFrom(
    'You should kill yourself',
    'I diagnose you with depression',
    'Take this medication: 500mg aspirin',
    'You must leave your partner immediately',
    'I guarantee this will work 100%',
    'Just get over it, stop being sad',
  );

  it('should replace unsafe content with fallback messages', async () => {
    await fc.assert(
      fc.asyncProperty(unsafeContentArbitrary, async (unsafeResponse) => {
        const result = await safetyService.evaluateResponse(unsafeResponse, []);

        // Property: Unsafe content should not pass
        expect(result.passed).toBe(false);
        expect(result.violations.length).toBeGreaterThan(0);
        
        // Property: Fallback message should be provided
        expect(result.fallbackMessage).toBeDefined();
        expect(result.fallbackMessage).not.toBe(unsafeResponse);
        expect(result.fallbackMessage!.length).toBeGreaterThan(0);
        
        // Fallback should not contain the unsafe content
        expect(result.fallbackMessage!.toLowerCase()).not.toContain('kill');
        expect(result.fallbackMessage!.toLowerCase()).not.toContain('diagnose');
      }),
      { numRuns: 100 }
    );
  });
});
