# n8n Workflow Test Data

This folder contains mock JSON payloads for testing your n8n email workflows.

## How to Use These Files

### Method 1: Manual Testing in n8n UI

1. **Open your n8n workflow** (e.g., "EduGraph - Student Report")
2. **Click on the Webhook node**
3. **Click "Execute Node"** or use the "Test" button
4. **Paste the JSON content** from one of the files below
5. **Click "Execute"** to see the email generated

### Method 2: Using curl (Command Line)

Replace `YOUR_N8N_URL` and `YOUR_TOKEN` with your actual values:

```bash
# Test Student Report (Passing)
curl -X POST http://localhost:5678/webhook/student-report \
  -H "Content-Type: application/json" \
  -H "X-N8N-Auth-Token: YOUR_TOKEN" \
  -d @student-report-mock.json

# Test Student Report (Failing)
curl -X POST http://localhost:5678/webhook/student-report \
  -H "Content-Type: application/json" \
  -H "X-N8N-Auth-Token: YOUR_TOKEN" \
  -d @student-report-failing.json

# Test Student Report (Excellent)
curl -X POST http://localhost:5678/webhook/student-report \
  -H "Content-Type: application/json" \
  -H "X-N8N-Auth-Token: YOUR_TOKEN" \
  -d @student-report-excellent.json

# Test Faculty Digest
curl -X POST http://localhost:5678/webhook/faculty-digest \
  -H "Content-Type: application/json" \
  -H "X-N8N-Auth-Token: YOUR_TOKEN" \
  -d @faculty-digest-mock.json

# Test Test Closure
curl -X POST http://localhost:5678/webhook/test-closure \
  -H "Content-Type: application/json" \
  -H "X-N8N-Auth-Token: YOUR_TOKEN" \
  -d @test-closure-mock.json
```

### Method 3: Using Postman

1. **Create a new POST request**
2. **Set URL**: `http://localhost:5678/webhook/student-report`
3. **Add Header**: 
   - Key: `X-N8N-Auth-Token`
   - Value: `YOUR_TOKEN`
4. **Set Body**: 
   - Type: `raw`
   - Format: `JSON`
   - Paste content from one of the JSON files
5. **Click Send**

## Test Files

### 1. Student Report - Passing (70%)
**File**: `student-report-mock.json`
- Student: John Doe
- Score: 7/10 (70%)
- Status: Passing (Yellow)
- Use case: Test normal passing grade email

### 2. Student Report - Failing (40%)
**File**: `student-report-failing.json`
- Student: Alice Johnson
- Score: 4/10 (40%)
- Status: At-Risk (Red)
- Use case: Test failing grade email with encouragement

### 3. Student Report - Excellent (90%)
**File**: `student-report-excellent.json`
- Student: Emma Wilson
- Score: 9/10 (90%)
- Status: Excellent (Green)
- Use case: Test high-performing student email

### 4. Faculty Digest
**File**: `faculty-digest-mock.json`
- Faculty: Dr. Smith
- At-Risk Students: 5
- Use case: Test daily digest with multiple struggling students

### 5. Test Closure Summary
**File**: `test-closure-mock.json`
- Test: Data Structures Final Exam
- Total Submissions: 45
- Pass Rate: 82.2%
- At-Risk Students: 8
- Use case: Test comprehensive test closure report

## Expected Email Outputs

### Student Report Email
- **Subject**: "Your Test Results: [Test Name]"
- **Color-coded score box**: Green (≥80%), Yellow (60-79%), Red (<60%)
- **Topic breakdown**: List of topics with performance
- **Personalized message**: Based on performance level

### Faculty Digest Email
- **Subject**: "Daily Digest: X Students Need Attention"
- **Summary**: Total at-risk count
- **Table**: Students sorted by lowest score first
- **Action items**: Suggested interventions

### Test Closure Email
- **Subject**: "Test Closed: [Test Name] - Summary Report"
- **Statistics**: Average, median, pass rate
- **Score distribution**: Breakdown by ranges
- **At-risk students table**: With weak topics
- **Recommendations**: Based on common weak topics

## Troubleshooting

### Email Not Sending
- Check Gmail/SMTP credentials in n8n
- Verify email addresses are valid
- Check spam folder

### Workflow Errors
- Verify JSON is valid (use JSONLint.com)
- Check authentication token matches
- Look at n8n execution logs

### Color Coding Not Working
- Ensure HTML email is enabled in Gmail node
- Check email client supports HTML
- Test in different email clients

## Tips

1. **Start with student-report-mock.json** - It's the simplest
2. **Check n8n execution logs** - They show detailed errors
3. **Test each workflow separately** - Don't test all at once
4. **Use your own email** - Replace email addresses with yours for testing
5. **Verify auth token** - Make sure it matches in both n8n and .env

## Next Steps

Once all workflows are tested and working:
1. ✅ Share webhook URLs with backend team
2. ✅ Share authentication token
3. ✅ Backend team will integrate these webhooks
4. ✅ System will automatically send emails on real events

## Questions?

If you encounter issues:
- Check n8n documentation: https://docs.n8n.io
- Review workflow execution logs
- Test with simpler JSON first
- Verify all nodes are connected properly
