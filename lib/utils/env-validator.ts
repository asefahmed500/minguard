/**
 * Environment Variable Validator
 * Validates required environment variables at startup and runtime
 */

export interface ValidationRule {
  type: 'required' | 'format' | 'enum';
  pattern?: RegExp;
  allowedValues?: string[];
  message: string;
}

export interface ValidationError {
  variable: string;
  message: string;
  expected?: string;
  received?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// MongoDB URI pattern: mongodb:// or mongodb+srv://
const MONGODB_URI_PATTERN = /^mongodb(\+srv)?:\/\/.+/;

// Required environment variables with their validation rules
const requiredEnvVars: Record<string, ValidationRule[]> = {
  MONGODB_URI: [
    { type: 'required', message: 'MONGODB_URI is required' },
    { 
      type: 'format', 
      pattern: MONGODB_URI_PATTERN, 
      message: 'MONGODB_URI must be a valid MongoDB connection string (mongodb:// or mongodb+srv://)' 
    }
  ],
  GOOGLE_CLOUD_PROJECT: [
    { type: 'required', message: 'GOOGLE_CLOUD_PROJECT is required' }
  ]
};

/**
 * Validates a single environment variable against its rules
 */
export function validateVariable(
  name: string, 
  value: string | undefined, 
  rules: ValidationRule[]
): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const rule of rules) {
    if (rule.type === 'required') {
      if (!value || value.trim() === '') {
        errors.push({
          variable: name,
          message: rule.message,
          expected: 'non-empty value',
          received: value === undefined ? 'undefined' : 'empty string'
        });
        // Skip further validation if required check fails
        break;
      }
    }

    if (rule.type === 'format' && value && rule.pattern) {
      if (!rule.pattern.test(value)) {
        errors.push({
          variable: name,
          message: rule.message,
          expected: rule.pattern.toString(),
          received: value
        });
      }
    }

    if (rule.type === 'enum' && value && rule.allowedValues) {
      if (!rule.allowedValues.includes(value)) {
        errors.push({
          variable: name,
          message: rule.message,
          expected: rule.allowedValues.join(' | '),
          received: value
        });
      }
    }
  }

  return errors;
}

/**
 * Validates all required environment variables
 * Returns a ValidationResult with any errors found
 */
export function validateEnv(): ValidationResult {
  const errors: ValidationError[] = [];

  for (const [varName, rules] of Object.entries(requiredEnvVars)) {
    const value = process.env[varName];
    const varErrors = validateVariable(varName, value, rules);
    errors.push(...varErrors);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Validates environment and throws if invalid
 * Use at application startup
 */
export function assertEnvValid(): void {
  const result = validateEnv();
  
  if (!result.valid) {
    const errorMessages = result.errors
      .map(e => `  - ${e.variable}: ${e.message}`)
      .join('\n');
    
    throw new Error(
      `Environment validation failed:\n${errorMessages}`
    );
  }
}

/**
 * Checks if running in production mode
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Validates environment for production mode
 * In production, MongoDB MUST be configured and reachable
 * Throws if critical services are not configured
 */
export function assertProductionEnvValid(): void {
  // First run standard validation
  assertEnvValid();
  
  // In production, MongoDB is mandatory
  if (!isServiceConfigured('mongodb')) {
    throw new Error(
      'Production environment validation failed:\n' +
      '  - MONGODB_URI: MongoDB must be configured and valid in production mode'
    );
  }
}

/**
 * Validates environment based on current NODE_ENV
 * - Development: warns about missing services but allows startup
 * - Production: throws if critical services (MongoDB) are not configured
 */
export function validateEnvForMode(): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];
  
  // Always validate required vars
  const result = validateEnv();
  if (!result.valid) {
    if (isProduction()) {
      throw new Error(
        `Production environment validation failed:\n${result.errors.map(e => `  - ${e.variable}: ${e.message}`).join('\n')}`
      );
    }
    // In dev, collect as warnings
    result.errors.forEach(e => warnings.push(`${e.variable}: ${e.message}`));
  }
  
  // In production, MongoDB must be configured
  if (isProduction() && !isServiceConfigured('mongodb')) {
    throw new Error(
      'Production environment validation failed:\n' +
      '  - MONGODB_URI: MongoDB must be configured and reachable in production'
    );
  }
  
  // In dev, warn if MongoDB not configured
  if (!isProduction() && !isServiceConfigured('mongodb')) {
    warnings.push('MONGODB_URI: MongoDB not configured - some features may not work');
  }
  
  return { valid: warnings.length === 0, warnings };
}

/**
 * Checks if a specific service is configured
 */
export function isServiceConfigured(service: 'mongodb' | 'vertexai' | 'datadog'): boolean {
  switch (service) {
    case 'mongodb':
      return !!process.env.MONGODB_URI && MONGODB_URI_PATTERN.test(process.env.MONGODB_URI);
    case 'vertexai':
      return !!process.env.GOOGLE_CLOUD_PROJECT;
    case 'datadog':
      return process.env.DD_TRACE_ENABLED === 'true';
    default:
      return false;
  }
}

/**
 * Gets the name of missing required variables for error context
 */
export function getMissingVariables(): string[] {
  const result = validateEnv();
  return result.errors
    .filter(e => e.received === 'undefined' || e.received === 'empty string')
    .map(e => e.variable);
}

/**
 * Gets the name of invalid format variables for error context
 */
export function getInvalidFormatVariables(): string[] {
  const result = validateEnv();
  return result.errors
    .filter(e => e.received !== 'undefined' && e.received !== 'empty string')
    .map(e => e.variable);
}
