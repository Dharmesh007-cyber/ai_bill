# Feature Verification Guide

## Current Status ✅

All services are running with the new **NVIDIA Nemotron Nano 12B V2 VL** model:

```
OCR_MODEL=nvidia/nemotron-nano-12b-v2-vl:free
LLM_MODEL=nvidia/nemotron-nano-12b-v2-vl:free
```

### Services Running
- ✅ Backend (Port 8000)
- ✅ Streamlit Frontend (Port 8501)
- ✅ Celery Worker
- ✅ PostgreSQL Database
- ✅ Redis Cache

---

## How to Test All Features

### Step 1: Login/Register

1. Go to http://localhost:8501
2. Register a new account or login with existing credentials
3. You should see the dashboard after successful login

**Expected Logs:**
```
INFO - Registration attempt for email: your@email.com
INFO - User registered successfully: your@email.com
INFO - Login attempt for email: your@email.com
INFO - User logged in successfully: your@email.com
```

---

### Step 2: Upload Bill (Main Feature)

1. Navigate to "Upload Bill" section
2. Select a medical bill file (PDF or image)
3. Click "Upload" button
4. Wait for processing (spinner will show)

**Expected Flow:**
```
POST /bill/upload
↓
1. Save file to storage
↓
2. Extract text locally (if PDF) OR use NVIDIA OCR (if image)
↓
3. Parse bill with LLM
↓
4. Detect fraud patterns
↓
5. Save results to database
↓
6. Return full analysis
```

**Expected Logs:**
```
INFO - Bill upload request by user=your@email.com - file=bill.pdf
INFO - Bill uploaded successfully - bill_id=1, file=bill.pdf
INFO - OCR service called for bill_id=1
INFO - Extracted XXXX characters from bill
INFO - Parsing bill text for bill_id=1
INFO - Found XX line items in bill
INFO - Fraud detection completed for bill_id=1 - found X flags
INFO - Bill processed inline - bill_id=1
```

**Success Indicators:**
- ✅ Green success message appears
- ✅ Parsed bill information displayed (amount, date, hospital)
- ✅ Items list shown
- ✅ Fraud flags displayed (if any found)
- ✅ Bill ID saved for later operations

---

### Step 3: View Analysis

After uploading a bill:

1. Go to "Bill Operations" section
2. Select the bill you just uploaded
3. Click "View Analysis" button

**Expected Flow:**
```
GET /analysis/{bill_id}
↓
1. Fetch bill with parsed data
↓
2. Return structured analysis
```

**Expected Logs:**
```
INFO - Analysis request for bill_id=1 by user=your@email.com
INFO - Analysis retrieved successfully for bill_id=1 - found X fraud flags
```

**Success Indicators:**
- ✅ Analysis dialog opens
- ✅ Shows all parsed bill items
- ✅ Displays total amount
- ✅ Shows hospital/doctor info
- ✅ Lists all fraud flags detected

---

### Step 4: View Fraud Flags

From Bill Operations:

1. Select a bill
2. Click "🚨 View Fraud Flags" button

**Expected Flow:**
```
GET /fraud/{bill_id}
↓
1. Query fraud flags for bill
↓
2. Return list of flags
```

**Expected Logs:**
```
INFO - Fraud flags retrieval request for bill_id=1 by user=your@email.com
INFO - Fraud flags retrieved successfully for bill_id=1 - X flags found
```

**Success Indicators:**
- ✅ Fraud flags dialog opens
- ✅ Each flag shows:
  - Rule name (e.g., "duplicate", "high_price")
  - Detailed explanation
  - Which items are affected

---

### Step 5: Generate Dispute Letter

From Bill Operations:

1. Select a bill with fraud flags
2. Click "📝 Generate Dispute Letter" button

**Expected Flow:**
```
POST /dispute/{bill_id}
↓
1. Fetch bill + fraud flags
↓
2. Call LLM to generate dispute letter
↓
3. Return formatted letter
```

**Expected Logs:**
```
INFO - Dispute creation request for bill_id=1 by user=your@email.com
INFO - Generated dispute letter for bill_id=1
INFO - Dispute letter created successfully for bill_id=1
```

**Success Indicators:**
- ✅ Dispute letter dialog opens
- ✅ Shows professional dispute letter in Markdown format
- ✅ Includes:
  - Your patient information
  - Bill date and provider
  - Specific disputed items
  - Requested correction/refund amount
  - Formal language citing overbilling issues

---

### Step 6: View Analytics

Navigate to "Analytics" section:

#### Disease Analytics
1. Click "Disease Analytics"
2. See breakdown of diseases across your bills

**Expected Logs:**
```
INFO - Disease analytics request by user=your@email.com
INFO - Disease analytics retrieved successfully - XX results
```

#### Doctor Analytics
1. Click "Doctor Analytics"  
2. See breakdown of doctors/hospitals visited

**Expected Logs:**
```
INFO - Doctor analytics request by user=your@email.com
INFO - Doctor analytics retrieved successfully - XX results
```

---

## Common Issues & Solutions

### Issue 1: "Bill not found" Error

**Symptoms:**
```
WARNING - Bill not found - bill_id=1 for user=sd@gmail.com
```

**Causes:**
- No bills uploaded yet
- Database was reset
- Wrong bill_id selected

**Solution:**
1. Upload a bill first (see Step 2)
2. Refresh the page to see updated bill list
3. Ensure you're selecting an existing bill ID

---

### Issue 2: "Analysis not found" Error

**Symptoms:**
```
WARNING - Analysis not found - bill_id=1 for user=sd@gmail.com
```

**Cause:** Bill exists but hasn't been processed yet

**Solution:**
1. Wait for upload processing to complete
2. Check logs for "Bill processed inline" message
3. Try again after processing finishes

---

### Issue 3: OCR Service Failed

**Symptoms:**
```
ERROR - OCR failed bill_id=1: <error message>
```

**Possible Causes:**
- Model unavailable on OpenRouter
- API key invalid
- Network connectivity

**Solution:**
1. Verify `.env` has correct API key
2. Check if model is available on OpenRouter
3. Try uploading a PDF instead (uses local text extraction)
4. Check backend logs for detailed error

**Current Model:** `nvidia/nemotron-nano-12b-v2-vl:free`

---

### Issue 4: Parsing Failed

**Symptoms:**
```
ERROR - Parse failed bill_id=1: Invalid JSON structure
```

**Cause:** LLM returned non-JSON response

**Solution:**
1. Ensure bill text is clear and readable
2. Use PDF format when possible
3. Check that extracted text contains actual bill items
4. Verify LLM model is working correctly

---

## Testing Checklist

Use this checklist to verify all features work:

### Authentication
- [ ] User registration works
- [ ] User login works
- [ ] JWT token is saved
- [ ] Logout works

### Bill Upload
- [ ] File selection works
- [ ] Upload button clickable
- [ ] Spinner appears during processing
- [ ] Parsed results display correctly
- [ ] Bill ID is saved for operations

### Bill Analysis
- [ ] View Analysis button works
- [ ] Parsed items display correctly
- [ ] Total amount shown
- [ ] Hospital/doctor info visible
- [ ] Fraud flags listed

### Fraud Detection
- [ ] View Fraud Flags button works
- [ ] Flags show rule names
- [ ] Flags show detailed explanations
- [ ] Multiple flags handled correctly

### Dispute Generation
- [ ] Generate Dispute Letter button works
- [ ] Letter displays as Markdown
- [ ] Letter includes all required sections
- [ ] Formatting is professional

### Analytics
- [ ] Disease analytics loads data
- [ ] Doctor analytics loads data
- [ ] Charts/graphs display correctly
- [ ] Data matches uploaded bills

---

## Expected End-to-End Workflow

```
User Journey:
1. Register/Login → Dashboard
2. Upload medical bill → Processing spinner
3. See parsed results → Amount, items, hospital
4. Review fraud flags → Warnings if detected
5. Generate dispute letter → Professional formatted letter
6. View analytics → Disease/doctor breakdowns
```

**Total Processing Time:** ~10-30 seconds per bill (depending on file size and model speed)

---

## Log Files Reference

### View Live Logs
```bash
docker-compose logs -f backend
```

### View Latest Upload Attempts
```bash
docker exec project-backend-1 tail -f logs/checkmybill_*.log
```

### Check for Errors
```bash
docker-compose logs backend | Select-String -Pattern "ERROR\|WARNING" -Context 2
```

---

## Success Metrics

✅ **System Working If:**
- Login succeeds and token is saved
- Bill uploads process without errors
- Parsed data displays immediately
- Fraud flags appear when detected
- Dispute letters generate properly
- Analytics load your bill data

❌ **Something's Wrong If:**
- "Bill not found" errors before uploading
- "Analysis not found" after upload
- OCR service failed errors persist
- Upload spinner never completes
- Empty analytics with bills uploaded

---

## Next Steps After Testing

If all features work:
1. ✅ Upload multiple bills to build history
2. ✅ Test with different file formats (PDF, JPG, PNG)
3. ✅ Verify fraud detection accuracy
4. ✅ Use dispute letters for real disputes
5. ✅ Monitor analytics for spending patterns

If issues persist:
1. Check backend logs for specific errors
2. Verify `.env` configuration is correct
3. Ensure all Docker containers are running
4. Test with a simple PDF bill first
5. Share error logs for debugging

---

## Contact & Support

For issues or questions:
- Check logs at: `logs/checkmybill_YYYYMMDD_HHMMSS.log`
- View container status: `docker ps`
- Restart services: `docker-compose restart`

**All features should now be working properly!** 🎉
