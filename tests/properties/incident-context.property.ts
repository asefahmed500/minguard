import * as fc from 'fast-check';
import { getIncidentService } from '@/lib/services/incident.service';
import type { IncidentContext, Priority } from '@/lib/types';

/**
 * **Feature: mindguard-therapy-platform, Property 14: Incidents contain required context**
 * **Validates: Requirements 5.2**
 * 
 * For any incident created by the system, the incident object SHALL contain 
 * conversation history and telemetry data.
 */
describe('Property 14: Incidents contain required context', () => {
  const incidentService = getIncidentService();

  const messageArbitrary = fc.record({
    id: fc.uuid(),
    role: fc.constantFrom('user' as const, 'assistant' as const),
    content: fc.string({ minLength: 1, maxLength: 200 }),
    timestamp: fc.date(),
  });

  const contextArbitrary = fc.record({
    sessionId: fc.uuid(),
    userId: fc.uuid(),
    conversationHistory: fc.array(messageArbitrary, { minLength: 1, maxLength: 10 }),
    triggerReason: fc.string({ minLength: 5, maxLength: 50 }),
    telemetryData: fc.dictionary(fc.string(), fc.anything()),
  });

  it('should create incidents with complete context', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom<Priority>('P1', 'P2', 'P3', 'P4'),
        fc.string({ minLength: 10, maxLength: 100 }),
        contextArbitrary,
        async (priority, title, context) => {
          const incident = await incidentService.createIncident(
            priority,
            title,
            context
          );

          // Property: Incident must contain all required context
          expect(incident.context).toBeDefined();
          expect(incident.context.sessionId).toBe(context.sessionId);
          expect(incident.context.conversationHistory).toBeDefined();
          expect(incident.context.conversationHistory.length).toBe(context.conversationHistory.length);
          expect(incident.context.triggerReason).toBe(context.triggerReason);
          expect(incident.context.telemetryData).toBeDefined();
          
          // Verify conversation history is preserved
          for (let i = 0; i < context.conversationHistory.length; i++) {
            expect(incident.context.conversationHistory[i].id).toBe(context.conversationHistory[i].id);
          }
        }
      ),
      { numRuns: 50 }
    );
  });
});
