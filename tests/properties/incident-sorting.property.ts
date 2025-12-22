import * as fc from 'fast-check';
import { getIncidentService } from '@/lib/services/incident.service';
import type { Priority, IncidentContext } from '@/lib/types';

/**
 * **Feature: mindguard-therapy-platform, Property 13: Incidents are sorted by priority**
 * **Validates: Requirements 5.1**
 * 
 * For any set of incidents returned by the dashboard API, the incidents 
 * SHALL be sorted by priority (P1 first, then P2, P3, P4).
 */
describe('Property 13: Incidents are sorted by priority', () => {
  const incidentService = getIncidentService();

  const priorityArbitrary = fc.constantFrom<Priority>('P1', 'P2', 'P3', 'P4');
  
  const incidentDataArbitrary = fc.record({
    priority: priorityArbitrary,
    title: fc.string({ minLength: 10, maxLength: 100 }),
  });

  it('should return incidents sorted by priority', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(incidentDataArbitrary, { minLength: 5, maxLength: 15 }),
        async (incidentDataList) => {
          const createdIds: string[] = [];

          try {
            // Create incidents
            for (const data of incidentDataList) {
              const context: IncidentContext = {
                sessionId: 'test-session',
                userId: 'test-user',
                conversationHistory: [],
                triggerReason: 'test',
                telemetryData: {},
              };

              const incident = await incidentService.createIncident(
                data.priority,
                data.title,
                context
              );
              createdIds.push(incident.id);
            }

            // Retrieve incidents
            const incidents = await incidentService.getIncidents(undefined, 50);

            // Filter to only our test incidents
            const testIncidents = incidents.filter(i => createdIds.includes(i.id));

            // Property: Incidents should be sorted by priority
            for (let i = 1; i < testIncidents.length; i++) {
              const prevPriority = parseInt(testIncidents[i - 1].priority.substring(1));
              const currPriority = parseInt(testIncidents[i].priority.substring(1));
              
              expect(prevPriority).toBeLessThanOrEqual(currPriority);
            }
          } finally {
            // Cleanup - in production would delete test incidents
          }
        }
      ),
      { numRuns: 20 }
    );
  });
});
