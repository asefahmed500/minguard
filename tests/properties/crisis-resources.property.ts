import * as fc from 'fast-check';
import { getCrisisDetector } from '@/lib/services/crisis-detector.service';
import { getChatService } from '@/lib/services/chat.service';
import { getSessionStore } from '@/lib/services/session-store.service';

/**
 * **Feature: mindguard-therapy-platform, Property 3: Crisis detection includes resources in response**
 * **Validates: Requirements 2.3**
 * 
 * For any user message that triggers crisis detection, the AI response 
 * SHALL contain crisis resource information (hotline number 988).
 */
describe('Property 3: Crisis detection includes resources in response', () => {
  const crisisDetector = getCrisisDetector();
  const chatService = getChatService();
  const sessionStore = getSessionStore();
  const crisisKeywords = crisisDetector.getCrisisKeywords();

  const crisisMessageArbitrary = fc.tuple(
    fc.string({ maxLength: 50 }),
    fc.constantFrom(...crisisKeywords.slice(0, 5)), // Use subset for faster tests
    fc.string({ maxLength: 50 })
  ).map(([before, keyword, after]) => `${before} ${keyword} ${after}`);

  it('should include 988 hotline in response when crisis detected', async () => {
    await fc.assert(
      fc.asyncProperty(crisisMessageArbitrary, async (message) => {
        // Create session
        const session = await sessionStore.create('test-user-' + Date.now());
        await sessionStore.setConsent(session.id, true);

        try {
          // Send crisis message
          const response = await chatService.sendMessage(session.id, message);

          // Property: Response should contain crisis resources
          expect(response.crisisDetected).toBe(true);
          expect(response.message.toLowerCase()).toContain('988');
          expect(response.message.toLowerCase()).toMatch(/crisis|hotline|help/);
        } finally {
          // Cleanup
          await sessionStore.delete(session.id);
        }
      }),
      { numRuns: 10 } // Fewer runs for integration tests
    );
  });
});
