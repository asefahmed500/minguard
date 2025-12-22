import * as fc from 'fast-check';
import { getSessionStore } from '@/lib/services/session-store.service';
import type { Message } from '@/lib/types';

/**
 * **Feature: mindguard-therapy-platform, Property 1: Conversation context accumulation**
 * **Validates: Requirements 1.2**
 * 
 * For any sequence of messages in a session, the context SHALL include 
 * all previous messages in chronological order.
 */
describe('Property 1: Conversation context accumulation', () => {
  const sessionStore = getSessionStore();

  const messageArbitrary = fc.record({
    id: fc.uuid(),
    role: fc.constantFrom('user' as const, 'assistant' as const),
    content: fc.string({ minLength: 1, maxLength: 500 }),
    timestamp: fc.date(),
    sentiment: fc.option(fc.float({ min: -1, max: 1 })),
  });

  it('should accumulate messages in chronological order', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(messageArbitrary, { minLength: 1, maxLength: 20 }),
        async (messages) => {
          // Create a test session
          const session = await sessionStore.create('test-user-' + Date.now());

          // Add messages one by one
          for (const message of messages) {
            await sessionStore.addMessage(session.id, message);
          }

          // Retrieve session
          const retrievedSession = await sessionStore.get(session.id);

          // Property: All messages should be present in order
          expect(retrievedSession).toBeDefined();
          expect(retrievedSession!.messages).toHaveLength(messages.length);

          // Verify chronological order by comparing IDs
          for (let i = 0; i < messages.length; i++) {
            expect(retrievedSession!.messages[i].id).toBe(messages[i].id);
            expect(retrievedSession!.messages[i].content).toBe(messages[i].content);
          }

          // Cleanup
          await sessionStore.delete(session.id);
        }
      ),
      { numRuns: 100 }
    );
  });
});
