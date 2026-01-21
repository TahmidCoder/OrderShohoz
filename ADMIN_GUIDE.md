# Admin Panel Quick Guide

## Accessing the Admin Panel

Navigate to: `/admin`

**Security:** In production, you'll need to set the `ADMIN_SECRET` environment variable and pass it as a Bearer token in API requests.

## Admin Panel Features

### 📊 Overview Tab

**What you see:**
- Total Users, Forms, Orders, Pro Users (stat cards)
- Top Performing Forms (ranked by orders)
- Plan Distribution (Free vs Pro users)
- Average Orders per User

**Use this to:**
- Get a quick snapshot of platform health
- Identify most successful forms
- Track Pro adoption rate

---

### 👥 Users Tab

**What you see:**
- Complete user list with search functionality
- For each user:
  - Name, Email
  - Current Plan (Free/Pro badge)
  - Forms count (X of Y based on plan limit)
  - Total orders (with monthly limit for Free users)
  - Coupon used (if any)
  - Upgrade/Downgrade buttons
  - Expand button to see user's forms

**Actions you can take:**
1. **Search Users:** Type name, email, or coupon code
2. **Upgrade to Pro:** Click "⬆ Upgrade" button
   - Sets plan to Pro
   - Grants 30 days access
   - Re-enables all forms
   - Removes order limits
3. **Downgrade to Free:** Click "⬇ Downgrade" button
   - Reverts to Free plan
   - Applies 50 orders/month limit
   - Limits to 2 forms
   - Hides analytics from user
4. **View User Details:** Click expand (⌄) to see:
   - All forms created by user
   - Views and orders per form

---

### ⚡ Upgrade Requests Tab

**What you see:**
- All upgrade requests with status filters
- For each request:
  - User name and email
  - Status badge (Pending/Approved/Rejected)
  - Payment details:
    - Phone number
    - Transaction ID (trxId)
    - Reference code (refCode)
    - Coupon code (if provided)
  - Request timestamp

**Filters:**
- **All:** Show everything
- **Pending:** Requests awaiting your action
- **Approved:** Successfully upgraded users
- **Rejected:** Declined requests

**Actions you can take:**
1. **Approve Request:**
   - Click "✓ Approve" button
   - User immediately becomes Pro
   - Coupon is validated and applied (if valid)
   - Coupon usage count incremented
   - User gets 30 days Pro access
   
2. **Reject Request:**
   - Click "✗ Reject" button
   - User stays on Free plan
   - Can add admin note (optional)

**Important Notes:**
- Coupons are NOT validated when user submits request
- You validate the coupon during approval
- If coupon is invalid/expired, it won't be applied but user still gets Pro
- Only pending requests show action buttons

---

## Common Admin Tasks

### Task 1: Approve an Upgrade Request
1. Go to **Upgrade Requests** tab
2. Click **Pending** filter
3. Review payment details (trxId, phone, etc.)
4. Verify payment received externally
5. Check if coupon code is valid (if provided)
6. Click **✓ Approve**
7. User is now Pro!

### Task 2: Cancel a Pro Subscription
1. Go to **Users** tab
2. Search for the user
3. Click **⬇ Downgrade** button
4. Confirm the action
5. User reverts to Free plan immediately

### Task 3: Manually Upgrade a User (without request)
1. Go to **Users** tab
2. Find the user (they should be on Free plan)
3. Click **⬆ Upgrade** button
4. User becomes Pro immediately

### Task 4: Find Users Using a Specific Coupon
1. Go to **Users** tab
2. Type coupon code in search box
3. All users who used that coupon will appear

### Task 5: Check Platform Statistics
1. Go to **Overview** tab
2. View:
   - Total users and Pro adoption
   - Most popular forms
   - Average engagement metrics

---

## Plan Limits Reference

### Free Plan
- **Max Forms:** 2
- **Max Orders:** 50 per month
- **Analytics:** Hidden (but tracked internally)
- **Customer Insights:** Hidden
- **Features:** Basic dashboard, PDF invoices (with OrderLink branding)

### Pro Plan
- **Max Forms:** Unlimited
- **Max Orders:** Unlimited
- **Analytics:** Full visibility (views, clicks)
- **Customer Insights:** Unique customers count
- **Features:** Custom branding, stock management, advanced analytics, priority support

---

## Troubleshooting

### User says they can't submit upgrade request
**Possible causes:**
1. They already have a pending request → Check Upgrade Requests tab
2. They're already Pro → Check Users tab

### User upgraded but analytics still hidden
**Solution:** User needs to refresh their dashboard. Analytics data from Free period will become visible.

### Coupon not working during upgrade
**This is expected!** Coupons are not validated when user submits request. You validate during approval.

### User wants refund after Pro upgrade
1. Go to Users tab
2. Click Downgrade button
3. Process refund externally
4. User reverts to Free plan

---

## API Endpoints (for developers)

### Get Admin Stats
```
GET /api/admin/stats
```

### Update User Plan
```
POST /api/admin/update-user
Body: { userId, plan: 'free' | 'pro' }
```

### Get Upgrade Requests
```
GET /api/admin/upgrade-requests?status=pending
```

### Process Upgrade Request
```
POST /api/admin/upgrade-requests
Body: { requestId, action: 'approve' | 'reject', adminNote }
```

---

## Best Practices

1. **Always verify payment** before approving upgrade requests
2. **Check transaction IDs** match your payment gateway records
3. **Review coupon codes** - invalid coupons won't break the system but won't give discount
4. **Monitor pending requests** daily to ensure quick turnaround
5. **Use search** to quickly find users by name, email, or coupon
6. **Expand user rows** to see their form performance before making decisions

---

## Support

For technical issues or questions about the admin panel, contact the development team.

