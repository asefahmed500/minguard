import * as fc from 'fast-check';
import { anonymizeUserId } from '@/lib/utils/helpers';
import { getTelemetryService } from '@/lib/services/telemetry.service';

/**
 * **Feature: mindguard-therapy-platform, Property 18: Logs contain anonymized user IDs**
 * **Validates: Requirements 6.5**
 * 
 * For any log entry emitted by the system, user identifiers SHALL be 
 * anonymized (hashed or masked) and never contain raw user IDs.
 */
describe('Property 18: Logs contain anonymized user IDs', () => {
  const telemetry = getTelemetryService();

  const userIdArbitrary = fc.string({ minLength: 5, maxLength: 50 });

  it('should anonymize user IDs consistently', () => {
    fc.assert(
      fc.property(userIdArbitrary, (userId) => {
        const anonymized1 = anonymizeUserId(userId);
        const anonymized2 = anonymizeUserId(userId);

        // Property: Same input should produce same anonymized output
        expect(anonymized1).toBe(anonymized2);
        
        // Property: Anonymized ID should not contain original
        expect(anonymized1).not.toContain(userId);
        
        // Property: Anonymized ID should be fixed length hash
        expect(anonymized1).toHaveLength(16);
        expect(anonymized1).toMatch(/^[a-f0-9]+$/);
      }),
      { numRuns: 100 }
    );
  });

  it('should produce different hashes for different user IDs', () => {
    fc.assert(
      fc.property(
        userIdArbitrary,
        userIdArbitrary,
        (userId1, userId2) => {
          fc.pre(userId1 !== userId2); // Only test different IDs

          const anonymized1 = anonymizeUserId(userId1);
          const anonymized2 = anonymizeUserId(userId2);

          // Property: Different inputs should produce different outputs
          expect(anonymized1).not.toBe(anonymized2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should anonymize context in log entries', () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

    fc.assert(
      fc.property(userIdArbitrary, (userId) => {
        telemetry.log('info', 'Test log', { userId });

        // Get the logged output
        const logCalls = consoleSpy.mock.calls;
        const lastLog = logCalls[logCalls.length - 1][0];
        const logData = JSON.parse(lastLog);

        // Property: userId in log should be anonymized
        expect(logData.userId).toBeDefined();
        expect(logData.userId).not.toBe(userId);
        expect(logData.userId).toHaveLength(16);
      }),
      { numRuns: 50 }
    );

    consoleSpy.mockRestore();
  });
});
