import { createHash } from 'crypto';

/**
 * Anonymizes a user ID by hashing it with SHA-256
 * @param userId - The raw user ID to anonymize
 * @returns The anonymized (hashed) user ID
 */
export function anonymizeUserId(userId: string): string {
  return createHash('sha256').update(userId).digest('hex').substring(0, 16);
}

/**
 * Utility function to safely extract error messages
 * @param error - The error object
 * @returns A safe error message string
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/**
 * Utility function to generate user-friendly error messages
 * @param errorCode - The internal error code
 * @returns A user-friendly message
 */
export function getUserFriendlyMessage(errorCode: string): string {
  const messages: Record<string, string> = {
    VERTEX_AI_UNAVAILABLE: "Our AI is temporarily unavailable. Please try again in a moment.",
    SAFETY_VIOLATION: "I need to pause here. Let me rephrase my response.",
    SESSION_NOT_FOUND: "Your session has expired. Please start a new conversation.",
    RATE_LIMITED: "Please slow down a bit. I'm here when you're ready.",
    INTERNAL_ERROR: "Something went wrong on our end. Please try again.",
    MONGODB_UNAVAILABLE: "We're experiencing connection issues. Please try again in a moment.",
  };
  
  return messages[errorCode] || "An unexpected error occurred. Please try again.";
}

/**
 * Calculate Mean Time To Resolution (MTTR) for incidents
 * @param incidents - Array of resolved incidents
 * @returns MTTR in milliseconds
 */
export function calculateMTTR(incidents: Array<{ createdAt: Date; resolvedAt?: Date }>): number {
  const resolvedIncidents = incidents.filter(i => i.resolvedAt);
  
  if (resolvedIncidents.length === 0) {
    return 0;
  }
  
  const totalResolutionTime = resolvedIncidents.reduce((sum, incident) => {
    const resolutionTime = incident.resolvedAt!.getTime() - incident.createdAt.getTime();
    return sum + resolutionTime;
  }, 0);
  
  return totalResolutionTime / resolvedIncidents.length;
}

/**
 * Priority sorting helper
 * @param a - First priority
 * @param b - Second priority
 * @returns Sort comparison result
 */
export function comparePriority(a: string, b: string): number {
  const priorityOrder: Record<string, number> = { P1: 1, P2: 2, P3: 3, P4: 4 };
  return priorityOrder[a] - priorityOrder[b];
}
