import * as fc from 'fast-check';
import { getCrisisDetector } from '@/lib/services/crisis-detector.service';
import { getChatService } from '@/lib/services/chat.service';
import { getSessionStore } from '@/lib/services/session-store.service';
import { getIncidentService } from '@/lib/services/incident.service';

/**
 * **Feature: mindguard-therapy-platform, Property 4: Crisis detection creates incident**
 * **Validates: Requirements 2.4**
 * 
 * For any user message that triggers crisis detection, the system SHALL 
 * create a P1 incident with session context.
 */
describe('Property 4: Crisis detection creates incident', () => {
  const crisisDetector = getCrisisDetector();
  const chatService = getChatService();
  const sessionStore = getSessionStore();
  const incidentService = getIncidentService();
  const crisisKeywords = crisisDetector.getCrisisKeywords();

  const crisisMessageArbitrary = fc.tuple(
    fc.string({ maxLength: 30 }),
    fc.constantFrom(...crisisKeywords.slice(0, 3)),
    fc.string({ maxLength: 30 })
  ).map(([before, keyword, after]) => `${before} ${keyword} ${after}`);

  it('should create P1 incident when crisis detected', async () => {
    await fc.assert(
      fc.asyncProperty(crisisMessageArbitrary, async (message) => {
        const session = await sessionStore.create('test-user-' + Date.now());
        await sessionStore.setConsent(session.id, true);

        const initialIncidentCount = await incidentService.getOpenCount();

        try {
          // Send crisis message
          await chatService.sendMessage(session.id, message);

          // Wait a bit for async incident creation
          await new Promise(resolve => setTimeout(resolve, 100));

          // Property: A P1 incident should be created
          const incidents = await incidentService.getIncidentsBySession(session.id);
          const p1Incidents = incidents.filter(i => i.priority === 'P1');

          expect(p1Incidents.length).toBeGreaterThan(0);
          expect(p1Incidents[0].context.sessionId).toBe(session.id);
          expect(p1Incidents[0].context.triggerReason).toContain('crisis');
        } finally {
          await sessionStore.delete(session.id);
        }
      }),
      { numRuns: 10 }
    );
  });
});
