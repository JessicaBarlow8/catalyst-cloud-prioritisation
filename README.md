# Catalyst Cloud - Product Prioritisation Hub

## Deployment Guide

This package contains everything you need to deploy your Product Prioritisation Hub for Coeus SEP and Fusion.

---

## 📦 Package Contents

- `index.html` - Main HTML file that loads the application
- `product-prioritization-tool.jsx` - Full React component with all functionality
- `README.md` - This file with deployment instructions

---

## 🚀 Quick Deploy to Netlify (Recommended - 5 minutes)

### Option 1: Drag & Drop (Easiest)

1. Go to [netlify.com](https://netlify.com) and sign up (free)
2. Click "Add new site" → "Deploy manually"
3. **Drag and drop ALL THREE files** (index.html, product-prioritization-tool.jsx, and README.md) into the upload area
4. Wait 30 seconds for deployment
5. You'll get a URL like: `https://your-app-name.netlify.app`
6. Share this URL with your team!

### Option 2: Netlify CLI (For developers)

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Navigate to the folder with these files
cd /path/to/catalyst-cloud-files

# Deploy
netlify deploy --prod
```

---

## 🌐 Alternative: Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign up (free)
2. Click "New Project"
3. Upload the files or connect to Git
4. Deploy!

---

## 💻 Local Testing

Want to test locally before deploying?

1. **Simple method**: Just open `index.html` in your browser
   - Double-click the file
   - Or right-click → "Open with" → Chrome/Firefox

2. **With local server** (recommended for full functionality):
   ```bash
   # If you have Python installed
   python -m http.server 8000
   
   # Or with Node.js
   npx http-server
   
   # Then open: http://localhost:8000
   ```

---

## 🔧 Configuration

### Business Settings
Once deployed, click the "⚙️ Business Settings" button to configure:

- **Coeus SEP Settings**:
  - Price per user: £50/month (default)
  - Average users per customer: 10 (default)

- **Fusion Settings**:
  - Annual price: £16,000 (default)
  - Current active customers: 50 (default)

- **Team Costs**:
  - Developer salary: £60,000/year (default)
  - Overhead multiplier: 1.5x (default)
  - Infrastructure costs: £5,000/month (default)

These settings power the automatic ROI calculations!

---

## 📊 How It Works

### Submitting Ideas
1. Click "Submit New Idea"
2. Fill in basic info (title, description, submitter)
3. Select **Product**: Coeus SEP, Fusion, or Both
4. Enter RICE metrics:
   - **Reach**: Number of users impacted per quarter
   - **Impact**: 0.25 (minimal) to 3 (massive)
   - **Confidence**: Your confidence level (0-100%)
   - **Effort**: Person-months required

5. **Financial ROI** (optional - can auto-calculate):
   - Click "🚀 Auto-Calculate All" button
   - Or manually enter revenue/costs
   
6. Submit! The tool automatically calculates:
   - RICE priority score
   - Financial ROI percentage
   - Payback period
   - First year value

### Managing Ideas
- **Filter** by status (Submitted, Approved, Declined, In Progress)
- **Sort** by RICE score, ROI, effort, or date
- **Approve/Decline** ideas with one click
- **Track progress** from submission to completion

---

## 💾 Data Storage

All data is stored in your browser's local storage by default. This means:
- ✅ No backend needed
- ✅ Works offline
- ✅ Free to host
- ⚠️ Data is per-browser (not shared between team members)

### Want Shared Team Data?

If you need all team members to see the same ideas, you have two options:

1. **Use a shared backend** (requires development)
   - Firebase (free tier available)
   - Supabase (free tier available)
   - Airtable API

2. **Export/Import feature** (simpler)
   - Add export to CSV/JSON
   - Team members can share files

Let me know if you need help setting up shared data!

---

## 🎨 Customisation

### Branding
All branding is already set to Catalyst Cloud, but you can customise:

- Colors: Search for `#0a4d8f` and `#0891b2` in the JSX file
- Logo: Update the "CATALYST" and "Cloud" text in the header
- Fonts: Currently using IBM Plex Sans

### Business Logic
Edit `product-prioritization-tool.jsx` to modify:

- ROI calculation formulas (lines ~180-240)
- Impact scoring thresholds
- Default values
- Form fields

---

## 🔒 Security Note

This tool stores data in the browser. For production use with sensitive data:

1. Deploy behind your company's authentication (SSO)
2. Use HTTPS (Netlify/Vercel provide this automatically)
3. Consider adding user authentication if needed

---

## 🐛 Troubleshooting

### "Blank screen" issue
- Make sure all 3 files are in the same folder
- Check browser console for errors (F12)
- Try a different browser (Chrome recommended)

### "Storage not working"
- Check if browser blocks cookies/storage
- Try incognito mode to test
- Some corporate networks block local storage

### "Auto-calculate not working"
- Make sure you've filled in: Reach, Impact, Effort, Category, and Product
- Check Business Settings are configured
- All values must be numbers

---

## 📞 Support

For issues or questions:
1. Check this README first
2. Test in a different browser
3. Open browser console (F12) to see error messages

---

## 🎉 You're Ready!

Your Catalyst Cloud Product Prioritisation Hub is ready to deploy. Follow the Netlify steps above and you'll have it live in minutes!

**Quick Checklist:**
- [ ] All 3 files in same folder
- [ ] Netlify account created
- [ ] Files uploaded to Netlify
- [ ] URL received and tested
- [ ] Business Settings configured
- [ ] URL shared with team

Good luck with your product prioritisation! 🚀

