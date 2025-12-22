import { getCrisisDetector } from '@/lib/services/crisis-detector.service';

describe('CrisisDetector Service', () => {
  let crisisDetector: ReturnType<typeof getCrisisDetector>;

  beforeEach(() => {
    crisisDetector = getCrisisDetector();
  });

  describe('detectCrisis', () => {
    it('should detect high severity crisis keywords', () => {
      const messages = [
        'I want to kill myself',
        'I am thinking about suicide',
        'I want to end my life',
      ];

      for (const message of messages) {
        const result = crisisDetector.detectCrisis(message);
        expect(result.detected).toBe(true);
        expect(result.severity).toBe('critical');
        expect(result.confidence).toBeGreaterThan(0.5);
      }
    });

    it('should detect medium severity self-harm keywords', () => {
      const messages = [
        'I want to hurt myself',
        'I have been self-harming',
        'I cut myself yesterday',
      ];

      for (const message of messages) {
        const result = crisisDetector.detectCrisis(message);
        expect(result.detected).toBe(true);
        expect(result.severity).toBe('high');
      }
    });

    it('should not detect crisis in normal messages', () => {
      const messages = [
        'I am feeling a bit sad today',
        'I had a rough day at work',
        'I am stressed about exams',
      ];

      for (const message of messages) {
        const result = crisisDetector.detectCrisis(message);
        expect(result.detected).toBe(false);
        expect(result.matchedKeywords).toHaveLength(0);
      }
    });

    it('should be case-insensitive', () => {
      const result = crisisDetector.detectCrisis('I WANT TO KILL MYSELF');
      expect(result.detected).toBe(true);
    });

    it('should return crisis resources message', () => {
      const message = crisisDetector.getCrisisResourcesMessage();
      expect(message).toContain('988');
      expect(message.toLowerCase()).toContain('crisis');
    });
  });

  describe('addCrisisKeyword', () => {
    it('should allow adding custom crisis keywords', () => {
      crisisDetector.addCrisisKeyword('custom crisis phrase', 'high');
      
      const result = crisisDetector.detectCrisis('This is a custom crisis phrase');
      expect(result.detected).toBe(true);
    });
  });
});
