import { anonymizeUserId, calculateMTTR, comparePriority, getUserFriendlyMessage } from '@/lib/utils/helpers';

describe('Helper Functions', () => {
  describe('anonymizeUserId', () => {
    it('should consistently hash the same user ID', () => {
      const userId = 'user123';
      const hash1 = anonymizeUserId(userId);
      const hash2 = anonymizeUserId(userId);

      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(16);
    });

    it('should produce different hashes for different IDs', () => {
      const hash1 = anonymizeUserId('user1');
      const hash2 = anonymizeUserId('user2');

      expect(hash1).not.toBe(hash2);
    });

    it('should not contain original ID', () => {
      const userId = 'secretUserId123';
      const hash = anonymizeUserId(userId);

      expect(hash).not.toContain('secretUserId123');
      expect(hash).not.toContain('secret');
    });
  });

  describe('calculateMTTR', () => {
    it('should calculate mean time to resolution correctly', () => {
      const incidents = [
        {
          createdAt: new Date('2024-01-01T10:00:00'),
          resolvedAt: new Date('2024-01-01T11:00:00'), // 1 hour
        },
        {
          createdAt: new Date('2024-01-02T10:00:00'),
          resolvedAt: new Date('2024-01-02T13:00:00'), // 3 hours
        },
      ];

      const mttr = calculateMTTR(incidents);
      const expectedMTTR = ((1 + 3) / 2) * 60 * 60 * 1000; // 2 hours in ms

      expect(mttr).toBe(expectedMTTR);
    });

    it('should return 0 for empty list', () => {
      expect(calculateMTTR([])).toBe(0);
    });

    it('should ignore incidents without resolvedAt', () => {
      const incidents = [
        {
          createdAt: new Date('2024-01-01T10:00:00'),
          resolvedAt: new Date('2024-01-01T11:00:00'),
        },
        {
          createdAt: new Date('2024-01-02T10:00:00'),
          // No resolvedAt
        },
      ];

      const mttr = calculateMTTR(incidents);
      const expectedMTTR = 1 * 60 * 60 * 1000; // 1 hour in ms

      expect(mttr).toBe(expectedMTTR);
    });
  });

  describe('comparePriority', () => {
    it('should sort priorities correctly', () => {
      expect(comparePriority('P1', 'P2')).toBeLessThan(0);
      expect(comparePriority('P2', 'P1')).toBeGreaterThan(0);
      expect(comparePriority('P1', 'P1')).toBe(0);
      expect(comparePriority('P4', 'P1')).toBeGreaterThan(0);
    });

    it('should order P1 > P2 > P3 > P4', () => {
      const priorities = ['P4', 'P2', 'P1', 'P3'];
      const sorted = priorities.sort(comparePriority);

      expect(sorted).toEqual(['P1', 'P2', 'P3', 'P4']);
    });
  });

  describe('getUserFriendlyMessage', () => {
    it('should return user-friendly messages for all error codes', () => {
      const codes = [
        'VERTEX_AI_UNAVAILABLE',
        'SAFETY_VIOLATION',
        'SESSION_NOT_FOUND',
        'RATE_LIMITED',
        'INTERNAL_ERROR',
      ];

      for (const code of codes) {
        const message = getUserFriendlyMessage(code);
        expect(message).toBeDefined();
        expect(message.length).toBeGreaterThan(10);
        expect(message).not.toContain('ERROR');
        expect(message).not.toContain('Exception');
      }
    });

    it('should return default message for unknown codes', () => {
      const message = getUserFriendlyMessage('UNKNOWN_CODE');
      expect(message).toContain('unexpected');
    });
  });
});
