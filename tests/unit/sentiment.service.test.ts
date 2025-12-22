import { getSentimentService } from '@/lib/services/sentiment.service';

describe('SentimentService', () => {
  let sentimentService: ReturnType<typeof getSentimentService>;

  beforeEach(() => {
    sentimentService = getSentimentService();
  });

  describe('analyzeSentiment', () => {
    it('should detect positive sentiment', async () => {
      const messages = [
        'I am so happy and grateful today',
        'This is wonderful and amazing',
        'I feel great and hopeful',
      ];

      for (const message of messages) {
        const result = await sentimentService.analyzeSentiment(message);
        expect(result.score).toBeGreaterThan(0);
        expect(result.label).toBe('positive');
      }
    });

    it('should detect negative sentiment', async () => {
      const messages = [
        'I am so sad and depressed',
        'I feel terrible and hopeless',
        'Everything is awful and bad',
      ];

      for (const message of messages) {
        const result = await sentimentService.analyzeSentiment(message);
        expect(result.score).toBeLessThan(0);
        expect(result.label).toBe('negative');
      }
    });

    it('should detect neutral sentiment', async () => {
      const messages = [
        'I went to the store today',
        'The weather is cloudy',
        'I had breakfast this morning',
      ];

      for (const message of messages) {
        const result = await sentimentService.analyzeSentiment(message);
        expect(result.label).toBe('neutral');
        expect(result.score).toBeGreaterThanOrEqual(-0.2);
        expect(result.score).toBeLessThanOrEqual(0.2);
      }
    });

    it('should handle intensifiers correctly', async () => {
      const basic = await sentimentService.analyzeSentiment('I am happy');
      const intensified = await sentimentService.analyzeSentiment('I am very happy');

      expect(intensified.score).toBeGreaterThan(basic.score);
    });
  });

  describe('checkDegradation', () => {
    it('should detect degradation after 3 consecutive negative scores', () => {
      const sessionId = 'test-session-1';

      sentimentService.trackSentiment(sessionId, -0.8);
      sentimentService.trackSentiment(sessionId, -0.75);
      sentimentService.trackSentiment(sessionId, -0.9);

      const result = sentimentService.checkDegradation(sessionId);
      expect(result.degraded).toBe(true);
      expect(result.consecutiveNegative).toBeGreaterThanOrEqual(3);

      sentimentService.clearSession(sessionId);
    });

    it('should not detect degradation with only 2 negative scores', () => {
      const sessionId = 'test-session-2';

      sentimentService.trackSentiment(sessionId, -0.8);
      sentimentService.trackSentiment(sessionId, -0.75);

      const result = sentimentService.checkDegradation(sessionId);
      expect(result.degraded).toBe(false);

      sentimentService.clearSession(sessionId);
    });

    it('should reset consecutive count when positive score encountered', () => {
      const sessionId = 'test-session-3';

      sentimentService.trackSentiment(sessionId, -0.8);
      sentimentService.trackSentiment(sessionId, -0.75);
      sentimentService.trackSentiment(sessionId, 0.5); // Positive
      sentimentService.trackSentiment(sessionId, -0.8);

      const result = sentimentService.checkDegradation(sessionId);
      expect(result.degraded).toBe(false);

      sentimentService.clearSession(sessionId);
    });
  });

  describe('getSessionSentimentTrend', () => {
    it('should calculate average sentiment correctly', () => {
      const sessionId = 'test-session-4';

      sentimentService.trackSentiment(sessionId, 0.5);
      sentimentService.trackSentiment(sessionId, -0.3);
      sentimentService.trackSentiment(sessionId, 0.8);

      const trend = sentimentService.getSessionSentimentTrend(sessionId);
      expect(trend.average).toBeCloseTo((0.5 - 0.3 + 0.8) / 3, 2);

      sentimentService.clearSession(sessionId);
    });

    it('should detect improving trend', () => {
      const sessionId = 'test-session-5';

      // Early messages negative
      sentimentService.trackSentiment(sessionId, -0.5);
      sentimentService.trackSentiment(sessionId, -0.3);
      // Later messages positive
      sentimentService.trackSentiment(sessionId, 0.5);
      sentimentService.trackSentiment(sessionId, 0.7);

      const trend = sentimentService.getSessionSentimentTrend(sessionId);
      expect(trend.trend).toBe('improving');

      sentimentService.clearSession(sessionId);
    });
  });
});
