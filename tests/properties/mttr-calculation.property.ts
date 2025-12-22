import * as fc from 'fast-check';
import { calculateMTTR } from '@/lib/utils/helpers';

/**
 * **Feature: mindguard-therapy-platform, Property 16: MTTR is correctly calculated**
 * **Validates: Requirements 5.4**
 * 
 * For any set of resolved incidents, the mean time to resolution SHALL equal 
 * the average of (resolvedAt - createdAt) for all resolved incidents.
 */
describe('Property 16: MTTR is correctly calculated', () => {
  const incidentArbitrary = fc.record({
    createdAt: fc.date({ min: new Date('2024-01-01'), max: new Date('2024-12-01') }),
    resolvedAt: fc.date({ min: new Date('2024-01-01'), max: new Date('2024-12-31') }),
  }).filter(incident => incident.resolvedAt >= incident.createdAt);

  it('should calculate MTTR as average resolution time', () => {
    fc.assert(
      fc.property(
        fc.array(incidentArbitrary, { minLength: 1, maxLength: 20 }),
        (incidents) => {
          const mttr = calculateMTTR(incidents);

          // Manual calculation
          let totalTime = 0;
          for (const incident of incidents) {
            totalTime += incident.resolvedAt!.getTime() - incident.createdAt.getTime();
          }
          const expectedMTTR = totalTime / incidents.length;

          // Property: MTTR should match expected value
          expect(mttr).toBe(expectedMTTR);
          expect(mttr).toBeGreaterThanOrEqual(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return 0 for empty incident list', () => {
    const mttr = calculateMTTR([]);
    expect(mttr).toBe(0);
  });

  it('should ignore unresolved incidents', () => {
    const incidents = [
      { createdAt: new Date('2024-01-01'), resolvedAt: new Date('2024-01-02') },
      { createdAt: new Date('2024-01-01') }, // No resolvedAt
    ];

    const mttr = calculateMTTR(incidents);
    const expectedMTTR = new Date('2024-01-02').getTime() - new Date('2024-01-01').getTime();
    
    expect(mttr).toBe(expectedMTTR);
  });
});
