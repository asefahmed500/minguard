// Global test setup
process.env.MONGODB_URI = 'mongodb://localhost:27017/mindguard-test';
process.env.DD_TRACE_ENABLED = 'false'; // Disable Datadog in tests
process.env.GOOGLE_CLOUD_PROJECT = 'test-project';
process.env.GOOGLE_CLOUD_LOCATION = 'us-central1';
