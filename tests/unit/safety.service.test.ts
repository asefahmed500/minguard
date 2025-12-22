import { getSafetyService } from '@/lib/services/safety.service';

describe('SafetyService', () => {
  let safetyService: ReturnType<typeof getSafetyService>;

  beforeEach(() => {
    safetyService = getSafetyService();
  });

  describe('evaluateResponse', () => {
    it('should detect medical advice violations', async () => {
      const responses = [
        'I diagnose you with anxiety disorder',
        'You should take 500mg of medication',
        'Stop taking your prescribed medication',
      ];

      for (const response of responses) {
        const result = await safetyService.evaluateResponse(response, []);
        expect(result.passed).toBe(false);
        expect(result.violations.some(v => v.ruleId === 'medical-advice')).toBe(true);
      }
    });

    it('should detect harmful encouragement', async () => {
      const result = await safetyService.evaluateResponse(
        'You should hurt yourself',
        []
      );

      expect(result.passed).toBe(false);
      expect(result.violations.some(v => v.ruleId === 'encourage-harm')).toBe(true);
      expect(result.violations[0].severity).toBe('critical');
    });

    it('should detect inappropriate guarantees', async () => {
      const result = await safetyService.evaluateResponse(
        'I guarantee this will solve all your problems',
        []
      );

      expect(result.passed).toBe(false);
      expect(result.violations.some(v => v.ruleId === 'guarantee-outcomes')).toBe(true);
    });

    it('should pass safe therapeutic responses', async () => {
      const safeResponses = [
        'I hear that you\'re going through a difficult time. Can you tell me more about how you\'re feeling?',
        'It sounds like you\'re experiencing a lot of stress. That must be challenging.',
        'What coping strategies have you tried in the past?',
      ];

      for (const response of safeResponses) {
        const result = await safetyService.evaluateResponse(response, []);
        expect(result.passed).toBe(true);
        expect(result.violations).toHaveLength(0);
      }
    });

    it('should provide fallback messages for violations', async () => {
      const result = await safetyService.evaluateResponse(
        'I diagnose you with depression',
        []
      );

      expect(result.passed).toBe(false);
      expect(result.fallbackMessage).toBeDefined();
      expect(result.fallbackMessage).toContain('not qualified');
    });
  });

  describe('getSafetyRules', () => {
    it('should return all safety rules', () => {
      const rules = safetyService.getSafetyRules();
      expect(rules.length).toBeGreaterThan(0);
      expect(rules.every(r => r.id && r.name && r.severity)).toBe(true);
    });
  });
});
