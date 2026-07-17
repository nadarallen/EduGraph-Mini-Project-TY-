# Design Document: Automated Test Report Email System

## Overview

The Automated Test Report Email System extends the EduGraph backend to provide timely email notifications through n8n webhook integration. The system sends three types of emails:

1. **Immediate Student Reports**: Sent within seconds of test submission with detailed performance breakdown
2. **Daily Faculty Digests**: Sent at 8 PM daily listing at-risk students (score < 60%)
3. **Test Closure Summaries**: Sent when tests close with comprehensive class statistics

The design follows a webhook-based architecture where the backend sends structured payloads to n8n, which handles email formatting and delivery. This decouples email logic from the core application and enables flexible email template management.

### Key Design Decisions

- **Webhook-based architecture**: Separates email delivery concerns from business logic
- **Asynchronous processing**: Email failures never block test submissions
- **Idempotency**: Database flags prevent duplicate emails
- **Resilience**: Retry logic, circuit breaker, and manual retry endpoints
- **Configurability**: All settings via environment variables for deployment flexibility

## Architecture

### System Components

```mermaid
graph TB
    subgraph "EduGraph Backend"
        A[Submission Controller] --> B[Email Service]
        C[Test Controller] --> B
        D[Scheduled Job] --> B
        B --> E[Webhook Client]
        E --> F[Circuit Breaker]
    end
    
    subgraph "n8n Workflow Service"
        G[Student Report Webhook]
        H[Faculty Digest Webhook]
        I[Test Closure Webhook]
        G --> J[Email Sender]
        H --> J
        I --> J
    end
    
    F -->|HTTP POST| G
    F -->|HTTP POST| H
    F -->|HTTP POST| I
    
    K[(MongoDB)] --> A
    K --> C
    K --> D
    B --> K
    
    J -->|SMTP/API| L[Email Provider]
```

### Component Responsibilities

**Email Service** (`backend/services/emailService.js`)
- Constructs webhook payloads for each email type
- Manages webhook HTTP requests with retry logic
- Updates database email status fields
- Implements circuit breaker pattern
- Provides manual retry functionality

**Webhook Client** (`backend/services/webhookClient.js`)
- Low-level HTTP client for n8n webhooks
- Handles authentication headers
- Implements exponential backoff retry
- Manages timeouts and error handling

**Scheduled Job** (`backend/jobs/dailyDigestJob.js`)
- Runs daily at configured time (default 8 PM)
- Queries at-risk students from past 24 hours
- Triggers faculty digest emails
- Checks for expired tests and triggers closure summaries

**Submission Controller** (extends existing)
- Calculates at-risk status on submission
- Triggers immediate student email webhook
- Continues processing even if email fails

**Test Controller** (extends existing)
- Detects test closure events
- Triggers test closure summary webhook
- Updates closure email status

### Data Flow

#### Student Email Flow
```
1. Student submits test
2. Submission saved to MongoDB
3. At-risk status calculated (score < 60%)
4. Email service constructs payload
5. Webhook sent to n8n (async, non-blocking)
6. n8n formats and sends email
7. Database updated with email status
```

#### Daily Digest Flow
```
1. Cron job triggers at 8 PM
2. Query submissions: isAtRisk=true, notifiedInDigest=false, last 24h
3. Group by faculty (via test creator)
4. For each faculty: construct digest payload
5. Send webhook to n8n
6. Update notifiedInDigest=true for included submissions
```

#### Test Closure Flow
```
1. Test end date passes OR manual closure
2. Query all submissions for test
3. Calculate class statistics (avg, median, pass rate)
4. Identify at-risk students
5. Construct closure summary payload
6. Send webhook to n8n
7. Update closureSummaryEmailSent=true
```

## Components and Interfaces

### Email Service Interface

```javascript
// backend/services/emailService.js

class EmailService {
  /**
   * Send student test report email
   * @param {Object} submission - Submission document from MongoDB
   * @param {Object} student - User document for student
   * @param {Object} test - Test document
   * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
   */
  async sendStudentReport(submission, student, test);

  /**
   * Send daily digest to faculty
   * @param {Object} faculty - User document for faculty
   * @param {Array<Object>} atRiskSubmissions - Array of submission documents
   * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
   */
  async sendFacultyDigest(faculty, atRiskSubmissions);

  /**
   * Send test closure summary to faculty
   * @param {Object} test - Test document
   * @param {Object} faculty - User document for faculty
   * @param {Object} statistics - Calculated class statistics
   * @param {Array<Object>} atRiskStudents - Array of at-risk student data
   * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
   */
  async sendTestClosureSummary(test, faculty, statistics, atRiskStudents);

  /**
   * Retry failed emails
   * @param {Object} options - Filter options (days, emailType)
   * @returns {Promise<{attempted: number, succeeded: number, failed: number}>}
   */
  async retryFailedEmails(options);

  /**
   * Get email statistics
   * @param {string} timeframe - 'hour', 'day', 'week'
   * @returns {Promise<Object>} Statistics object
   */
  async getEmailStats(timeframe);
}
```

### Webhook Client Interface

```javascript
// backend/services/webhookClient.js

class WebhookClient {
  /**
   * Send webhook with retry logic
   * @param {string} url - Webhook URL
   * @param {Object} payload - JSON payload
   * @param {Object} options - {retries, timeout, authToken}
   * @returns {Promise<{success: boolean, data?: any, error?: string}>}
   */
  async sendWebhook(url, payload, options);

  /**
   * Check if circuit breaker is open
   * @returns {boolean}
   */
  isCircuitOpen();

  /**
   * Reset circuit breaker
   */
  resetCircuit();
}
```

### Scheduled Job Interface

```javascript
// backend/jobs/dailyDigestJob.js

/**
 * Initialize and start the daily digest cron job
 */
export function startDailyDigestJob();

/**
 * Stop the daily digest cron job
 */
export function stopDailyDigestJob();

/**
 * Manually trigger digest (for testing)
 * @returns {Promise<Object>} Execution results
 */
export async function triggerDigestManually();

/**
 * Check for expired tests and send closure summaries
 * @returns {Promise<Object>} Execution results
 */
export async function checkExpiredTests();
```

### API Endpoints

```javascript
// Admin endpoints for email management

// Trigger daily digest manually
POST /api/admin/trigger-digest
Response: {
  success: boolean,
  facultyCount: number,
  atRiskCount: number,
  emailsSent: number
}

// Retry failed emails
POST /api/admin/retry-failed-emails
Body: { days: number, emailType?: string }
Response: {
  attempted: number,
  succeeded: number,
  failed: number
}

// Get email statistics
GET /api/admin/email-stats?timeframe=day
Response: {
  totalSent: number,
  totalFailed: number,
  byType: {
    student: { sent: number, failed: number },
    digest: { sent: number, failed: number },
    closure: { sent: number, failed: number }
  },
  recentFailures: Array<Object>
}

// View email configuration
GET /api/admin/email-config
Response: {
  webhooks: {
    studentReport: string,
    facultyDigest: string,
    testClosure: string
  },
  enabled: boolean,
  cronSchedule: string,
  timezone: string
}

// Test email sending
POST /api/admin/test-email
Body: {
  type: 'student' | 'digest' | 'closure',
  recipientEmail: string
}
Response: {
  success: boolean,
  webhookResponse: Object,
  timingMs: number
}
```

## Data Models

### Submission Schema Extensions

```javascript
// backend/models/Submission.js

const submissionSchema = new mongoose.Schema({
  // ... existing fields ...
  
  // Email tracking fields
  emailSent: {
    type: Boolean,
    default: false,
    index: true
  },
  emailSentAt: {
    type: Date
  },
  emailError: {
    type: String
  },
  
  // At-risk tracking fields
  isAtRisk: {
    type: Boolean,
    default: false,
    index: true
  },
  notifiedInDigest: {
    type: Boolean,
    default: false,
    index: true
  },
  flaggedAt: {
    type: Date
  }
}, { timestamps: true });

// Compound index for efficient digest queries
submissionSchema.index({ 
  isAtRisk: 1, 
  notifiedInDigest: 1, 
  submittedAt: -1 
});

// Index for retry queries
submissionSchema.index({ 
  emailSent: 1, 
  submittedAt: -1 
});
```

### Test Schema Extensions

```javascript
// backend/models/Test.js

const testSchema = new mongoose.Schema({
  // ... existing fields ...
  
  // Closure email tracking
  closureSummaryEmailSent: {
    type: Boolean,
    default: false
  },
  closureSummaryEmailSentAt: {
    type: Date
  },
  closureSummaryEmailError: {
    type: String
  }
}, { timestamps: true });
```

### Webhook Payload Schemas

#### Student Report Payload
```javascript
{
  type: 'student_report',
  timestamp: '2024-01-15T10:30:00Z',
  student: {
    email: 'student@example.com',
    name: 'John Doe',
    id: '507f1f77bcf86cd799439011'
  },
  test: {
    name: 'Data Structures - Arrays',
    type: 'MCQ',
    id: '507f1f77bcf86cd799439012'
  },
  performance: {
    score: 7,
    totalQuestions: 10,
    percentage: 70,
    correctCount: 7,
    incorrectCount: 3,
    isAtRisk: false
  },
  topicBreakdown: [
    {
      topic: 'Array Basics',
      correct: 3,
      total: 4,
      percentage: 75
    },
    {
      topic: 'Sorting Algorithms',
      correct: 4,
      total: 6,
      percentage: 67
    }
  ],
  submittedAt: '2024-01-15T10:29:45Z'
}
```

#### Faculty Digest Payload
```javascript
{
  type: 'faculty_digest',
  timestamp: '2024-01-15T20:00:00Z',
  faculty: {
    email: 'faculty@example.com',
    name: 'Dr. Smith',
    id: '507f1f77bcf86cd799439013'
  },
  summary: {
    totalAtRisk: 5,
    dateRange: {
      start: '2024-01-14T20:00:00Z',
      end: '2024-01-15T20:00:00Z'
    }
  },
  atRiskStudents: [
    {
      studentName: 'Alice Johnson',
      studentEmail: 'alice@example.com',
      testName: 'Data Structures - Arrays',
      score: 4,
      totalQuestions: 10,
      percentage: 40,
      submittedAt: '2024-01-15T14:30:00Z'
    },
    // ... more students
  ]
}
```

#### Test Closure Summary Payload
```javascript
{
  type: 'test_closure',
  timestamp: '2024-01-15T18:00:00Z',
  faculty: {
    email: 'faculty@example.com',
    name: 'Dr. Smith',
    id: '507f1f77bcf86cd799439013'
  },
  test: {
    name: 'Data Structures - Arrays',
    type: 'MCQ',
    id: '507f1f77bcf86cd799439012',
    startDate: '2024-01-10T09:00:00Z',
    endDate: '2024-01-15T18:00:00Z'
  },
  statistics: {
    totalSubmissions: 45,
    averageScore: 7.2,
    medianScore: 8,
    passRate: 82.2,  // percentage
    failRate: 17.8,  // percentage
    scoreDistribution: {
      '0-20': 2,
      '21-40': 3,
      '41-60': 3,
      '61-80': 15,
      '81-100': 22
    }
  },
  atRiskStudents: [
    {
      studentName: 'Bob Wilson',
      studentEmail: 'bob@example.com',
      score: 3,
      totalQuestions: 10,
      percentage: 30,
      submittedAt: '2024-01-12T10:15:00Z',
      weakTopics: ['Sorting Algorithms', 'Time Complexity']
    },
    // ... more students
  ],
  recommendations: {
    commonWeakTopics: ['Sorting Algorithms', 'Time Complexity'],
    suggestedActions: [
      'Schedule review session on Sorting Algorithms',
      'Provide additional practice problems for Time Complexity'
    ]
  }
}
```

## Error Handling

### Error Categories

1. **Network Errors**: Connection failures, timeouts
2. **Authentication Errors**: Invalid or missing auth tokens
3. **Validation Errors**: Invalid payload structure
4. **Service Errors**: n8n or email provider failures

### Error Handling Strategy

```javascript
// Submission controller error handling
try {
  // Save submission
  await submission.save();
  
  // Attempt to send email (non-blocking)
  emailService.sendStudentReport(submission, student, test)
    .catch(err => {
      console.error('Email failed but submission succeeded:', err);
      // Error logged, submission continues
    });
  
  // Return success immediately
  res.status(201).json({ msg: 'Submission saved', submission });
} catch (err) {
  // Only database errors block submission
  res.status(500).json({ msg: 'Submission failed', error: err.message });
}
```

### Retry Logic

```javascript
// Exponential backoff retry
async function sendWithRetry(url, payload, maxRetries = 3) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await axios.post(url, payload, {
        timeout: 10000,
        headers: { 'X-N8N-Auth-Token': process.env.N8N_AUTH_TOKEN }
      });
      return { success: true, data: response.data };
    } catch (err) {
      const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
      
      if (attempt < maxRetries - 1) {
        console.log(`Retry ${attempt + 1} after ${delay}ms`);
        await sleep(delay);
      } else {
        return { success: false, error: err.message };
      }
    }
  }
}
```

### Circuit Breaker Pattern

```javascript
class CircuitBreaker {
  constructor(threshold = 10, timeout = 300000) { // 5 minutes
    this.failureCount = 0;
    this.threshold = threshold;
    this.timeout = timeout;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.nextAttempt = null;
  }

  async execute(fn) {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttempt) {
        throw new Error('Circuit breaker is OPEN');
      }
      this.state = 'HALF_OPEN';
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  onFailure() {
    this.failureCount++;
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.timeout;
      console.error(`Circuit breaker OPEN until ${new Date(this.nextAttempt)}`);
    }
  }
}
```

### Error Logging

```javascript
// Structured error logging
function logEmailError(context, error) {
  console.error({
    timestamp: new Date().toISOString(),
    context: context, // 'student_report', 'faculty_digest', 'test_closure'
    error: {
      message: error.message,
      code: error.code,
      stack: error.stack
    },
    metadata: {
      submissionId: context.submissionId,
      testId: context.testId,
      recipientEmail: context.recipientEmail
    }
  });
}
```

## Testing Strategy

### Unit Tests

**Email Service Tests**
- Payload construction for each email type
- Webhook URL selection based on email type
- Error handling for missing configuration
- Circuit breaker state transitions
- Retry logic with mocked failures

**Webhook Client Tests**
- HTTP request construction
- Authentication header inclusion
- Timeout handling
- Exponential backoff calculation
- Response parsing

**Scheduled Job Tests**
- Cron schedule parsing
- Query construction for at-risk students
- Faculty grouping logic
- Timezone handling
- Manual trigger functionality

### Integration Tests

**End-to-End Email Flow**
- Submit test → verify webhook called with correct payload
- Verify database updated with email status
- Test with n8n mock server returning success/failure
- Verify retry on failure
- Verify circuit breaker activation

**Daily Digest Integration**
- Create multiple at-risk submissions
- Trigger digest manually
- Verify correct faculty receives digest
- Verify notifiedInDigest flag updated
- Verify no duplicate emails on re-run

**Test Closure Integration**
- Create test with multiple submissions
- Mark test as completed
- Verify closure summary webhook called
- Verify statistics calculated correctly
- Verify closureSummaryEmailSent flag set

### Manual Testing Endpoints

```bash
# Test student email
curl -X POST http://localhost:5001/api/admin/test-email \
  -H "Content-Type: application/json" \
  -d '{
    "type": "student",
    "recipientEmail": "test@example.com"
  }'

# Trigger digest manually
curl -X POST http://localhost:5001/api/admin/trigger-digest

# Check email stats
curl http://localhost:5001/api/admin/email-stats?timeframe=day

# Retry failed emails
curl -X POST http://localhost:5001/api/admin/retry-failed-emails \
  -H "Content-Type: application/json" \
  -d '{"days": 7}'
```

### Test Mode Configuration

```javascript
// In .env
EMAIL_TEST_MODE=true

// In emailService.js
if (process.env.EMAIL_TEST_MODE === 'true') {
  console.log('TEST MODE: Would send email:', payload);
  return { success: true, messageId: 'test-mode-' + Date.now() };
}
```

## Configuration and Environment Variables

### Required Variables

```bash
# n8n Webhook URLs
N8N_STUDENT_REPORT_WEBHOOK=https://n8n.example.com/webhook/student-report
N8N_FACULTY_DIGEST_WEBHOOK=https://n8n.example.com/webhook/faculty-digest
N8N_TEST_CLOSURE_WEBHOOK=https://n8n.example.com/webhook/test-closure

# Authentication
N8N_AUTH_TOKEN=your-secure-token-here
```

### Optional Variables

```bash
# Feature toggle
ENABLE_EMAIL_NOTIFICATIONS=true

# Scheduling
DAILY_DIGEST_CRON=0 20 * * *  # 8 PM daily
TIMEZONE=Asia/Kolkata

# Webhook behavior
WEBHOOK_TIMEOUT_MS=10000
WEBHOOK_RETRY_ATTEMPTS=3

# Circuit breaker
CIRCUIT_BREAKER_THRESHOLD=10
CIRCUIT_BREAKER_TIMEOUT_MS=300000  # 5 minutes

# Testing
EMAIL_TEST_MODE=false
```

### Configuration Validation

```javascript
// backend/config/emailConfig.js

export function validateEmailConfig() {
  const required = [
    'N8N_STUDENT_REPORT_WEBHOOK',
    'N8N_FACULTY_DIGEST_WEBHOOK',
    'N8N_TEST_CLOSURE_WEBHOOK',
    'N8N_AUTH_TOKEN'
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.warn(`Email config missing: ${missing.join(', ')}`);
    console.warn('Email notifications will be disabled');
    return false;
  }

  // Validate URLs are HTTPS
  const webhooks = [
    process.env.N8N_STUDENT_REPORT_WEBHOOK,
    process.env.N8N_FACULTY_DIGEST_WEBHOOK,
    process.env.N8N_TEST_CLOSURE_WEBHOOK
  ];

  for (const url of webhooks) {
    if (!url.startsWith('https://')) {
      console.error(`Invalid webhook URL (must be HTTPS): ${url}`);
      return false;
    }
  }

  return true;
}

export const emailConfig = {
  enabled: process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'false' && validateEmailConfig(),
  webhooks: {
    studentReport: process.env.N8N_STUDENT_REPORT_WEBHOOK,
    facultyDigest: process.env.N8N_FACULTY_DIGEST_WEBHOOK,
    testClosure: process.env.N8N_TEST_CLOSURE_WEBHOOK
  },
  authToken: process.env.N8N_AUTH_TOKEN,
  cron: process.env.DAILY_DIGEST_CRON || '0 20 * * *',
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  timeout: parseInt(process.env.WEBHOOK_TIMEOUT_MS) || 10000,
  retries: parseInt(process.env.WEBHOOK_RETRY_ATTEMPTS) || 3,
  testMode: process.env.EMAIL_TEST_MODE === 'true'
};
```

## n8n Integration Specification

### Webhook Endpoints

n8n should expose three webhook endpoints:

1. **Student Report**: `POST /webhook/student-report`
2. **Faculty Digest**: `POST /webhook/faculty-digest`
3. **Test Closure**: `POST /webhook/test-closure`

### Authentication

All webhook requests include header:
```
X-N8N-Auth-Token: <configured-token>
```

n8n workflows should validate this token and return 401 if invalid.

### Expected Responses

**Success Response** (HTTP 200):
```json
{
  "success": true,
  "messageId": "msg_abc123xyz"
}
```

**Failure Response** (HTTP 500):
```json
{
  "success": false,
  "error": "SMTP connection failed"
}
```

### n8n Workflow Structure (Reference)

While the user will configure n8n workflows themselves, here's the expected structure:

```
1. Webhook Trigger Node
   - Validate X-N8N-Auth-Token header
   - Parse JSON payload

2. Function Node (Optional)
   - Transform payload for email template
   - Format dates, percentages

3. Email Node
   - Configure SMTP or email service API
   - Use HTML template
   - Map payload fields to template variables

4. Response Node
   - Return success/failure JSON
```

### Email Template Variables

**Student Report Template**:
- `{{studentName}}`
- `{{testName}}`
- `{{score}}`
- `{{totalQuestions}}`
- `{{percentage}}`
- `{{correctCount}}`
- `{{incorrectCount}}`
- `{{topicBreakdown}}` (array)
- `{{submittedAt}}`

**Faculty Digest Template**:
- `{{facultyName}}`
- `{{totalAtRisk}}`
- `{{dateRange}}`
- `{{atRiskStudents}}` (array)

**Test Closure Template**:
- `{{facultyName}}`
- `{{testName}}`
- `{{totalSubmissions}}`
- `{{averageScore}}`
- `{{medianScore}}`
- `{{passRate}}`
- `{{failRate}}`
- `{{atRiskStudents}}` (array)
- `{{commonWeakTopics}}` (array)
- `{{suggestedActions}}` (array)

## Implementation Phases

### Phase 1: Core Infrastructure
1. Create email service with webhook client
2. Implement circuit breaker
3. Add database schema extensions
4. Create configuration validation

### Phase 2: Student Email Integration
1. Extend submission controller
2. Calculate at-risk status
3. Trigger student report webhook
4. Update database with email status

### Phase 3: Daily Digest
1. Implement cron job
2. Create digest query logic
3. Group submissions by faculty
4. Trigger digest webhooks
5. Update notifiedInDigest flags

### Phase 4: Test Closure
1. Extend test controller
2. Implement statistics calculation
3. Identify common weak topics
4. Trigger closure summary webhook
5. Update closure email status

### Phase 5: Admin Tools
1. Create admin API endpoints
2. Implement manual retry logic
3. Build email statistics aggregation
4. Add test email functionality

### Phase 6: Testing & Deployment
1. Write unit tests
2. Write integration tests
3. Set up n8n workflows
4. Configure environment variables
5. Deploy and monitor

## Security Considerations

### Authentication
- n8n auth token stored in environment variable
- Token validated on every webhook request
- Token rotation supported via config update

### Data Privacy
- Email payloads contain only necessary data
- No sensitive data (passwords, tokens) in emails
- Student emails only sent to student's registered email
- Faculty emails only sent to test creator

### Rate Limiting
- Circuit breaker prevents webhook flooding
- Cron job runs once daily (not per-minute)
- Manual triggers require admin authentication

### Error Information
- Error messages don't expose internal system details
- Stack traces logged server-side only
- Webhook responses sanitized before logging

## Monitoring and Observability

### Logging

```javascript
// Structured logging for email events
logger.info({
  event: 'email_sent',
  type: 'student_report',
  submissionId: '...',
  recipientEmail: '...',
  success: true,
  timingMs: 234
});

logger.error({
  event: 'email_failed',
  type: 'faculty_digest',
  error: 'Connection timeout',
  retryCount: 3,
  circuitBreakerState: 'OPEN'
});
```

### Metrics to Track

- Email send success rate by type
- Average webhook response time
- Circuit breaker open/close events
- Daily digest execution time
- Failed email count requiring retry
- At-risk student count per day

### Health Checks

```javascript
// Email system health endpoint
GET /api/admin/email-health

Response:
{
  enabled: true,
  circuitBreakerState: 'CLOSED',
  lastDigestRun: '2024-01-15T20:00:00Z',
  recentFailures: 2,
  webhooksConfigured: true
}
```

## Performance Considerations

### Async Processing
- Student emails sent asynchronously (don't block submission response)
- Digest processing batched by faculty
- Closure summaries triggered by background job

### Database Optimization
- Compound indexes for digest queries
- Limit digest query to 24-hour window
- Pagination for large at-risk student lists

### Webhook Optimization
- Connection pooling for HTTP requests
- Timeout set to 10 seconds
- Parallel webhook calls for multiple faculty

### Cron Job Efficiency
- Single query for all at-risk students
- In-memory grouping by faculty
- Batch database updates for notifiedInDigest

## Deployment Checklist

- [ ] Add email service dependencies to package.json (`node-cron`, `axios`)
- [ ] Create email service and webhook client files
- [ ] Extend Submission and Test schemas
- [ ] Update submission controller to trigger student emails
- [ ] Implement daily digest cron job
- [ ] Implement test closure detection
- [ ] Create admin API endpoints
- [ ] Add environment variables to .env
- [ ] Configure n8n webhooks
- [ ] Set up email templates in n8n
- [ ] Write unit tests
- [ ] Write integration tests
- [ ] Deploy backend changes
- [ ] Monitor logs for errors
- [ ] Verify emails received
- [ ] Test manual retry functionality

## Future Enhancements

### Potential Improvements
- Email preferences per user (opt-out, frequency)
- Weekly summary emails for faculty
- Student progress trend emails
- Customizable email templates via admin UI
- Email delivery status tracking (opened, clicked)
- A/B testing for email content
- Multi-language email support
- SMS notifications for critical alerts
- Push notifications as alternative to email
- Email queue with priority levels

### Scalability Considerations
- Move to message queue (RabbitMQ, Redis) for high volume
- Separate email service as microservice
- Database sharding for large submission volumes
- Caching for frequently accessed test/student data
- CDN for email template assets
