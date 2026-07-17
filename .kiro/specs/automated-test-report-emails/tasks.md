# Implementation Plan: Automated Test Report Email System

## Overview

This implementation plan breaks down the Automated Test Report Email System into discrete backend coding tasks. The system integrates n8n webhooks for email delivery, extends database schemas for email tracking, implements scheduled jobs for daily digests, and provides admin endpoints for monitoring and manual operations.

The implementation follows a phased approach: core infrastructure first, then student emails, daily digests, test closure summaries, admin tools, and finally testing. Each task builds incrementally and includes validation checkpoints.

## Tasks

- [ ] 1. Set up core email infrastructure and configuration
  - [ ] 1.1 Create email configuration module with environment variable validation
    - Create `backend/config/emailConfig.js`
    - Implement `validateEmailConfig()` function to check required environment variables
    - Export `emailConfig` object with webhooks, authToken, cron schedule, timezone, timeout, retries, and testMode
    - Validate webhook URLs are HTTPS on startup
    - Log warnings if configuration is incomplete and disable email features gracefully
    - _Requirements: 5.1, 5.2, 5.6, 10.1, 10.2, 10.3, 10.5, 10.6_

  - [ ] 1.2 Implement webhook client with retry logic and circuit breaker
    - Create `backend/services/webhookClient.js`
    - Implement `WebhookClient` class with `sendWebhook(url, payload, options)` method
    - Add exponential backoff retry logic (1s, 2s, 4s delays)
    - Implement circuit breaker pattern with configurable threshold and timeout
    - Include authentication header `X-N8N-Auth-Token` in all requests
    - Set request timeout to 10 seconds (configurable)
    - Return structured response: `{success: boolean, data?: any, error?: string}`
    - _Requirements: 5.3, 5.4, 5.5, 5.6, 9.6_

  - [ ]* 1.3 Write unit tests for webhook client
    - Test successful webhook call
    - Test retry logic with mocked failures
    - Test circuit breaker state transitions
    - Test timeout handling
    - Test authentication header inclusion
    - _Requirements: 5.4, 9.6_

- [ ] 2. Extend database schemas for email tracking
  - [ ] 2.1 Add email tracking fields to Submission schema
    - Open `backend/models/Submission.js`
    - Add fields: `emailSent` (boolean, default false), `emailSentAt` (Date), `emailError` (String)
    - Add fields: `isAtRisk` (boolean, default false), `notifiedInDigest` (boolean, default false), `flaggedAt` (Date)
    - Create compound index: `{isAtRisk: 1, notifiedInDigest: 1, submittedAt: -1}`
    - Create index: `{emailSent: 1, submittedAt: -1}` for retry queries
    - _Requirements: 2.2, 7.1, 7.3, 7.5, 7.6, 7.7_

  - [ ] 2.2 Add email tracking fields to Test schema
    - Open `backend/models/Test.js`
    - Add fields: `closureSummaryEmailSent` (boolean, default false), `closureSummaryEmailSentAt` (Date), `closureSummaryEmailError` (String)
    - _Requirements: 7.2, 7.4, 4.10_

  - [ ]* 2.3 Write unit tests for schema extensions
    - Test default values for new fields
    - Test index creation
    - Test field validation
    - _Requirements: 7.1, 7.2_

- [ ] 3. Implement email service with payload construction
  - [ ] 3.1 Create email service with student report functionality
    - Create `backend/services/emailService.js`
    - Implement `EmailService` class
    - Implement `sendStudentReport(submission, student, test)` method
    - Construct student report payload with: type, timestamp, student info, test info, performance metrics, topic breakdown
    - Calculate percentage: `(score / totalQuestions) * 100`
    - Include topic-wise breakdown from submission data
    - Call webhook client with student report URL
    - Update submission document: set `emailSent`, `emailSentAt`, or `emailError`
    - Handle test mode: log payload instead of sending if `EMAIL_TEST_MODE=true`
    - _Requirements: 1.2, 1.3, 1.8, 5.7, 12.1_

  - [ ] 3.2 Implement faculty digest functionality in email service
    - Add `sendFacultyDigest(faculty, atRiskSubmissions)` method to `EmailService`
    - Construct faculty digest payload with: type, timestamp, faculty info, summary count, date range, at-risk students array
    - Include student name, email, test name, score, percentage, submission date for each at-risk student
    - Call webhook client with faculty digest URL
    - Return structured response with success status
    - _Requirements: 3.4, 3.6, 6.4, 6.5_

  - [ ] 3.3 Implement test closure summary functionality in email service
    - Add `sendTestClosureSummary(test, faculty, statistics, atRiskStudents)` method to `EmailService`
    - Construct test closure payload with: type, timestamp, faculty info, test info, statistics, at-risk students, recommendations
    - Include statistics: totalSubmissions, averageScore, medianScore, passRate, failRate, scoreDistribution
    - Calculate score distribution buckets: 0-20, 21-40, 41-60, 61-80, 81-100
    - Identify common weak topics from at-risk students' topic performance
    - Generate suggested actions based on weak topics
    - Call webhook client with test closure URL
    - Update test document: set `closureSummaryEmailSent`, `closureSummaryEmailSentAt`, or `closureSummaryEmailError`
    - _Requirements: 4.4, 4.6, 4.8, 4.9, 4.10, 6.6, 6.7, 6.8_

  - [ ]* 3.4 Write unit tests for email service
    - Test student report payload construction
    - Test faculty digest payload construction
    - Test test closure payload construction
    - Test error handling for missing data
    - Test test mode behavior
    - Mock webhook client responses
    - _Requirements: 1.3, 3.4, 4.6_

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Integrate student email into submission controller
  - [ ] 5.1 Modify submission controller to calculate at-risk status and trigger student email
    - Open `backend/controllers/submissionController.js`
    - After saving submission, calculate at-risk status: `(score / totalQuestions) < 0.6`
    - Set `submission.isAtRisk` based on calculation
    - Set `submission.flaggedAt` to current timestamp if at-risk
    - Call `emailService.sendStudentReport(submission, student, test)` asynchronously (non-blocking)
    - Use `.catch()` to handle email errors without blocking submission response
    - Log email success or failure
    - Return submission success response immediately (don't wait for email)
    - _Requirements: 1.1, 1.2, 2.1, 2.3, 9.1, 9.2_

  - [ ]* 5.2 Write integration tests for submission with email
    - Test submission saves successfully even if email fails
    - Test at-risk status calculation
    - Test email webhook called with correct payload
    - Test email status updated in database
    - Mock email service to simulate success and failure
    - _Requirements: 1.1, 2.1, 9.1_

- [ ] 6. Implement scheduled job for daily digest
  - [ ] 6.1 Create daily digest cron job
    - Create `backend/jobs/dailyDigestJob.js`
    - Import `node-cron` library (add to package.json if needed)
    - Implement `startDailyDigestJob()` function
    - Configure cron schedule from `emailConfig.cron` (default: "0 20 * * *")
    - Set timezone from `emailConfig.timezone` (default: "Asia/Kolkata")
    - Log job start time and execution details
    - _Requirements: 3.1, 8.1, 8.2, 8.6_

  - [ ] 6.2 Implement digest query and processing logic
    - In daily digest job, query submissions: `{isAtRisk: true, notifiedInDigest: false, submittedAt: {$gte: 24 hours ago}}`
    - If no at-risk students found, log "No at-risk students today" and exit
    - Group submissions by faculty (via test creator field)
    - For each faculty, collect their at-risk submissions
    - Populate student and test details for each submission
    - Call `emailService.sendFacultyDigest(faculty, atRiskSubmissions)` for each faculty
    - After successful email, update submissions: set `notifiedInDigest: true`
    - Log execution summary: number of at-risk students, number of emails sent, execution time
    - _Requirements: 3.2, 3.3, 3.4, 3.7, 3.8, 8.3, 8.4_

  - [ ] 6.3 Add manual trigger endpoint for testing
    - Implement `triggerDigestManually()` function in digest job
    - Create admin endpoint `POST /api/admin/trigger-digest`
    - Call `triggerDigestManually()` from endpoint
    - Return execution results: faculty count, at-risk count, emails sent
    - Add authentication middleware to admin endpoint
    - _Requirements: 8.7_

  - [ ] 6.4 Integrate digest job into server startup
    - Open `backend/server.js`
    - Import `startDailyDigestJob` from digest job module
    - Call `startDailyDigestJob()` after server starts
    - Log "Daily digest job started" with schedule details
    - _Requirements: 8.1, 8.2_

  - [ ]* 6.5 Write integration tests for daily digest
    - Create multiple at-risk submissions
    - Trigger digest manually
    - Verify correct faculty receives digest
    - Verify `notifiedInDigest` flag updated
    - Verify no duplicate emails on re-run
    - _Requirements: 3.2, 3.7, 8.3_

- [ ] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement test closure detection and summary
  - [ ] 8.1 Add test closure detection to scheduled job
    - In `backend/jobs/dailyDigestJob.js`, add `checkExpiredTests()` function
    - Query tests: `{endDate: {$lte: now}, closureSummaryEmailSent: false}`
    - For each expired test, trigger test closure summary
    - Run this check hourly (separate cron schedule or within daily job)
    - _Requirements: 4.2_

  - [ ] 8.2 Implement test closure statistics calculation
    - Create helper function `calculateTestStatistics(submissions)` in email service
    - Calculate: total submissions, average score, median score
    - Calculate pass rate: `(submissions with score >= 60%) / total * 100`
    - Calculate fail rate: `100 - pass rate`
    - Calculate score distribution: count submissions in each bucket (0-20, 21-40, 41-60, 61-80, 81-100)
    - Return statistics object
    - _Requirements: 4.4_

  - [ ] 8.3 Implement weak topic identification
    - Create helper function `identifyWeakTopics(atRiskSubmissions)` in email service
    - Extract topic performance from each at-risk submission
    - Count frequency of topics with low performance (<60%)
    - Return top 3-5 common weak topics
    - Generate suggested actions: "Schedule review session on [topic]"
    - _Requirements: 4.9, 6.8_

  - [ ] 8.4 Trigger test closure summary on test completion
    - Open `backend/controllers/studentTestController.js` or relevant test controller
    - When test status changes to "Completed" or end date passes, trigger closure
    - Query all submissions for the test
    - Calculate statistics using `calculateTestStatistics()`
    - Filter at-risk students from submissions
    - Identify weak topics using `identifyWeakTopics()`
    - Call `emailService.sendTestClosureSummary(test, faculty, statistics, atRiskStudents)`
    - Update test: set `closureSummaryEmailSent: true`, `closureSummaryEmailSentAt: now`
    - _Requirements: 4.1, 4.3, 4.5, 4.6, 4.10_

  - [ ]* 8.5 Write integration tests for test closure
    - Create test with multiple submissions
    - Mark test as completed
    - Verify closure summary webhook called
    - Verify statistics calculated correctly
    - Verify `closureSummaryEmailSent` flag set
    - _Requirements: 4.1, 4.4, 4.10_

- [ ] 9. Implement admin API endpoints for monitoring and management
  - [ ] 9.1 Create admin routes file
    - Create `backend/routes/adminRoutes.js`
    - Import email service and digest job functions
    - Set up Express router
    - Add authentication middleware to all routes
    - _Requirements: 10.7_

  - [ ] 9.2 Implement retry failed emails endpoint
    - Add `POST /api/admin/retry-failed-emails` endpoint
    - Accept body parameters: `days` (number), `emailType` (optional string)
    - Query submissions: `{emailSent: false, submittedAt: {$gte: days ago}}`
    - Filter by email type if provided
    - For each failed submission, retry `emailService.sendStudentReport()`
    - Track attempted, succeeded, failed counts
    - Return summary: `{attempted: number, succeeded: number, failed: number}`
    - _Requirements: 9.3, 9.4_

  - [ ] 9.3 Implement email statistics endpoint
    - Add `GET /api/admin/email-stats` endpoint
    - Accept query parameter: `timeframe` ('hour', 'day', 'week')
    - Query submissions and tests for email status within timeframe
    - Aggregate: total sent, total failed, breakdown by type (student, digest, closure)
    - Include recent failures with error messages
    - Return statistics object
    - _Requirements: 12.5, 12.6_

  - [ ] 9.4 Implement email configuration view endpoint
    - Add `GET /api/admin/email-config` endpoint
    - Return current configuration: webhook URLs (masked), enabled status, cron schedule, timezone
    - Exclude sensitive tokens from response
    - _Requirements: 10.7_

  - [ ] 9.5 Implement test email endpoint
    - Add `POST /api/admin/test-email` endpoint
    - Accept body parameters: `type` ('student', 'digest', 'closure'), `recipientEmail`
    - Generate sample data for the specified email type
    - Call appropriate email service method with sample data
    - Return webhook response and timing information
    - _Requirements: 12.2, 12.3, 12.4_

  - [ ] 9.6 Implement email health check endpoint
    - Add `GET /api/admin/email-health` endpoint
    - Return: enabled status, circuit breaker state, last digest run time, recent failures count, webhooks configured status
    - _Requirements: 9.5_

  - [ ] 9.7 Register admin routes in server
    - Open `backend/server.js`
    - Import admin routes
    - Register routes: `app.use('/api/admin', adminRoutes)`
    - _Requirements: 10.7_

  - [ ]* 9.8 Write integration tests for admin endpoints
    - Test retry failed emails endpoint
    - Test email statistics endpoint
    - Test email configuration endpoint
    - Test test email endpoint
    - Test authentication on admin routes
    - _Requirements: 9.3, 12.2, 12.5_

- [ ] 10. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Add environment variables and update documentation
  - [ ] 11.1 Update .env file with email configuration variables
    - Open `backend/.env`
    - Add required variables: `N8N_STUDENT_REPORT_WEBHOOK`, `N8N_FACULTY_DIGEST_WEBHOOK`, `N8N_TEST_CLOSURE_WEBHOOK`, `N8N_AUTH_TOKEN`
    - Add optional variables: `DAILY_DIGEST_CRON`, `TIMEZONE`, `WEBHOOK_TIMEOUT_MS`, `WEBHOOK_RETRY_ATTEMPTS`, `ENABLE_EMAIL_NOTIFICATIONS`, `EMAIL_TEST_MODE`
    - Add comments explaining each variable
    - _Requirements: 10.1, 10.2, 10.3_

  - [ ] 11.2 Add dependencies to package.json
    - Open `backend/package.json`
    - Add `node-cron` dependency if not present
    - Verify `axios` is already included (for webhook client)
    - Run `npm install` to install new dependencies
    - _Requirements: 8.1_

  - [ ] 11.3 Create README section for email system setup
    - Create or update `backend/README.md`
    - Document environment variables and their purposes
    - Provide example n8n webhook setup instructions
    - Document admin API endpoints with example curl commands
    - Include troubleshooting section for common issues
    - _Requirements: 11.1, 11.2, 11.8_

- [ ] 12. Final integration and validation
  - [ ] 12.1 Test complete student email flow end-to-end
    - Submit a test through the API
    - Verify submission saved to database
    - Verify at-risk status calculated correctly
    - Verify webhook called (check logs or use test mode)
    - Verify email status updated in database
    - Test with both passing and failing scores
    - _Requirements: 1.1, 1.2, 1.3, 2.1_

  - [ ] 12.2 Test complete daily digest flow end-to-end
    - Create multiple at-risk submissions
    - Trigger digest manually via admin endpoint
    - Verify digest webhook called with correct payload
    - Verify `notifiedInDigest` flags updated
    - Verify no duplicate emails on second trigger
    - _Requirements: 3.1, 3.2, 3.7_

  - [ ] 12.3 Test complete test closure flow end-to-end
    - Create test with multiple submissions
    - Mark test as completed or wait for end date
    - Verify closure summary webhook called
    - Verify statistics calculated correctly
    - Verify `closureSummaryEmailSent` flag set
    - _Requirements: 4.1, 4.4, 4.10_

  - [ ] 12.4 Test error handling and resilience
    - Simulate webhook failures (invalid URL or network error)
    - Verify submission still succeeds
    - Verify errors logged correctly
    - Test retry endpoint to recover failed emails
    - Test circuit breaker activation after multiple failures
    - _Requirements: 9.1, 9.2, 9.3, 9.6_

  - [ ] 12.5 Verify configuration validation
    - Start server with missing environment variables
    - Verify warnings logged
    - Verify email features disabled gracefully
    - Start server with invalid webhook URLs
    - Verify validation errors logged
    - _Requirements: 10.5, 10.6_

- [ ] 13. Final checkpoint - Ensure all tests pass and system is ready for deployment
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional testing tasks and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- The implementation assumes n8n workflows will be configured separately by the user
- Email sending is always asynchronous and non-blocking to ensure test submissions are never delayed
- Circuit breaker pattern prevents webhook flooding during n8n outages
- All admin endpoints require authentication (existing auth middleware)
- Test mode (`EMAIL_TEST_MODE=true`) allows testing without sending real webhooks
- The system gracefully degrades if email configuration is incomplete
