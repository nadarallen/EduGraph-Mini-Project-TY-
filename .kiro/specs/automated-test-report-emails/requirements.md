# Requirements Document

## Introduction

The Automated Test Report Email System provides timely notifications to students and faculty about test performance through n8n webhook integration. Students receive immediate feedback after test submission, while faculty receive daily digests of at-risk students and comprehensive summaries when tests close. This system eliminates the need for manual dashboard checking and enables proactive intervention for struggling students.

## Glossary

- **EduGraph_Backend**: The Node.js/Express backend system that processes test submissions and manages test lifecycle
- **n8n_Webhook_Service**: The n8n workflow automation service that receives webhook calls and sends emails
- **Student_Email_Service**: The component that sends immediate test reports to students
- **Faculty_Digest_Service**: The component that sends daily at-risk student summaries to faculty
- **Test_Closure_Service**: The component that sends final test summaries to faculty when tests close
- **At_Risk_Student**: A student who scored below 60% on a test
- **Test_Report**: An email containing student score, percentage, correct/incorrect breakdown, and performance by topic
- **Daily_Digest**: An email listing all at-risk students from the past 24 hours
- **Test_Closure_Summary**: An email containing complete statistics and at-risk student list when a test closes
- **Submission_Record**: A MongoDB document in the Submission collection containing test results
- **Test_Record**: A MongoDB document in the Test collection containing test metadata and status
- **Email_Status_Tracker**: A database field tracking whether emails have been sent for specific events
- **Scheduled_Job**: A cron job or n8n schedule trigger that runs the daily digest at a specified time

## Requirements

### Requirement 1: Immediate Student Email After Test Submission

**User Story:** As a student, I want to receive an email immediately after submitting a test, so that I can review my performance without waiting for faculty feedback.

#### Acceptance Criteria

1. WHEN a student submits a test, THE EduGraph_Backend SHALL create a Submission_Record in MongoDB within 500ms
2. WHEN a Submission_Record is created, THE EduGraph_Backend SHALL send a webhook request to n8n_Webhook_Service within 1 second
3. THE webhook payload SHALL include student email, student name, test name, score, total questions, percentage, correct count, incorrect count, and topic-wise performance breakdown
4. WHEN n8n_Webhook_Service receives a student report webhook, THE Student_Email_Service SHALL send a formatted email to the student within 30 seconds
5. THE Student_Email_Service SHALL include score, percentage, correct/incorrect breakdown, and performance by topic in the email body
6. WHEN email sending succeeds, THE n8n_Webhook_Service SHALL return HTTP 200 status to EduGraph_Backend
7. WHEN email sending fails, THE n8n_Webhook_Service SHALL return HTTP 500 status with error details to EduGraph_Backend
8. THE EduGraph_Backend SHALL log email webhook status (success or failure) in the Submission_Record

### Requirement 2: At-Risk Student Tracking

**User Story:** As a faculty member, I want the system to automatically identify students who need help, so that I can provide timely intervention.

#### Acceptance Criteria

1. WHEN a Submission_Record is created with score below 60%, THE EduGraph_Backend SHALL mark the student as At_Risk_Student for that test
2. THE EduGraph_Backend SHALL store at-risk status in the Submission_Record with fields: isAtRisk (boolean), flaggedAt (timestamp), and notifiedInDigest (boolean)
3. WHEN calculating at-risk status, THE EduGraph_Backend SHALL use the formula: (score / totalQuestions) < 0.6
4. THE at-risk status SHALL persist in MongoDB for historical tracking and reporting
5. THE notifiedInDigest field SHALL default to false when a Submission_Record is created

### Requirement 3: Daily Faculty Digest Email

**User Story:** As a faculty member, I want to receive a daily email listing students who scored below 60%, so that I can identify struggling students without checking the dashboard daily.

#### Acceptance Criteria

1. THE Scheduled_Job SHALL execute at 8:00 PM local time every day
2. WHEN Scheduled_Job executes, THE Faculty_Digest_Service SHALL query MongoDB for all Submission_Records where isAtRisk is true AND notifiedInDigest is false AND submittedAt is within the past 24 hours
3. IF no At_Risk_Students are found, THEN THE Faculty_Digest_Service SHALL skip email sending and log "No at-risk students today"
4. IF At_Risk_Students are found, THEN THE Faculty_Digest_Service SHALL send a webhook request to n8n_Webhook_Service with faculty email, list of at-risk students, test names, scores, and submission dates
5. WHEN n8n_Webhook_Service receives a digest webhook, THE Faculty_Digest_Service SHALL send a formatted digest email to faculty within 30 seconds
6. THE digest email SHALL include a table with columns: Student Name, Test Name, Score, Percentage, Submission Date
7. WHEN digest email is sent successfully, THE Faculty_Digest_Service SHALL update all included Submission_Records setting notifiedInDigest to true
8. THE Faculty_Digest_Service SHALL support multiple faculty members by querying Test_Records to identify which faculty created each test

### Requirement 4: Test Closure Summary Email

**User Story:** As a faculty member, I want to receive a comprehensive summary when a test closes, so that I can review overall class performance and plan interventions.

#### Acceptance Criteria

1. WHEN a Test_Record status changes to "Completed", THE Test_Closure_Service SHALL trigger within 1 second
2. WHEN a Test_Record end date passes, THE Scheduled_Job SHALL check for tests to close every hour and trigger Test_Closure_Service for expired tests
3. WHEN Test_Closure_Service triggers, THE EduGraph_Backend SHALL query all Submission_Records for that test
4. THE EduGraph_Backend SHALL calculate class statistics: total submissions, average score, median score, pass rate (≥60%), and fail rate (<60%)
5. THE EduGraph_Backend SHALL compile a list of all At_Risk_Students for that test with their scores and submission dates
6. THE EduGraph_Backend SHALL send a webhook request to n8n_Webhook_Service with faculty email, test name, class statistics, and at-risk student list
7. WHEN n8n_Webhook_Service receives a closure summary webhook, THE Test_Closure_Service SHALL send a formatted summary email to faculty within 30 seconds
8. THE summary email SHALL include overall statistics section and at-risk students table
9. WHERE at-risk students exist, THE summary email SHALL include a recommendations section suggesting review topics based on weak topics from Submission_Records
10. THE EduGraph_Backend SHALL update Test_Record with field closureSummaryEmailSent set to true and closureSummaryEmailSentAt timestamp

### Requirement 5: n8n Webhook Integration

**User Story:** As a system administrator, I want the backend to integrate with n8n via webhooks, so that email sending is decoupled from the main application and can be configured independently.

#### Acceptance Criteria

1. THE EduGraph_Backend SHALL store n8n webhook URLs in environment variables: N8N_STUDENT_REPORT_WEBHOOK, N8N_FACULTY_DIGEST_WEBHOOK, N8N_TEST_CLOSURE_WEBHOOK
2. WHEN sending webhook requests, THE EduGraph_Backend SHALL use HTTP POST method with Content-Type application/json
3. THE EduGraph_Backend SHALL include authentication token in webhook requests using header X-N8N-Auth-Token from environment variable N8N_AUTH_TOKEN
4. WHEN webhook request fails with network error, THE EduGraph_Backend SHALL retry up to 3 times with exponential backoff (1s, 2s, 4s)
5. WHEN webhook request fails after all retries, THE EduGraph_Backend SHALL log error details and continue processing without blocking test submission
6. THE EduGraph_Backend SHALL set webhook request timeout to 10 seconds
7. THE webhook payload SHALL be valid JSON conforming to predefined schemas for each webhook type

### Requirement 6: Email Template Content

**User Story:** As a student or faculty member, I want to receive well-formatted, informative emails, so that I can quickly understand the information without confusion.

#### Acceptance Criteria

1. THE Student_Email_Service SHALL use an HTML email template with sections: greeting, score summary, detailed breakdown, topic performance, and closing
2. THE student email score summary SHALL display score as "X/Y (Z%)" format with color coding: green for ≥80%, yellow for 60-79%, red for <60%
3. THE student email topic performance SHALL display each topic with correct/total questions and percentage
4. THE Faculty_Digest_Service SHALL use an HTML email template with sections: greeting, summary count, at-risk students table, and action items
5. THE digest email SHALL sort at-risk students by score ascending (lowest scores first)
6. THE Test_Closure_Service SHALL use an HTML email template with sections: greeting, test overview, class statistics, at-risk students table, recommendations, and closing
7. THE closure summary SHALL include visual indicators: pass rate as percentage bar, average score with color coding
8. WHERE weak topics are identified across multiple at-risk students, THE closure summary SHALL highlight common weak topics in the recommendations section

### Requirement 7: Database Schema Extensions

**User Story:** As a developer, I want the database schema to support email tracking, so that the system can prevent duplicate emails and maintain audit trails.

#### Acceptance Criteria

1. THE Submission schema SHALL include fields: emailSent (boolean), emailSentAt (timestamp), emailError (string), isAtRisk (boolean), notifiedInDigest (boolean)
2. THE Test schema SHALL include fields: closureSummaryEmailSent (boolean), closureSummaryEmailSentAt (timestamp), closureSummaryEmailError (string)
3. WHEN a Submission_Record is created, THE emailSent field SHALL default to false and isAtRisk SHALL be calculated based on score
4. WHEN a Test_Record is created, THE closureSummaryEmailSent field SHALL default to false
5. THE EduGraph_Backend SHALL update emailSent to true and set emailSentAt timestamp after successful student email webhook
6. IF webhook fails, THE EduGraph_Backend SHALL store error message in emailError field
7. THE database indexes SHALL include: compound index on (isAtRisk, notifiedInDigest, submittedAt) for efficient digest queries

### Requirement 8: Scheduled Job Implementation

**User Story:** As a system administrator, I want the daily digest to run automatically, so that faculty receive consistent updates without manual intervention.

#### Acceptance Criteria

1. THE EduGraph_Backend SHALL implement a cron job using node-cron library or equivalent
2. THE cron job schedule SHALL be configurable via environment variable DAILY_DIGEST_CRON with default value "0 20 * * *" (8 PM daily)
3. WHEN the cron job executes, THE Faculty_Digest_Service SHALL process all subjects and faculty members
4. THE cron job SHALL log execution start time, number of at-risk students found, number of emails sent, and execution end time
5. IF cron job execution fails, THE EduGraph_Backend SHALL log error details and continue normal operation
6. THE cron job SHALL handle timezone configuration via environment variable TIMEZONE with default value "Asia/Kolkata"
7. THE EduGraph_Backend SHALL provide an API endpoint POST /api/admin/trigger-digest for manual digest triggering during testing

### Requirement 9: Error Handling and Resilience

**User Story:** As a system administrator, I want the email system to handle failures gracefully, so that test submissions are never blocked by email issues.

#### Acceptance Criteria

1. WHEN student email webhook fails, THE EduGraph_Backend SHALL complete test submission processing and return success to the student
2. THE EduGraph_Backend SHALL log all webhook failures with timestamp, webhook type, payload summary, and error message
3. WHERE webhook failures occur, THE EduGraph_Backend SHALL expose an API endpoint POST /api/admin/retry-failed-emails for manual retry
4. THE retry endpoint SHALL query Submission_Records where emailSent is false and submittedAt is within the past 7 days
5. WHEN n8n_Webhook_Service is unreachable, THE EduGraph_Backend SHALL continue processing without blocking user-facing operations
6. THE EduGraph_Backend SHALL implement circuit breaker pattern: after 10 consecutive webhook failures, pause webhook calls for 5 minutes
7. WHEN circuit breaker is open, THE EduGraph_Backend SHALL log "Circuit breaker open, skipping webhook" and queue emails for later retry

### Requirement 10: Configuration and Environment Variables

**User Story:** As a system administrator, I want all email settings to be configurable via environment variables, so that I can deploy to different environments without code changes.

#### Acceptance Criteria

1. THE EduGraph_Backend SHALL read configuration from environment variables with validation on startup
2. THE required environment variables SHALL include: N8N_STUDENT_REPORT_WEBHOOK, N8N_FACULTY_DIGEST_WEBHOOK, N8N_TEST_CLOSURE_WEBHOOK, N8N_AUTH_TOKEN
3. THE optional environment variables SHALL include: DAILY_DIGEST_CRON, TIMEZONE, WEBHOOK_TIMEOUT_MS, WEBHOOK_RETRY_ATTEMPTS, ENABLE_EMAIL_NOTIFICATIONS
4. WHEN ENABLE_EMAIL_NOTIFICATIONS is set to false, THE EduGraph_Backend SHALL skip all webhook calls and log "Email notifications disabled"
5. IF required environment variables are missing, THE EduGraph_Backend SHALL log warning and disable email features but continue startup
6. THE EduGraph_Backend SHALL validate webhook URLs are valid HTTPS URLs on startup
7. THE EduGraph_Backend SHALL provide endpoint GET /api/admin/email-config for viewing current configuration (excluding sensitive tokens)

### Requirement 11: n8n Workflow Configuration

**User Story:** As a system administrator, I want clear documentation for setting up n8n workflows, so that I can configure the email service correctly.

#### Acceptance Criteria

1. THE n8n_Webhook_Service SHALL expose three webhook endpoints: /webhook/student-report, /webhook/faculty-digest, /webhook/test-closure
2. WHEN n8n receives a webhook, THE n8n workflow SHALL validate the X-N8N-Auth-Token header matches configured token
3. IF authentication fails, THEN THE n8n workflow SHALL return HTTP 401 Unauthorized
4. THE n8n workflow SHALL parse the JSON payload and extract email recipient, subject, and body data
5. THE n8n workflow SHALL use an email node configured with SMTP settings or email service API credentials
6. WHEN email sending succeeds, THE n8n workflow SHALL return HTTP 200 with JSON body: {"success": true, "messageId": "<id>"}
7. WHEN email sending fails, THE n8n workflow SHALL return HTTP 500 with JSON body: {"success": false, "error": "<error message>"}
8. THE n8n workflow SHALL log all webhook calls and email sending attempts for debugging

### Requirement 12: Testing and Validation

**User Story:** As a developer, I want to test the email system without sending real emails, so that I can verify functionality during development.

#### Acceptance Criteria

1. WHERE environment variable EMAIL_TEST_MODE is set to true, THE EduGraph_Backend SHALL log email payloads instead of sending webhooks
2. THE EduGraph_Backend SHALL provide endpoint POST /api/admin/test-email with parameters: type (student/digest/closure), recipientEmail
3. WHEN test endpoint is called, THE EduGraph_Backend SHALL send a test webhook with sample data to n8n_Webhook_Service
4. THE test endpoint SHALL return the webhook response and timing information for debugging
5. THE EduGraph_Backend SHALL provide endpoint GET /api/admin/email-stats for viewing email sending statistics: total sent, failed, pending retry
6. THE email stats SHALL include breakdown by email type and time-based aggregations (last hour, last day, last week)

