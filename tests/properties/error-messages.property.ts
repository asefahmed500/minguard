import * as fc from 'fast-check';
import { getUserFriendlyMessage } from '@/lib/utils/helpers';

/**
 * **Feature: mindguard-therapy-platform, Property 19: Error states produce user-friendly messages**
 * **Validates: Requirements 7.2**
 * 
 * For any system error encountered during chat, the response SHALL contain 
 * a user-friendly error message rather than technical details.
 */
describe('Property 19: Error states produce user-friendly messages', () => {
  const errorCodeArbitrary = fc.constantFrom(
    'VERTEX_AI_UNAVAILABLE',
    'SAFETY_VIOLATION',
    'SESSION_NOT_FOUND',
    'RATE_LIMITED',
    'INTERNAL_ERROR',
    'MONGODB_UNAVAILABLE'
  );

  it('should return user-friendly messages for all error codes', () => {
    fc.assert(
      fc.property(errorCodeArbitrary, (errorCode) => {
        const message = getUserFriendlyMessage(errorCode);

        // Property: Message should be user-friendly
        expect(message).toBeDefined();
        expect(message.length).toBeGreaterThan(10);
        
        // Should not contain technical jargon
        expect(message.toLowerCase()).not.toContain('error code');
        expect(message.toLowerCase()).not.toContain('exception');
        expect(message.toLowerCase()).not.toContain('stack trace');
        expect(message.toLowerCase()).not.toContain('null pointer');
        
        // Should be polite and helpful
        expect(message).toMatch(/please|sorry|try again|moment/i);
      }),
      { numRuns: 100 }
    );
  });

  it('should provide default message for unknown error codes', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 5, maxLength: 30 }),
        (unknownCode) => {
          fc.pre(!unknownCode.includes('VERTEX_AI'));
          fc.pre(!unknownCode.includes('SAFETY'));
          fc.pre(!unknownCode.includes('SESSION'));

          const message = getUserFriendlyMessage(unknownCode);
          
          expect(message).toBeDefined();
          expect(message.length).toBeGreaterThan(10);
        }
      ),
      { numRuns: 50 }
    );
  });
});
