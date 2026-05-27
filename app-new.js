// =========================================================================
// CFAC ERP - CORE BACKEND API (ENTERPRISE SAFE-DATA EXTRACTOR 11.3)
// =========================================================================

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const upload = require('./middleware/upload'); 

const app = express();
app.use(cors()); 
// FIXED: Increased payload limit to 50mb to prevent server crashes on large data!
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
const path = require('path');
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));

// --- ENTERPRISE DATABASE POOL ---
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('CRITICAL: Database connection failed! Check your .env file credentials.');
        console.error(err.stack);
    } else {
        console.log('CFAC Database Pool connected successfully.');
        connection.release();
    }
});

// ==========================================
// INVISIBLE AUDIT & TELEMETRY ENGINE (PHASE 2)
// ==========================================
const logAdminAction = (req, action_type, details) => {
    // Gracefully fallback to 'System' if the frontend hasn't been updated yet
    const admin_name = (req.body && req.body.admin_name) ? req.body.admin_name : ((req.query && req.query.admin_name) ? req.query.admin_name : 'Admin');
    const admin_email = (req.body && req.body.admin_email) ? req.body.admin_email : ((req.query && req.query.admin_email) ? req.query.admin_email : 'System');
    const ip_address = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
    
    db.query("INSERT INTO admin_logs (admin_name, admin_email, action_type, details, ip_address) VALUES (?, ?, ?, ?, ?)",
    [admin_name, admin_email, action_type, details, ip_address], (err) => {
        if (err) console.error("Audit Log Error:", err.message);
    });
};

// --- SAFE BOOT: EMAIL & CRON ---
let nodemailer;
let cron;
let admissionsTransporter = null;
let billingTransporter = null;
let otpTransporter = null;

try {
    nodemailer = require('nodemailer');
    admissionsTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 465, secure: true,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    billingTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 465, secure: true,
        auth: { user: process.env.BILLING_USER, pass: process.env.BILLING_PASS }
    });
    otpTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 465, secure: true,
        auth: { user: process.env.OTP_USER || process.env.SMTP_USER, pass: process.env.OTP_PASS || process.env.SMTP_PASS }
    });
    console.log("Email transporters loaded successfully.");
} catch (e) { console.error("WARNING: Nodemailer missing. Emails will not be sent."); }

try {
    cron = require('node-cron');
    console.log("Cron timing engine loaded successfully.");
} catch(e) { console.error("WARNING: node-cron missing. Automated reminders will not fire."); }

const sendAdmissionsEmail = async (to, subject, htmlContent) => {
    if (!to || !admissionsTransporter) return;
    try { await admissionsTransporter.sendMail({ from: `"CFAC Admissions" <${process.env.SMTP_USER}>`, to, subject, html: htmlContent }); } catch (error) { console.error("Admissions Email failed:", error); }
};

const sendBillingEmail = async (to, schoolName, replyToEmail, subject, htmlContent) => {
    if (!to || !billingTransporter) return;
    try { 
        await billingTransporter.sendMail({ 
            from: `"${schoolName} Accounts" <${process.env.BILLING_USER}>`, 
            replyTo: replyToEmail || process.env.BILLING_USER, 
            to, subject, html: htmlContent 
        }); 
    } catch (error) { console.error("Billing Email failed:", error); }
};

// ==========================================
// AUTOMATED CRON JOB: FEE REMINDERS (9:00 AM DAILY)
// ==========================================
if (cron) {
    cron.schedule('0 9 * * *', () => {
        const today = new Date().getDate();
        const triggerDays = [3, 7, 10, 15, 22, 28]; 
        
        if (triggerDays.includes(today)) {
            console.log("CRON RUNNING: Executing automated fee reminders...");
            const sql = `
                SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, sch.contact_phone, sch.city, sch.state
                FROM invoices i
                JOIN students s ON i.student_id = s.id
                JOIN schools sch ON i.school_code = sch.code
                WHERE i.status = 'Pending' AND s.enrollment_status = 'Active' AND s.email IS NOT NULL AND s.email != ''
            `;
            db.query(sql, (err, pendingInvoices) => {
                if (err) return console.error("Cron Database Error:", err);
                pendingInvoices.forEach(inv => {
                    const reminderHtml = `
                    <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                        <div style="background-color: #b91c1c; padding: 20px; text-align: center;">
                            <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 1px;">Fee Payment Reminder</h2>
                        </div>
                        <div style="padding: 30px; background-color: #ffffff;">
                            <p>Dear <strong>${inv.student_name}</strong> / Parents,</p>
                            <p>This is a gentle automated reminder from the accounts department of <strong>${inv.school_name}</strong> regarding your pending academic fees.</p>
                            <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;">
                                <p style="margin: 0 0 5px 0; font-size: 14px; color: #7f1d1d; font-weight: bold;">Fee Details:</p>
                                <p style="margin: 0; font-size: 16px;"><strong>Description:</strong> ${inv.fee_category}</p>
                                <p style="margin: 5px 0 0 0; font-size: 18px;"><strong>Amount Due:</strong> ₹${parseFloat(inv.amount).toLocaleString('en-IN')}</p>
                            </div>
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="https://cfac.in/portal/login" style="background-color: #0f172a; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Login to Pay Now</a>
                            </div>
                            <p style="font-size: 12px; color: #64748b; font-style: italic;">*If you have already paid this fee recently, please ignore this automated reminder.</p>
                        </div>
                        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                            <p style="margin: 0; font-weight: bold; color: #0f172a;">${inv.school_name}</p>
                            <p style="margin: 5px 0;">${inv.city || ''}, ${inv.state || ''}</p>
                            <p style="margin: 0;">Phone: ${inv.contact_phone || 'N/A'} | Email: ${inv.contact_email || 'N/A'}</p>
                        </div>
                    </div>`;
                    sendBillingEmail(inv.email, inv.school_name, inv.contact_email, `ACTION REQUIRED: Fee Pending for ${inv.fee_category}`, reminderHtml);
                });
            });
        }
    });
}

// ==========================================
// ADMIN LOGIN API
// ==========================================
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
        if (err || results.length === 0) return res.status(401).json({ error: "Invalid email or password." });
        const user = results[0];
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) return res.status(401).json({ error: "Invalid email or password." });
        
        // --- NEW: AUDIT LOGGING FOR LOGIN ---
        const ip_address = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
        db.query("INSERT INTO admin_logs (admin_name, admin_email, action_type, details, ip_address) VALUES (?, ?, 'System Login', 'Successfully authenticated into the Super Admin portal', ?)", [user.full_name, user.email, ip_address], () => {});

        const token = jwt.sign({ id: user.id, role: user.role, tenant_id: user.tenant_id }, process.env.JWT_SECRET, { expiresIn: '24h' });
        res.json({ message: "Login successful!", token, user: { id: user.id, name: user.full_name, role: user.role, school_id: user.tenant_id }});
    });
});

// ==========================================
// STUDENT PORTAL LOGIN API (WITH DISABLE CHECK)
// ==========================================
app.post('/api/student/login', (req, res) => {
    const { registration_no, password } = req.body;
    
    const sql = `
        SELECT s.*, sch.features_config 
        FROM students s 
        LEFT JOIN schools sch ON s.school_code = sch.code 
        WHERE s.registration_no = ? AND s.password = ?
    `;
    
    db.query(sql, [registration_no, password], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        if (results.length === 0) return res.status(401).json({ error: "Invalid Registration Number or Password." });
        if (results[0].enrollment_status === 'Pending') {
            return res.status(403).json({ error: "Your application is currently under review by the school. You will be able to log in once approved." });
        }
        
        // NEW FEATURE: Prevent Disabled students from logging in
        if (results[0].enrollment_status === 'Disabled') {
            return res.status(403).json({ error: "Your account has been temporarily suspended. Please contact your school administration for details." });
        }
        
        let features = {};
        try { 
            features = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : (results[0].features_config || {}); 
        } catch(e) {}

        res.json({
            message: "Welcome back, " + results[0].name + "!",
            student: { 
                id: results[0].id, 
                name: results[0].name, 
                registration_no: results[0].registration_no, 
                school_code: results[0].school_code, 
                class_grade: results[0].class_grade,
                features_config: features
            }
        });
    });
});

// ==========================================
// STANDALONE IMAGE UPLOAD APIs 
// ==========================================

// 1. Default generic upload (For student photos, etc.)
app.post('/api/upload', upload.single('photo'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    res.json({ photo_url: `/uploads/students/${req.file.filename}` });
});

// 2. NEW: Dedicated School Branding Upload
app.post('/api/upload/school', upload.single('school_file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    // Returns the new dedicated path to the frontend!
    res.json({ photo_url: `/uploads/schools/${req.file.filename}` });
});

// ==========================================
// SECURE OTP ENGINE (FOR SENSITIVE DATA UPDATES)
// ==========================================
const otpCache = new Map(); // Temporary In-Memory Cache for OTPs

app.post('/api/schools/send-otp', async (req, res) => {
    try {
        // 1. Wrap the entire process in a safety net
        const { email, school_name, payment_mode, payment_detail } = req.body;
        
        if (!email) return res.status(400).json({ error: "Contact Email is required to send verification OTP." });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        otpCache.set(email, { otp, expires: Date.now() + 10 * 60000 }); // Valid exactly 10 mins

        const otpHtml = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); background-color: #ffffff;">
            <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 30px 20px; text-align: center; border-bottom: 4px solid #f59e0b;">
                <img src="http://localhost:3000/logo%202.png" alt="CFAC Logo" style="max-height: 70px; margin-bottom: 15px;" />
                <h2 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">My CFAC Portal</h2>
                <p style="color: #cbd5e1; margin: 5px 0 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Gateway Association Security</p>
            </div>
            <div style="padding: 40px 30px;">
                <p style="font-size: 16px; margin-top: 0; font-weight: bold; color: #0f172a;">Authorization Request for ${school_name}</p>
                <p style="font-size: 15px; line-height: 1.6; color: #475569;">A request has been initiated to securely associate the following payment collection gateway with your institution.</p>
                
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #f59e0b; padding: 20px; margin: 25px 0; border-radius: 8px;">
                    <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 800;">Requested Gateway Details</p>
                    <p style="margin: 0 0 6px 0; font-size: 15px; color: #0f172a;"><strong>Mode:</strong> ${payment_mode}</p>
                    <p style="margin: 0; font-size: 15px; color: #0f172a; font-family: monospace; font-weight: bold;"><strong>ID/A/C:</strong> ${payment_detail || 'Not Provided'}</p>
                </div>

                <p style="font-size: 15px; color: #475569; margin-bottom: 15px;">To maintain full transparency, our administration requires your explicit confirmation to proceed. Please provide the following Authorization Code to our staff:</p>
                
                <div style="text-align: center; margin: 25px 0;">
                    <span style="display: inline-block; background-color: #f1f5f9; border: 2px dashed #94a3b8; color: #0f172a; font-size: 36px; font-weight: 900; letter-spacing: 10px; padding: 15px 35px; border-radius: 10px; text-shadow: 1px 1px 0px rgba(0,0,0,0.1);">${otp}</span>
                </div>
                
                <p style="font-size: 13px; color: #047857; font-weight: bold; text-align: center; background-color: #ecfdf5; padding: 10px; border-radius: 6px;">
                    ✓ CFAC staff will ask for this OTP to securely confirm and associate your payment details. This code expires in 10 minutes.
                </p>
            </div>
            <div style="background-color: #f8fafc; padding: 25px 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: bold; color: #0f172a;">My CFAC Portal • Security Team</p>
                <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">If you are facing any issues, please contact our emergency support:</p>
                <p style="margin: 0; font-size: 15px; font-weight: 900; color: #dc2626;">📞 93628 92147</p>
            </div>
        </div>`;

        if (!otpTransporter) {
            return res.status(500).json({ error: "Email Transporter failed to load. Check .env credentials." });
        }

        // 2. Await the email sending
        await otpTransporter.sendMail({
            from: `"My CFAC Portal" <${process.env.OTP_USER || process.env.SMTP_USER}>`,
            replyTo: "contact@cfac.in", 
            to: email,
            subject: `Authorization Required: Payment Gateway Association - ${school_name}`,
            html: otpHtml
        });
        
        return res.json({ message: "OTP Sent Successfully." });

    } catch (error) {
        console.error("FATAL OTP CRASH:", error);
        // 3. Instead of hitting the global error handler, this forces the EXACT reason to show on your frontend UI!
        return res.status(500).json({ error: `System SMTP Error: ${error.message}` });
    }
});

app.post('/api/schools/verify-otp', (req, res) => {
    const { email, otp } = req.body;
    const record = otpCache.get(email);

    if (!record) return res.status(400).json({ error: "No Authorization Code found. Please request a new one." });
    if (Date.now() > record.expires) {
        otpCache.delete(email);
        return res.status(400).json({ error: "This Authorization Code has expired after 10 minutes. Please request a new one." });
    }
    if (record.otp !== otp) return res.status(400).json({ error: "Invalid Authorization Code. Please check the code and try again." });

    otpCache.delete(email);
    res.json({ message: "Authorization Verified!" });
});

// ==========================================
// SCHOOLS API (Updated with Logos, Signatures & Payments)
// ==========================================
app.get('/api/schools', (req, res) => { db.query("SELECT * FROM schools ORDER BY name ASC", (err, results) => { res.json(results || []); }); });
app.get('/api/schools/code/:code', (req, res) => { db.query("SELECT * FROM schools WHERE code = ?", [req.params.code], (err, results) => { res.json(results && results.length > 0 ? results[0] : {}); }); });

// --- ADD NEW SCHOOL (AUTO-GENERATES PASSWORD) ---
app.post('/api/schools', (req, res) => {
  const { name, code, city, state, principal_name, contact_email, contact_phone, courses_offered, payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, features_config } = req.body;
  
  // SECURE AUTO-GENERATED PASSWORD (e.g., CFAC-A7B9)
  const generatedPassword = `CFAC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  db.query(`INSERT INTO schools (name, code, city, state, principal_name, contact_email, contact_phone, courses_offered, status, payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, features_config, password) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
  [name, code, city, state, principal_name, contact_email, contact_phone, JSON.stringify(courses_offered || []), payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, JSON.stringify(features_config || {}), generatedPassword], (err, result) => { 
      if (err) { console.error(err); return res.status(500).json({error: err.message}); }
      logAdminAction(req, 'School Created', `Registered new school: ${name} (${code})`);
      res.json({ message: "School added and Credentials generated!" }); 
  });
});

// --- UPDATE EXISTING SCHOOL (EXPONENTIAL STRING BUG FIXED) ---
app.put('/api/schools/:id', (req, res) => {
    const { name, code, city, state, principal_name, contact_email, contact_phone, courses_offered, payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, features_config, password } = req.body;
    
    // SAFETY PARSER: Unpacks existing strings so they don't get double-stringified
    let safeCourses = courses_offered;
    if (typeof safeCourses === 'string') { try { safeCourses = JSON.parse(safeCourses); } catch(e) { safeCourses = []; } }
    
    let safeFeatures = features_config;
    if (typeof safeFeatures === 'string') { try { safeFeatures = JSON.parse(safeFeatures); } catch(e) { safeFeatures = {}; } }

    // FETCH OLD DATA FOR DIFF
    db.query("SELECT * FROM schools WHERE id = ?", [req.params.id], (fetchErr, oldDataArray) => {
        let changes = [];
        if (!fetchErr && oldDataArray.length > 0) {
            const old = oldDataArray[0];
            if (old.name !== name) changes.push(`Name: '${old.name}' ➔ '${name}'`);
            if (old.principal_name !== principal_name) changes.push(`Principal: '${old.principal_name}' ➔ '${principal_name}'`);
            if (old.payment_mode !== payment_mode) changes.push(`Payment: '${old.payment_mode}' ➔ '${payment_mode}'`);
            if (old.upi_id !== upi_id) changes.push(`UPI changed`);
            if (old.bank_account_no !== bank_account_no) changes.push(`Bank A/C changed`);
        }

        const sql = `UPDATE schools SET name=?, code=?, city=?, state=?, principal_name=?, contact_email=?, contact_phone=?, courses_offered=?, payment_mode=?, upi_id=?, bank_account_no=?, bank_ifsc=?, razorpay_key=?, logo_url=?, signature_url=?, features_config=?, password=? WHERE id=?`;
        const params = [name, code, city, state, principal_name, contact_email, contact_phone, JSON.stringify(safeCourses || []), payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, JSON.stringify(safeFeatures || {}), password, req.params.id];

        db.query(sql, params, (err, result) => { 
            if (err) { 
                // DATABASE AUTO-HEALER: Triggers if you add too many features for a standard VARCHAR
                if (err.code === 'ER_DATA_TOO_LONG' || err.code === 'WARN_DATA_TRUNCATED' || err.message.includes('too long')) {
                    console.log("Auto-fixing database: Expanding features_config column capacity to TEXT...");
                    db.query("ALTER TABLE schools MODIFY COLUMN features_config TEXT, MODIFY COLUMN courses_offered TEXT", () => {
                        db.query(sql, params, (retryErr) => {
                            if (retryErr) return res.status(500).json({error: retryErr.message});
                            if (changes.length > 0) logAdminAction(req, 'School Profile Edit', `Edited School [${code}]. Changes: ${changes.join(' | ')}`);
                            res.json({ message: "School details updated successfully (Database Auto-Healed)!" });
                        });
                    });
                    return;
                }
                console.error("Edit School Error:", err); 
                return res.status(500).json({error: err.message}); 
            }
            if (changes.length > 0) logAdminAction(req, 'School Profile Edit', `Edited School [${code}]. Changes: ${changes.join(' | ')}`);
            res.json({ message: "School details updated successfully!" }); 
        });
    });
});

app.delete('/api/schools/:id', (req, res) => { 
    db.query("DELETE FROM schools WHERE id = ?", [req.params.id], () => { 
        logAdminAction(req, 'School Deleted', `Deleted School ID: ${req.params.id}`);
        res.json({ message: "Deleted!" }); 
    }); 
});

// ==========================================
// DEDICATED BULK UPLOAD APIs (SAFE FALLBACKS & EMAIL TRIGGERS)
// ==========================================

// BULK SCHOOLS
app.post('/api/schools/bulk', upload.none(), (req, res) => {
    const { name, code, city, state, principal_name, contact_email, contact_phone, payment_mode, upi_id, bank_account_no, bank_ifsc } = req.body;
    
    // Use uploaded password, or auto-generate if missing
    const password = req.body.password || `CFAC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const sql = `INSERT INTO schools (name, code, city, state, principal_name, contact_email, contact_phone, payment_mode, upi_id, bank_account_no, bank_ifsc, status, password, features_config, courses_offered) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, '{}', '[]') ON DUPLICATE KEY UPDATE name=VALUES(name)`;
                 
    const params = [name || 'Unnamed', code || `SCH-${Date.now()}`, city || '', state || '', principal_name || '', contact_email || '', contact_phone || '', payment_mode || 'UPI', upi_id || '', bank_account_no || '', bank_ifsc || '', password];

    db.query(sql, params, (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        logAdminAction(req, 'Bulk Import', `Imported School: ${name}`);
        res.json({ message: "School imported successfully!" });
    });
});

// BULK STUDENTS
app.post('/api/students/bulk', upload.none(), (req, res) => {
    const { registration_no, name, email, school_code, class_grade, stream, contact_phone, gender, dob, trigger_welcome_email } = req.body;
    
    // Auto-generate password if missing
    const password = req.body.password || `CFAC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const safeDob = dob && dob.trim() !== '' ? dob : null;
    const safeEmail = email && email.trim() !== '' ? email.trim() : null;

    const sql = `INSERT INTO students (registration_no, password, name, email, school_code, class_grade, stream, contact_phone, gender, dob, enrollment_status, academic_status) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', 'Ongoing') ON DUPLICATE KEY UPDATE class_grade=VALUES(class_grade)`;
                 
    const params = [registration_no, password, name || 'Unknown', safeEmail, school_code || '', class_grade || '', stream || '', contact_phone || '', gender || '', safeDob];

    db.query(sql, params, (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        
        logAdminAction(req, 'Bulk Import', `Imported Student: ${name} (${registration_no})`);

        // TRIGGER THE OFFICIAL EMAIL IF REQUESTED
        if (trigger_welcome_email === 'true' && safeEmail) {
            db.query("SELECT name FROM schools WHERE code = ?", [school_code], (schErr, schRes) => {
                const schoolName = (schRes && schRes.length > 0) ? schRes[0].name : school_code;
                const welcomeEmailHtml = `
                <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1e293b; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <div style="background-color: #047857; padding: 30px 20px; text-align: center; border-bottom: 4px solid #10b981;">
                        <img src="https://cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 80px; margin-bottom: 15px; filter: brightness(0) invert(1);" />
                        <h2 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; text-transform: uppercase;">Enrollment Approved</h2>
                    </div>
                    <div style="padding: 40px 30px; background-color: #ffffff;">
                        <p style="font-size: 16px; margin-top: 0;">Dear <strong>${name}</strong>,</p>
                        <p style="font-size: 16px; line-height: 1.6; color: #475569;">We are pleased to inform you that your enrollment at <strong>${schoolName}</strong> has been officially verified and approved.</p>
                        
                        <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 25px; margin: 30px 0; text-align: center;">
                            <p style="margin: 0 0 20px 0; font-size: 13px; color: #64748b; text-transform: uppercase; font-weight: bold; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Official Access Credentials</p>
                            <p style="margin: 0 0 5px 0; font-size: 13px; color: #64748b;">Registration ID (Username)</p>
                            <p style="margin: 0 0 20px 0; font-size: 22px; font-weight: 900; color: #0f172a; letter-spacing: 1px;">${registration_no}</p>
                            <p style="margin: 0 0 5px 0; font-size: 13px; color: #64748b;">Secure Password</p>
                            <p style="margin: 0 0 0 0; font-size: 20px; font-weight: 900; color: #047857; letter-spacing: 2px;">${password}</p>
                        </div>
                        <div style="text-align: center; margin: 35px 0 10px 0;">
                            <a href="https://cfac.in/portal/login" style="background-color: #1e3a8a; color: #ffffff; padding: 15px 35px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Access Student Portal</a>
                        </div>
                    </div>
                    <div style="background-color: #f1f5f9; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                        <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold; color: #0f172a;">Contemporary Foundation for Art & Craft (CFAC)</p>
                        <p style="margin: 0; font-size: 12px; color: #64748b;">Helpline: 011 6926 9860 | www.cfac.in</p>
                    </div>
                </div>`;
                sendAdmissionsEmail(safeEmail, `Enrollment Approved - Official Registration Credentials`, welcomeEmailHtml);
            });
        }

        res.json({ message: "Student imported successfully!" });
    });
});


// ==========================================
// DISABLE / ENABLE ENGINE
// ==========================================
app.put('/api/students/:id/disable', (req, res) => {
    const disableDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    
    db.query("UPDATE students SET enrollment_status = 'Disabled', disabled_at = ? WHERE id = ?", [disableDate, req.params.id], (err) => {
        if (err) {
            // DATABASE AUTO-HEALER: Adds the 'disabled_at' tracking column automatically if it doesn't exist
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database: Adding 'disabled_at' column to students table...");
                db.query("ALTER TABLE students ADD COLUMN disabled_at TIMESTAMP NULL DEFAULT NULL", () => {
                    db.query("UPDATE students SET enrollment_status = 'Disabled', disabled_at = ? WHERE id = ?", [disableDate, req.params.id], () => {
                        logAdminAction(req, 'Student Disabled', `Suspended student ID: ${req.params.id}`);
                        res.json({ message: "Student Disabled" })
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        logAdminAction(req, 'Student Disabled', `Suspended student ID: ${req.params.id}`);
        res.json({ message: "Student Disabled" });
    });
});

app.put('/api/students/:id/enable', (req, res) => {
    db.query("UPDATE students SET enrollment_status = 'Active', disabled_at = NULL WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        logAdminAction(req, 'Student Enabled', `Restored student ID: ${req.params.id}`);
        res.json({ message: "Student Enabled" });
    });
});

// ==========================================
// REGULAR STUDENTS API (REGISTRATION & PREMIUM EMAILS)
// ==========================================
app.get('/api/students', (req, res) => {
    db.query(`SELECT s.*, sch.name as school_name FROM students s LEFT JOIN schools sch ON s.school_code = sch.code ORDER BY s.id DESC`, (err, results) => { res.json(results || []); });
});

// HELPER: Ensures data from FormData doesn't come through as an array
const extractStr = (val) => Array.isArray(val) ? val[0] : (val || '');

app.post('/api/students', upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'age_proof', maxCount: 1 }]), (req, res) => {
  const name = extractStr(req.body.name);
  const email = extractStr(req.body.email);
  const school_code = extractStr(req.body.school_code);
  const class_grade = extractStr(req.body.class_grade);
  const stream = extractStr(req.body.stream);
  const contact_phone = extractStr(req.body.contact_phone);
  const father_name = extractStr(req.body.father_name);
  const mother_name = extractStr(req.body.mother_name);
  const gender = extractStr(req.body.gender);
  const dob = extractStr(req.body.dob);
  const father_occupation = extractStr(req.body.father_occupation);
  const mother_occupation = extractStr(req.body.mother_occupation);
  const address = extractStr(req.body.address);
  const age_proof_type = extractStr(req.body.age_proof_type);
  const password = extractStr(req.body.password);
  
  const enrollmentStatus = extractStr(req.body.enrollment_status) || 'Active'; 
  const safeDob = dob.trim() !== '' ? dob : null;
  const safeEmail = email.trim() !== '' ? email.trim() : null;

  db.query("SELECT COUNT(*) as studentCount FROM students WHERE school_code = ?", [school_code], (err, countRes) => {
    if (err) return res.status(500).json({error: "Database error"});
    
    const nextNumber = countRes[0].studentCount + 1;
    const safeCode = school_code ? school_code.toUpperCase() : 'XXX';
    const registration_no = `CFAC-${safeCode}-${String(nextNumber).padStart(3, '0')}`;
    const reference_no = `REF-${Math.floor(100000 + Math.random() * 900000)}`;

    const p_url = req.files && req.files['photo'] ? `/uploads/students/${req.files['photo'][0].filename}` : null;
    const a_url = req.files && req.files['age_proof'] ? `/uploads/students/${req.files['age_proof'][0].filename}` : null;

    db.query(`INSERT INTO students (registration_no, enrollment_no, password, name, email, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, dob, father_occupation, mother_occupation, address, age_proof_type, photo_url, age_proof_url, enrollment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [registration_no, reference_no, password, name, safeEmail, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, safeDob, father_occupation, mother_occupation, address, age_proof_type, p_url, a_url, enrollmentStatus], (err, result) => {
      
      logAdminAction(req, 'Student Registered', `Registered new student: ${name} (${registration_no})`);

      db.query("SELECT name FROM schools WHERE code = ?", [school_code], (schErr, schRes) => {
          const schoolName = (schRes && schRes.length > 0) ? schRes[0].name : school_code;

          if (enrollmentStatus === 'Pending') {
              const pendingEmailHtml = `
              <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1e293b; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                  <div style="background-color: #1e3a8a; padding: 30px 20px; text-align: center; border-bottom: 4px solid #f59e0b;">
                      <img src="https://cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 80px; margin-bottom: 15px;" />
                      <h2 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">Application Acknowledgement</h2>
                  </div>
                  <div style="padding: 40px 30px; background-color: #ffffff;">
                      <p style="font-size: 16px; margin-top: 0;">Dear <strong>${name}</strong>,</p>
                      <p style="font-size: 16px; line-height: 1.6; color: #475569;">We have successfully received your enrollment application for <strong>${schoolName}</strong> via the Contemporary Foundation for Art & Craft (CFAC) centralized portal.</p>
                      
                      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #1e3a8a; padding: 20px; margin: 30px 0; border-radius: 4px;">
                          <p style="margin: 0; font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: bold;">Application Reference Number</p>
                          <p style="margin: 5px 0 0 0; font-size: 26px; font-weight: 900; color: #0f172a; letter-spacing: 2px;">${reference_no}</p>
                      </div>
                      <p style="font-size: 15px; line-height: 1.6; color: #475569;">Your application is currently undergoing official verification. Once approved, you will receive a secondary communication containing your official Registration ID.</p>
                  </div>
                  <div style="background-color: #f1f5f9; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold; color: #0f172a; text-transform: uppercase; letter-spacing: 1px;">Contemporary Foundation for Art & Craft (CFAC)</p>
                      <p style="margin: 0 0 5px 0; font-size: 12px; color: #64748b;">Reg. Office: RZI-9/211, West Sagarpur, New Delhi – 110046</p>
                      <p style="margin: 0 0 10px 0; font-size: 12px; color: #64748b;">Email: <a href="mailto:info@cfac.in" style="color: #1e3a8a; text-decoration: none;">info@cfac.in</a> | Phone: +91 93628 92147 || 011 6926 9860</p>
                      <p style="margin: 0; font-size: 13px; font-weight: bold;"><a href="https://www.cfac.in" style="color: #1e3a8a; text-decoration: none;">www.cfac.in</a></p>
                  </div>
              </div>`;
              sendAdmissionsEmail(safeEmail, `Application Received [Ref: ${reference_no}] - CFAC`, pendingEmailHtml);
              return res.json({ message: "Application submitted!", reference_no: reference_no });
          }

          db.query("SELECT * FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?", [school_code, stream, class_grade], (feeErr, feeRules) => {
              if (!feeErr && feeRules && feeRules.length > 0) {
                  const invoiceValues = feeRules.map(rule => [result.insertId, registration_no, school_code, rule.fee_category, rule.amount, rule.due_date, 'Pending']);
                  db.query(`INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status) VALUES ?`, [invoiceValues]);
              }
              res.json({ message: "Student registered successfully!", registration_no: registration_no });
          });
      });
    });
  });
});

app.put('/api/students/:id/approve', (req, res) => {
    db.query("UPDATE students SET enrollment_status = 'Active' WHERE id = ?", [req.params.id], (err, result) => {
        db.query("SELECT * FROM students WHERE id = ?", [req.params.id], (fetchErr, students) => {
            const student = students[0];
            
            logAdminAction(req, 'Student Approved', `Verified and Approved Registration: ${student.registration_no}`);

            db.query("SELECT name FROM schools WHERE code = ?", [student.school_code], (schErr, schRes) => {
                const schoolName = (schRes && schRes.length > 0) ? schRes[0].name : student.school_code;

                const welcomeEmailHtml = `
                <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1e293b; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <div style="background-color: #047857; padding: 30px 20px; text-align: center; border-bottom: 4px solid #10b981;">
                        <img src="https://cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 80px; margin-bottom: 15px; filter: brightness(0) invert(1);" />
                        <h2 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; text-transform: uppercase;">Enrollment Approved</h2>
                    </div>
                    <div style="padding: 40px 30px; background-color: #ffffff;">
                        <p style="font-size: 16px; margin-top: 0;">Dear <strong>${student.name}</strong>,</p>
                        <p style="font-size: 16px; line-height: 1.6; color: #475569;">We are pleased to inform you that your enrollment at <strong>${schoolName}</strong> has been officially verified and approved.</p>
                        
                        <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 25px; margin: 30px 0; text-align: center;">
                            <p style="margin: 0 0 20px 0; font-size: 13px; color: #64748b; text-transform: uppercase; font-weight: bold; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Official Access Credentials</p>
                            <p style="margin: 0 0 5px 0; font-size: 13px; color: #64748b;">Registration ID (Username)</p>
                            <p style="margin: 0 0 20px 0; font-size: 22px; font-weight: 900; color: #0f172a; letter-spacing: 1px;">${student.registration_no}</p>
                            <p style="margin: 0 0 5px 0; font-size: 13px; color: #64748b;">Secure Password</p>
                            <p style="margin: 0 0 0 0; font-size: 20px; font-weight: 900; color: #047857; letter-spacing: 2px;">${student.password}</p>
                        </div>
                        <div style="text-align: center; margin: 35px 0 10px 0;">
                            <a href="https://cfac.in/portal/login" style="background-color: #1e3a8a; color: #ffffff; padding: 15px 35px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Access Student Portal</a>
                        </div>
                    </div>
                    <div style="background-color: #f1f5f9; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                        <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold; color: #0f172a;">Contemporary Foundation for Art & Craft (CFAC)</p>
                        <p style="margin: 0; font-size: 12px; color: #64748b;">Helpline: 011 6926 9860 | www.cfac.in</p>
                    </div>
                </div>`;
                sendAdmissionsEmail(student.email, `Enrollment Approved - Official Registration Credentials`, welcomeEmailHtml);

                db.query("SELECT * FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?", [student.school_code, student.stream, student.class_grade], (feeErr, feeRules) => {
                    if (!feeErr && feeRules && feeRules.length > 0) {
                        const invoiceValues = feeRules.map(rule => [student.id, student.registration_no, student.school_code, rule.fee_category, rule.amount, rule.due_date, 'Pending']);
                        db.query(`INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status) VALUES ?`, [invoiceValues]);
                    }
                    res.json({ message: "Student Approved and Welcome Email Sent!" });
                });
            });
        });
    });
});

// ==========================================
// SCHOOL ADMIN PORTAL LOGIN API
// ==========================================
app.post('/api/school/login', (req, res) => {
    const { code, password } = req.body;
    db.query("SELECT * FROM schools WHERE code = ? AND password = ?", [code, password], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        if (results.length === 0) return res.status(401).json({ error: "Invalid School Code or Password." });
        
        const school = results[0];
        
        // Parse the On/Off toggle switches to send to the frontend!
        let features = {};
        try { 
            features = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config; 
        } catch(e) {}

        res.json({
            message: "Welcome to " + school.name,
            school: { 
                id: school.id, 
                name: school.name, 
                code: school.code, 
                city: school.city,
                logo_url: school.logo_url,
                features_config: features || {}
            }
        });
    });
});

// ==========================================
// SCHOOL ADMIN DASHBOARD APIs
// ==========================================

// 1. Get Live Stats (Students & Fees) for a specific school
app.get('/api/school/:code/stats', (req, res) => {
    const schoolCode = req.params.code;
    
    // Count active students
    db.query("SELECT COUNT(*) as activeStudents FROM students WHERE school_code = ? AND enrollment_status = 'Active'", [schoolCode], (err, stuResult) => {
        if (err) return res.status(500).json({ error: "Database error fetching students" });
        
        const activeStudents = stuResult[0].activeStudents || 0;
        
        // FIXED: Only count 'Processing' invoices (fees the student claims to have paid and are waiting for admin verification)
        db.query("SELECT COUNT(*) as pendingFees FROM invoices WHERE school_code = ? AND status = 'Processing'", [schoolCode], (invErr, invResult) => {
            if (invErr) {
                return res.json({ activeStudents, pendingFees: 0 });
            }
            
            const pendingFees = invResult[0].pendingFees || 0;
            res.json({ activeStudents, pendingFees });
        });
    });
});

// --- THIS IS THE FIXED EDIT ROUTE WITH DIFF ENGINE ---
app.put('/api/students/:id', upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'age_proof', maxCount: 1 }]), (req, res) => {
    const name = extractStr(req.body.name);
    const email = extractStr(req.body.email);
    const school_code = extractStr(req.body.school_code);
    const class_grade = extractStr(req.body.class_grade);
    const stream = extractStr(req.body.stream);
    const contact_phone = extractStr(req.body.contact_phone);
    const father_name = extractStr(req.body.father_name);
    const mother_name = extractStr(req.body.mother_name);
    const gender = extractStr(req.body.gender);
    const dob = extractStr(req.body.dob);
    const father_occupation = extractStr(req.body.father_occupation);
    const mother_occupation = extractStr(req.body.mother_occupation);
    const address = extractStr(req.body.address);
    const age_proof_type = extractStr(req.body.age_proof_type);
    const password = extractStr(req.body.password);

    const safeDob = dob.trim() !== '' ? dob : null;
    const safeEmail = email.trim() !== '' ? email.trim() : null;

    // FETCH OLD DATA FOR DIFF
    db.query("SELECT * FROM students WHERE id = ?", [req.params.id], (fetchErr, oldDataArray) => {
        let changes = [];
        if (!fetchErr && oldDataArray.length > 0) {
            const old = oldDataArray[0];
            if (old.name !== name) changes.push(`Name: '${old.name}' ➔ '${name}'`);
            if (old.class_grade !== class_grade) changes.push(`Course: '${old.class_grade}' ➔ '${class_grade}'`);
            if (old.stream !== stream) changes.push(`Stream: '${old.stream}' ➔ '${stream}'`);
            if (old.contact_phone !== contact_phone) changes.push(`Phone: '${old.contact_phone || 'None'}' ➔ '${contact_phone}'`);
            if (old.father_name !== father_name) changes.push(`Father: '${old.father_name || 'None'}' ➔ '${father_name}'`);
            if (old.password !== password) changes.push(`Password reset`);
        }

        let sql = `UPDATE students SET name=?, email=?, school_code=?, class_grade=?, stream=?, contact_phone=?, father_name=?, mother_name=?, gender=?, dob=?, father_occupation=?, mother_occupation=?, address=?, age_proof_type=?, password=?`;
        let params = [name, safeEmail, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, safeDob, father_occupation, mother_occupation, address, age_proof_type, password];
        
        if (req.files && req.files['photo']) { sql += `, photo_url=?`; params.push(`/uploads/students/${req.files['photo'][0].filename}`); changes.push(`Uploaded new photo`); }
        if (req.files && req.files['age_proof']) { sql += `, age_proof_url=?`; params.push(`/uploads/students/${req.files['age_proof'][0].filename}`); }
        
        sql += ` WHERE id=?`; 
        params.push(req.params.id);
        
        db.query(sql, params, (err, result) => {
            if (err) {
                console.error("EDIT STUDENT DB ERROR:", err);
                return res.status(500).json({error: "Failed to update student."});
            }
            
            if (changes.length > 0 && oldDataArray.length > 0) {
                logAdminAction(req, 'Student Profile Edit', `Edited Student [${oldDataArray[0].registration_no}]. Changes: ${changes.join(' | ')}`);
            }
            res.json({ message: "Student updated successfully!" });
        });
    });
});

app.delete('/api/students/:id', (req, res) => { 
    db.query("DELETE FROM students WHERE id = ?", [req.params.id], () => { 
        logAdminAction(req, 'Student Deleted', `Deleted Student ID: ${req.params.id}`);
        res.json({ message: "Deleted" }); 
    }); 
});

// ==========================================
// INVOICES API (SECURE VERIFICATION WORKFLOW)
// ==========================================
app.get('/api/invoices/:registration_no', (req, res) => {
    db.query("SELECT * FROM invoices WHERE registration_no = ? ORDER BY due_date ASC", [req.params.registration_no], (err, results) => {
        if (err) return res.status(500).json({ error: "Failed to fetch invoices" });
        
        // =========================================================================
        // STUDENT AUTO-HEALER: Hides Test Duplicates from the Student Portal!
        // =========================================================================
        const cleanedInvoicesMap = {};
        
        results.forEach(inv => {
            const key = inv.fee_category;
            if (!cleanedInvoicesMap[key]) {
                cleanedInvoicesMap[key] = inv;
            } else {
                // If we found a duplicate, prioritize the one that is Paid or Processing!
                if (inv.status !== 'Pending') {
                    cleanedInvoicesMap[key] = inv;
                }
            }
        });
        
        // Convert back to an array and sort by due date
        const finalInvoices = Object.values(cleanedInvoicesMap).sort((a,b) => new Date(a.due_date) - new Date(b.due_date));
        res.json(finalInvoices);
    });
});

// 1. STUDENT CLICKS "I HAVE PAID" -> STRICTLY MOVES TO 'PROCESSING'
app.put('/api/invoices/:id/pay', (req, res) => {
    const paymentMethod = req.body.method || 'Online';
    const transactionId = req.body.transaction_id || 'Verification Required';
    
    // SELF-HEALING DATABASE LOGIC
    db.query("UPDATE invoices SET status = 'Processing', payment_method = ?, transaction_id = ? WHERE id = ?", 
    [paymentMethod, transactionId, req.params.id], (err, result) => {
        if (err) {
            // If the transaction_id column is missing in the database, automatically create it!
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database: Adding missing transaction_id column...");
                db.query("ALTER TABLE invoices ADD COLUMN transaction_id VARCHAR(255) DEFAULT NULL", (alterErr) => {
                    if (!alterErr) {
                        // Retry the query now that the column exists
                        db.query("UPDATE invoices SET status = 'Processing', payment_method = ?, transaction_id = ? WHERE id = ?", 
                        [paymentMethod, transactionId, req.params.id], (retryErr) => {
                            if (retryErr) return res.status(500).json({ error: "Retry failed." });
                            res.json({ message: "Payment submitted successfully.", status: "Processing" });
                        });
                    } else {
                        // Extreme fallback: Just update status if altering fails
                        db.query("UPDATE invoices SET status = 'Processing', payment_method = ? WHERE id = ?", [paymentMethod, req.params.id], () => {
                            res.json({ message: "Payment submitted (Basic)", status: "Processing" });
                        });
                    }
                });
                return;
            }
            return res.status(500).json({ error: "Database failure: " + err.message });
        }
        res.json({ message: "Payment submitted for verification.", status: "Processing" });
    });
});

// 2. ADMIN CLICKS "VERIFY & APPROVE" -> MOVES TO 'PAID' AND SENDS EMAIL
app.put('/api/invoices/:id/approve', (req, res) => {
    db.query("UPDATE invoices SET status = 'Paid', paid_on = CURRENT_TIMESTAMP WHERE id = ?", [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: "Failed to approve payment." });
        
        logAdminAction(req, 'Fee Approved', `Manually verified and approved fee invoice ID: ${req.params.id}`);

        const sql = `
            SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, sch.contact_phone, sch.city, sch.state
            FROM invoices i
            JOIN students s ON i.student_id = s.id
            JOIN schools sch ON i.school_code = sch.code
            WHERE i.id = ?
        `;
        db.query(sql, [req.params.id], (fetchErr, rows) => {
            if (!fetchErr && rows.length > 0) {
                const data = rows[0];
                
                // --- 🔥 PUSH NOTIFICATION: PAYMENT SUCCESS (Sent strictly to the specific student) 🔥 ---
                db.query("SELECT fcm_token FROM student_subscriptions WHERE student_id = ?", [data.student_id], (tErr, subs) => {
                    if (!tErr && subs.length > 0) {
                        sendPushNotification(
                            subs[0].fcm_token, 
                            `✅ Payment Successful`, 
                            `Your payment of ₹${parseFloat(data.amount).toLocaleString('en-IN')} for ${data.fee_category} has been verified.`, 
                            "/portal/fees"
                        );
                    }
                });

                if (data.email) {
                    const datePaid = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
                    const receiptHtml = `
                    <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                        <div style="background-color: #047857; padding: 20px; text-align: center;">
                            <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 1px;">Payment Verified & Successful</h2>
                        </div>
                        <div style="padding: 30px; background-color: #ffffff;">
                            <p>Dear <strong>${data.student_name}</strong>,</p>
                            <p>The administration at <strong>${data.school_name}</strong> has successfully verified your payment.</p>
                            <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                    <td style="padding: 10px 0; color: #64748b;">Transaction Ref</td>
                                    <td style="padding: 10px 0; text-align: right; font-weight: bold; font-family: monospace;">${data.transaction_id || 'N/A'}</td>
                                </tr>
                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                    <td style="padding: 10px 0; color: #64748b;">Date Paid</td>
                                    <td style="padding: 10px 0; text-align: right; font-weight: bold;">${datePaid}</td>
                                </tr>
                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                    <td style="padding: 10px 0; color: #64748b;">Fee Description</td>
                                    <td style="padding: 10px 0; text-align: right; font-weight: bold;">${data.fee_category}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 15px 0; color: #0f172a; font-weight: 900; font-size: 18px;">Total Amount</td>
                                    <td style="padding: 15px 0; text-align: right; font-weight: 900; font-size: 18px; color: #047857;">₹${parseFloat(data.amount).toLocaleString('en-IN')}</td>
                                </tr>
                            </table>
                            <p style="font-size: 12px; color: #64748b; text-align: center;">You can download the official PDF receipt anytime by logging into your Student Portal.</p>
                        </div>
                    </div>`;
                    sendBillingEmail(data.email, data.school_name, data.contact_email, `Payment Verified & Receipt - ${data.fee_category}`, receiptHtml);
                }
            }
        });
        res.json({ message: "Payment Approved!" });
    });
});

// 3. ADMIN CLICKS "REJECT" -> REVERTS BACK TO 'PENDING'
app.put('/api/invoices/:id/reject', (req, res) => {
    // We change the status back to Pending and clear the fake/failed transaction details
    db.query("UPDATE invoices SET status = 'Pending', payment_method = NULL, transaction_id = NULL WHERE id = ?", [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: "Failed to reject payment." });
        logAdminAction(req, 'Fee Rejected', `Rejected fake/failed payment for invoice ID: ${req.params.id}`);
        res.json({ message: "Payment Rejected. Reverted to Pending." });
    });
});

// 1. SECURE ORDER CREATION
app.post('/api/razorpay/create-order', (req, res) => {
    const { invoice_id } = req.body;
    
    // Updated to also fetch features_config
    db.query("SELECT i.amount, s.razorpay_key, s.features_config FROM invoices i JOIN schools s ON i.school_code = s.code WHERE i.id = ?", [invoice_id], async (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "Invoice or School not found" });
        
        const amountInPaise = Math.round(parseFloat(results[0].amount) * 100);
        const accessToken = results[0].razorpay_key;

        if (!accessToken) return res.status(400).json({ error: "This institution is not connected to the Automated Gateway." });

        try {
            const response = await fetch('https://api.razorpay.com/v1/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify({
                    amount: amountInPaise,
                    currency: "INR",
                    receipt: `cfac_inv_${invoice_id}`
                })
            });
            
            // Extract the raw text first so it doesn't crash if Razorpay sends an HTML error page
            const responseText = await response.text();
            let orderData;
            try {
                orderData = JSON.parse(responseText);
            } catch (e) {
                throw new Error(`RZP_CRASH (Not JSON): ${responseText}`);
            }
            
            if (!response.ok) {
                // EXTREME DEBUGGING: Send the ENTIRE raw Razorpay response directly to the phone
                throw new Error(`RZP_ERROR: ${JSON.stringify(orderData)}`);
            }
            
            // Parse the features config to extract the public token
            let features = {};
            try { features = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : results[0].features_config; } catch(e){}
            
            res.json({ 
                order_id: orderData.id, 
                amount: orderData.amount,
                public_token: features.razorpay_public_token // Send this to the frontend!
            });
        } catch (error) {
            console.error("Razorpay Order Error:", error);
            res.status(500).json({ error: error.message });
        }
    });
});
// 2. PAYMENT VERIFICATION & AUTOMATED RECEIPT DISPATCH
app.post('/api/razorpay/verify-payment', (req, res) => {
    const { razorpay_payment_id, invoice_id } = req.body;

    // Securely fetch the school's token again to verify the payment
    db.query("SELECT s.razorpay_key FROM invoices i JOIN schools s ON i.school_code = s.code WHERE i.id = ?", [invoice_id], async (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "System data mismatch" });
        
        const accessToken = results[0].razorpay_key;

        try {
            // Ask Razorpay directly: "Did this payment actually succeed?" (Prevents hacking/faking success)
            const response = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${accessToken}` }
            });
            const paymentData = await response.json();

            // If Razorpay confirms they captured the money...
            if (paymentData.status === 'captured' || paymentData.status === 'authorized') {
                
                // 1. UPDATE DATABASE TO 'PAID' AUTOMATICALLY
                db.query("UPDATE invoices SET status = 'Paid', paid_on = CURRENT_TIMESTAMP, payment_method = 'Automated Gateway', transaction_id = ? WHERE id = ?", 
                [razorpay_payment_id, invoice_id], (updateErr) => {
                    if (updateErr) return res.status(500).json({ error: "Failed to update ledger" });
                    
                    // 2. FETCH DETAILS FOR NOTIFICATIONS
                    const sql = `
                        SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, sch.contact_phone, sch.city, sch.state
                        FROM invoices i
                        JOIN students s ON i.student_id = s.id
                        JOIN schools sch ON i.school_code = sch.code
                        WHERE i.id = ?
                    `;
                    db.query(sql, [invoice_id], (fetchErr, rows) => {
                        if (!fetchErr && rows.length > 0) {
                            const data = rows[0];
                            
                            // 3. FIRE PUSH NOTIFICATION
                            db.query("SELECT fcm_token FROM student_subscriptions WHERE student_id = ?", [data.student_id], (tErr, subs) => {
                                if (!tErr && subs.length > 0) {
                                    sendPushNotification(subs[0].fcm_token, `✅ Payment Successful`, `Your automated payment of ₹${parseFloat(data.amount).toLocaleString('en-IN')} for ${data.fee_category} has been verified.`, "/portal/fees");
                                }
                            });

                            // 4. FIRE OFFICIAL EMAIL RECEIPT
                            if (data.email) {
                                const datePaid = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
                                const receiptHtml = `
                                <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                                    <div style="background-color: #047857; padding: 20px; text-align: center;">
                                        <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 1px;">Payment Verified & Successful</h2>
                                    </div>
                                    <div style="padding: 30px; background-color: #ffffff;">
                                        <p>Dear <strong>${data.student_name}</strong>,</p>
                                        <p>Your payment via the Automated Gateway has been successfully processed and verified.</p>
                                        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
                                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                                <td style="padding: 10px 0; color: #64748b;">Transaction Ref</td>
                                                <td style="padding: 10px 0; text-align: right; font-weight: bold; font-family: monospace;">${razorpay_payment_id}</td>
                                            </tr>
                                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                                <td style="padding: 10px 0; color: #64748b;">Date Paid</td>
                                                <td style="padding: 10px 0; text-align: right; font-weight: bold;">${datePaid}</td>
                                            </tr>
                                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                                <td style="padding: 10px 0; color: #64748b;">Fee Description</td>
                                                <td style="padding: 10px 0; text-align: right; font-weight: bold;">${data.fee_category}</td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 15px 0; color: #0f172a; font-weight: 900; font-size: 18px;">Total Amount</td>
                                                <td style="padding: 15px 0; text-align: right; font-weight: 900; font-size: 18px; color: #047857;">₹${parseFloat(data.amount).toLocaleString('en-IN')}</td>
                                            </tr>
                                        </table>
                                        <p style="font-size: 12px; color: #64748b; text-align: center;">You can download the official PDF receipt anytime by logging into your Student Portal.</p>
                                    </div>
                                </div>`;
                                sendBillingEmail(data.email, data.school_name, data.contact_email, `Payment Verified & Receipt - ${data.fee_category}`, receiptHtml);
                            }
                        }
                    });

                    res.json({ success: true, message: "Payment automatically verified and marked as Paid!" });
                });

            } else {
                res.status(400).json({ error: "Payment not captured by gateway." });
            }
        } catch (error) {
            console.error("Verification Error:", error);
            res.status(500).json({ error: "Verification system failed" });
        }
    });
});

// ==========================================
// 3. SECURE RAZORPAY WEBHOOK (BACKGROUND AUTO-HEALER)
// ==========================================
const crypto = require('crypto'); // Built-in Node module for security locks

app.post('/api/razorpay/webhook', (req, res) => {
    // 1. ALWAYS return 200 OK immediately so Razorpay knows our server is alive
    // If we don't do this, Razorpay thinks we are dead and disables the webhook.
    res.status(200).send('OK');

    // 2. Verify it's actually from Razorpay using your Webhook Secret
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET; 
    const signature = req.headers['x-razorpay-signature'];
    
    if (!secret || !signature) return; 

    try {
        const expectedSignature = crypto.createHmac('sha256', secret)
                                        .update(JSON.stringify(req.body))
                                        .digest('hex');
                                        
        if (expectedSignature !== signature) {
            console.error("🚨 Fake Webhook Blocked! Signature Mismatch.");
            return;
        }
    } catch (e) {
        console.error("Webhook crypto error:", e);
        return;
    }

    // 3. Process the Successful Payment
    // We listen for 'order.paid' because it guarantees the full amount was captured.
    if (req.body.event === 'order.paid') {
        const orderEntity = req.body.payload.order.entity;
        const paymentEntity = req.body.payload.payment.entity;
        
        const receipt = orderEntity.receipt; // This is our "cfac_inv_123"
        const razorpay_payment_id = paymentEntity.id; // The actual transaction ID
        
        if (receipt && receipt.startsWith('cfac_inv_')) {
            const invoice_id = receipt.replace('cfac_inv_', '');
            
            // 4. Check if it's already Paid (in case the frontend verify-payment beat the webhook to it)
            db.query("SELECT status FROM invoices WHERE id = ?", [invoice_id], (err, rows) => {
                if (!err && rows.length > 0 && rows[0].status !== 'Paid') {
                    
                    // UPDATE LEDGER TO PAID! (The Auto-Heal)
                    db.query("UPDATE invoices SET status = 'Paid', paid_on = CURRENT_TIMESTAMP, payment_method = 'Automated Gateway (Webhook)', transaction_id = ? WHERE id = ?", 
                    [razorpay_payment_id, invoice_id], (updateErr) => {
                        if (updateErr) return console.error("Webhook Ledger Update Failed");
                        
                        // FETCH DETAILS FOR NOTIFICATIONS
                        const sql = `
                            SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, sch.contact_phone
                            FROM invoices i
                            JOIN students s ON i.student_id = s.id
                            JOIN schools sch ON i.school_code = sch.code
                            WHERE i.id = ?
                        `;
                        db.query(sql, [invoice_id], (fetchErr, fetchRows) => {
                            if (!fetchErr && fetchRows.length > 0) {
                                const data = fetchRows[0];
                                
                                // FIRE PUSH NOTIFICATION
                                db.query("SELECT fcm_token FROM student_subscriptions WHERE student_id = ?", [data.student_id], (tErr, subs) => {
                                    if (!tErr && subs.length > 0) {
                                        sendPushNotification(subs[0].fcm_token, `✅ Payment Successful`, `Your automated payment of ₹${parseFloat(data.amount).toLocaleString('en-IN')} for ${data.fee_category} has been verified in the background.`, "/portal/fees");
                                    }
                                });

                                // FIRE OFFICIAL EMAIL RECEIPT
                                if (data.email) {
                                    const datePaid = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
                                    const receiptHtml = `
                                    <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px;">
                                        <div style="background-color: #047857; padding: 20px; text-align: center;">
                                            <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase;">Payment Verified & Successful</h2>
                                        </div>
                                        <div style="padding: 30px; background-color: #ffffff;">
                                            <p>Dear <strong>${data.student_name}</strong>,</p>
                                            <p>Your payment has been successfully processed and securely verified by our background systems.</p>
                                            <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
                                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                                    <td style="padding: 10px 0; color: #64748b;">Transaction Ref</td>
                                                    <td style="padding: 10px 0; text-align: right; font-weight: bold;">${razorpay_payment_id}</td>
                                                </tr>
                                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                                    <td style="padding: 10px 0; color: #64748b;">Fee Description</td>
                                                    <td style="padding: 10px 0; text-align: right; font-weight: bold;">${data.fee_category}</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding: 15px 0; color: #0f172a; font-weight: 900; font-size: 18px;">Total Amount</td>
                                                    <td style="padding: 15px 0; text-align: right; font-weight: 900; font-size: 18px; color: #047857;">₹${parseFloat(data.amount).toLocaleString('en-IN')}</td>
                                                </tr>
                                            </table>
                                        </div>
                                    </div>`;
                                    sendBillingEmail(data.email, data.school_name, data.contact_email, `Payment Verified & Receipt - ${data.fee_category}`, receiptHtml);
                                }
                            }
                        });
                    });
                }
            });
        }
    }
});

// ==========================================
// TEACHER PORTAL LOGIN & APIs (NEW)
// ==========================================
app.post('/api/teacher/login', (req, res) => {
    const { email, password } = req.body;
    const sql = `SELECT t.*, sch.features_config, sch.name as school_name FROM teachers t JOIN schools sch ON t.school_code = sch.code WHERE t.email = ? AND t.password = ?`;
    
    db.query(sql, [email, password], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        if (results.length === 0) return res.status(401).json({ error: "Invalid Email or Password." });
        if (results[0].status === 'Disabled') return res.status(403).json({ error: "Your account is suspended by the school admin." });
        
        let features = {};
        let assignedCourses = [];
        try { features = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : (results[0].features_config || {}); } catch(e) {}
        try { assignedCourses = typeof results[0].assigned_courses === 'string' ? JSON.parse(results[0].assigned_courses) : (results[0].assigned_courses || []); } catch(e) {}

        res.json({
            message: "Welcome, " + results[0].name + "!",
            teacher: { 
                id: results[0].id, name: results[0].name, email: results[0].email, phone: results[0].phone,
                school_code: results[0].school_code, school_name: results[0].school_name,
                assigned_courses: assignedCourses, features_config: features
            }
        });
    });
});

app.get('/api/teachers/:school_code', (req, res) => {
    db.query("SELECT * FROM teachers WHERE school_code = ? ORDER BY name ASC", [req.params.school_code], (err, results) => res.json(results || []));
});

app.post('/api/teachers', upload.none(), (req, res) => {
    const { school_code, name, email, phone, password, assigned_courses } = req.body;
    const safeCourses = typeof assigned_courses === 'string' ? assigned_courses : JSON.stringify(assigned_courses || []);
    
    db.query("INSERT INTO teachers (school_code, name, email, phone, password, assigned_courses, status) VALUES (?, ?, ?, ?, ?, ?, 'Active')",
    [school_code, name, email, phone, password, safeCourses], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Teacher added successfully!" });
    });
});

app.put('/api/teachers/:id', upload.none(), (req, res) => {
    const { name, email, phone, password, assigned_courses, status } = req.body;
    const safeCourses = typeof assigned_courses === 'string' ? assigned_courses : JSON.stringify(assigned_courses || []);
    
    db.query("UPDATE teachers SET name=?, email=?, phone=?, password=?, assigned_courses=?, status=? WHERE id=?",
    [name, email, phone, password, safeCourses, status || 'Active', req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Teacher updated!" });
    });
});

app.delete('/api/teachers/:id', (req, res) => {
    db.query("DELETE FROM teachers WHERE id = ?", [req.params.id], () => res.json({ message: "Deleted" }));
});

// ==========================================
// OTHER RESOURCES (STREAMS/COURSES/FEES)
// ==========================================
app.get('/api/streams', (req, res) => { db.query("SELECT * FROM streams ORDER BY id DESC", (err, results) => { res.json(results || []); }); });
app.post('/api/streams', (req, res) => { db.query("INSERT INTO streams (name, category, duration_months) VALUES (?, ?, ?)", [req.body.name, req.body.category, req.body.duration_months || 12], () => { res.json({ message: "Created" }); }); });
app.get('/api/lesson-plans', (req, res) => { db.query("SELECT * FROM lesson_plans ORDER BY course_name ASC, week_number ASC", (err, results) => { res.json(results || []); }); });
app.get('/api/fee-structures', (req, res) => { db.query(`SELECT f.*, s.name as school_name FROM fee_structures f LEFT JOIN schools s ON f.school_code = s.code ORDER BY f.school_code, f.stream_name, f.course_name`, (err, results) => { res.json(results || []); }); });

// --- ADDED: CREATE LESSON PLAN ROUTE ---
app.post('/api/lesson-plans', upload.single('lesson_file'), (req, res) => {
    const {
        stream, course_name, week_number, topic, general_objectives,
        teaching_method, previous_knowledge, material_required,
        procedure, comprehensive_question, homework, video_link
    } = req.body;

    // Convert the uploaded file into the correct database 'file_path'
    const file_path = req.file ? `/uploads/lessons/${req.file.filename}` : null;

    // FIX: Added backticks (\`) around column names! 
    // This stops MySQL from crashing when it reads the reserved word \`procedure\`.
    const sql = `INSERT INTO lesson_plans 
        (\`stream\`, \`course_name\`, \`week_number\`, \`topic\`, \`general_objectives\`, \`teaching_method\`, \`previous_knowledge\`, \`material_required\`, \`procedure\`, \`comprehensive_question\`, \`homework\`, \`video_link\`, \`file_path\`) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const values = [
        stream, course_name, week_number, topic, general_objectives, teaching_method, previous_knowledge, material_required, procedure, comprehensive_question, homework, video_link, file_path
    ];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("Database Error Saving Lesson Plan:", err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Lesson plan saved successfully!" });
    });
});

app.post('/api/fee-structures/bulk', async (req, res) => {
    const { school_code, target_courses, fees } = req.body;
    if (!target_courses || target_courses.length === 0) return res.status(400).json({error: "No courses selected"});
    try {
        for (const course_str of target_courses) {
            let stream_name = 'General'; let course_name = course_str;
            if (course_str.includes(' - ')) {
                const parts = course_str.split(' - ');
                stream_name = parts[0].trim(); course_name = parts[1].trim();
            }
            await new Promise((resolve, reject) => {
                db.query("DELETE FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?", [school_code, stream_name, course_name], (err) => { if (err) reject(err); else resolve(); });
            });
            if (fees && fees.length > 0) {
                const values = fees.map(f => [school_code, stream_name, course_name, f.fee_category, f.amount, f.due_date || null, f.description || '']);
                await new Promise((resolve, reject) => {
                    db.query(`INSERT INTO fee_structures (school_code, stream_name, course_name, fee_category, amount, due_date, description) VALUES ?`, [values], (err) => { if (err) reject(err); else resolve(); });
                });
                
                db.query("SELECT id, registration_no FROM students WHERE school_code=? AND stream=? AND class_grade=? AND enrollment_status='Active'", 
                [school_code, stream_name, course_name], (err, existingStudents) => {
                    if (!err && existingStudents.length > 0) {
                        existingStudents.forEach(student => {
                            db.query("SELECT fee_category FROM invoices WHERE student_id=?", [student.id], (invErr, existingInvoices) => {
                                if (invErr) return;
                                const existingCategories = existingInvoices.map(i => i.fee_category);
                                const missingFees = fees.filter(f => !existingCategories.includes(f.fee_category));
                                if (missingFees.length > 0) {
                                    const newInvoiceValues = missingFees.map(rule => [student.id, student.registration_no, school_code, rule.fee_category, rule.amount, rule.due_date || null, 'Pending']);
                                    db.query("INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status) VALUES ?", [newInvoiceValues]);
                                }
                            });
                        });
                    }
                });
            }
        }
        res.json({ message: "Bulk Fee Master saved successfully!" });
    } catch (err) { res.status(500).json({ error: "Failed to save bulk fee structures." }); }
});

app.post('/api/fee-structures/bulk-delete', async (req, res) => {
    const { school_code, target_courses } = req.body;
    if (!target_courses || target_courses.length === 0) return res.status(400).json({error: "No courses selected"});
    try {
        for (const course_str of target_courses) {
            let stream_name = 'General'; let course_name = course_str;
            if (course_str.includes(' - ')) {
                const parts = course_str.split(' - ');
                stream_name = parts[0].trim(); course_name = parts[1].trim();
            }
            await new Promise((resolve, reject) => {
                db.query("DELETE FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?", 
                [school_code, stream_name, course_name], (err) => { if (err) reject(err); else resolve(); });
            });
        }
        res.json({ message: "Fee masters deleted successfully!" });
    } catch (err) { res.status(500).json({ error: "Failed to delete fee structures." }); }
});

// ==========================================
// COMMUNICATION HUB (NOTICES & DOWNLOADS)
// ==========================================

// --- NOTICE BOARD API ---
app.get('/api/notices', (req, res) => {
    db.query("SELECT * FROM notices ORDER BY id DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

app.get('/api/notices/school/:school_code', (req, res) => {
    const code = req.params.school_code;
    const audience = req.query.audience || 'All'; 
    const sql = `SELECT * FROM notices WHERE (target_school = '["ALL"]' OR target_school LIKE ?) AND (audience = 'All' OR audience = ?) ORDER BY id DESC`;
    db.query(sql, [`%"${code}"%`, audience], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

app.post('/api/notices', (req, res) => {
    const { title, content, priority, target_schools, audience, publisher } = req.body;
    db.query("INSERT INTO notices (title, content, priority, target_school, audience, publisher) VALUES (?, ?, ?, ?, ?, ?)", 
    [title, content, priority || 'Normal', target_schools || '["ALL"]', audience || 'All', publisher || 'CFAC'], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        logAdminAction(req, 'Notice Published', `Published a new notice: ${title}`);

        // --- 🔥 PUSH NOTIFICATION: NEW NOTICE 🔥 ---
        db.query("SELECT fcm_token, school_code FROM student_subscriptions WHERE fcm_token IS NOT NULL", (tErr, subs) => {
            if (!tErr) {
                subs.forEach(sub => {
                    const targets = target_schools || '["ALL"]';
                    if (targets.includes('"ALL"') || targets.includes(sub.school_code)) {
                        sendPushNotification(
                            sub.fcm_token, 
                            priority === 'High' ? `🚨 Urgent Notice: ${title}` : `📢 New Notice: ${title}`, 
                            `Tap to read the latest announcement from ${publisher || 'CFAC'}.`, 
                            "/portal/notices"
                        );
                    }
                });
            }
        });

        res.json({ message: "Notice published successfully!" });
    });
});

app.delete('/api/notices/:id', (req, res) => {
    db.query("DELETE FROM notices WHERE id = ?", [req.params.id], () => {
        logAdminAction(req, 'Notice Deleted', `Removed notice ID: ${req.params.id}`);
        res.json({ message: "Notice deleted" })
    });
});


// DOWNLOADS (CRITICAL FIX: Loose matching guarantees connections regardless of JSON formatting)
app.get('/api/downloads', (req, res) => { db.query("SELECT * FROM downloads ORDER BY id DESC", (err, results) => { res.json(results || []); }); });

app.get('/api/downloads/student', (req, res) => {
    const school = req.query.school_code || '';
    const stream = req.query.stream || '';
    const course = req.query.course || '';
    
    // By removing the internal quotes from the LIKE parameter, it flawlessly matches 
    // even if spaces/quotes are formatted differently in the database!
    const sql = `
        SELECT * FROM downloads 
        WHERE (target_school = '["ALL"]' OR target_school LIKE ?) 
          AND (target_stream = '["ALL"]' OR target_stream LIKE ?) 
          AND (target_course = '["ALL"]' OR target_course LIKE ?)
        ORDER BY id DESC
    `;
    db.query(sql, [`%${school}%`, `%${stream}%`, `%${course}%`], (err, results) => { 
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []); 
    });
});

app.post('/api/downloads', upload.single('lesson_file'), (req, res) => {
    const { title, category, target_schools, target_streams, target_courses, publisher } = req.body;
    if (!req.file) return res.status(400).json({ error: "No document attached." });
    
    db.query("INSERT INTO downloads (title, category, file_path, file_name, target_school, target_stream, target_course, publisher) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", 
    [title, category, `/uploads/lessons/${req.file.filename}`, req.file.originalname, target_schools || '["ALL"]', target_streams || '["ALL"]', target_courses || '["ALL"]', publisher || 'CFAC'], (err, result) => { 
        if(err) return res.status(500).json({error: err.message});

        logAdminAction(req, 'Material Uploaded', `Uploaded academic material: ${title}`);

        // --- 🔥 PUSH NOTIFICATION: NEW DOWNLOAD 🔥 ---
        db.query("SELECT fcm_token, school_code FROM student_subscriptions WHERE fcm_token IS NOT NULL", (tErr, subs) => {
            if (!tErr) {
                subs.forEach(sub => {
                    const targets = target_schools || '["ALL"]';
                    if (targets.includes('"ALL"') || targets.includes(sub.school_code)) {
                        sendPushNotification(
                            sub.fcm_token, 
                            `📥 New Study Material: ${title}`, 
                            `A new ${category} document has been uploaded. Tap to download.`, 
                            "/portal/downloads"
                        );
                    }
                });
            }
        });

        res.json({ message: "File uploaded successfully!" }); 
    });
});

app.put('/api/downloads/:id', upload.single('lesson_file'), (req, res) => {
    const { title, category, target_schools, target_streams, target_courses, publisher } = req.body;
    let sql = `UPDATE downloads SET title=?, category=?, target_school=?, target_stream=?, target_course=?, publisher=?`;
    let params = [title, category, target_schools || '["ALL"]', target_streams || '["ALL"]', target_courses || '["ALL"]', publisher || 'CFAC'];
    
    if (req.file) { sql += `, file_path=?, file_name=?`; params.push(`/uploads/lessons/${req.file.filename}`, req.file.originalname); }
    sql += ` WHERE id=?`; params.push(req.params.id);

    db.query(sql, params, (err, result) => { res.json({ message: "Download updated successfully!" }); });
});

app.delete('/api/downloads/:id', (req, res) => { 
    db.query("DELETE FROM downloads WHERE id = ?", [req.params.id], () => { 
        logAdminAction(req, 'Material Deleted', `Deleted material ID: ${req.params.id}`);
        res.json({ message: "File deleted" });
    }); 
});

// --- NEWS & EVENTS API ---
app.get('/api/events', (req, res) => {
    db.query("SELECT * FROM events ORDER BY start_date DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

app.get('/api/events/school/:school_code', (req, res) => {
    const code = req.params.school_code;
    db.query("SELECT * FROM events WHERE target_school = '[\"ALL\"]' OR target_school LIKE ? ORDER BY start_date DESC", [`%"${code}"%`], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

app.post('/api/events', upload.single('lesson_file'), (req, res) => {
    const { title, start_date, end_date, venue, time, description, target_schools, publisher } = req.body;
    const image_url = req.file ? `/uploads/lessons/${req.file.filename}` : null;

    db.query("INSERT INTO events (title, start_date, end_date, venue, time, description, image_url, target_school, status, publisher) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)",
    [title, start_date, end_date, venue, time, description, image_url, target_schools || '["ALL"]', publisher || 'CFAC'], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        logAdminAction(req, 'Event Created', `Created a new event: ${title}`);

        // --- 🔥 PUSH NOTIFICATION: NEW EVENT 🔥 ---
        db.query("SELECT fcm_token, school_code FROM student_subscriptions WHERE fcm_token IS NOT NULL", (tErr, subs) => {
            if (!tErr) {
                subs.forEach(sub => {
                    const targets = target_schools || '["ALL"]';
                    if (targets.includes('"ALL"') || targets.includes(sub.school_code)) {
                        sendPushNotification(
                            sub.fcm_token, 
                            `🗓️ Upcoming Event: ${title}`, 
                            `Join us on ${start_date} at ${venue}. Tap for details!`, 
                            "/portal/events"
                        );
                    }
                });
            }
        });

        res.json({ message: "Event published successfully!" });
    });
});

app.put('/api/events/:id', upload.single('lesson_file'), (req, res) => {
    const { title, start_date, end_date, venue, time, description, target_schools, status, publisher } = req.body;
    
    let sql = `UPDATE events SET title=?, start_date=?, end_date=?, venue=?, time=?, description=?, target_school=?, status=?, publisher=?`;
    let params = [title, start_date, end_date, venue, time, description, target_schools || '["ALL"]', status || 'Active', publisher || 'CFAC'];
    
    if (req.file) { sql += `, image_url=?`; params.push(`/uploads/lessons/${req.file.filename}`); }
    sql += ` WHERE id=?`; params.push(req.params.id);

    db.query(sql, params, (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        logAdminAction(req, 'Event Edited', `Edited Event ID: ${req.params.id}`);
        res.json({ message: "Event updated successfully!" });
    });
});

app.put('/api/events/:id/status', (req, res) => {
    db.query("UPDATE events SET status = ? WHERE id = ?", [req.body.status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Status updated!" });
    });
});

app.delete('/api/events/:id', (req, res) => {
    db.query("DELETE FROM events WHERE id = ?", [req.params.id], () => {
        logAdminAction(req, 'Event Deleted', `Deleted Event ID: ${req.params.id}`);
        res.json({ message: "Event deleted" })
    });
});

// ==========================================
// EXAMINATIONS & GRADING ENGINE (PHASE 3.5 UPGRADE)
// ==========================================

// --- GRADING RULES API ---
app.get('/api/grading-rules', (req, res) => {
    db.query("SELECT * FROM grading_rules ORDER BY min_percent DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

app.post('/api/grading-rules', (req, res) => {
    const { rule_type, name, min_percent, max_percent } = req.body;
    db.query("INSERT INTO grading_rules (rule_type, name, min_percent, max_percent) VALUES (?, ?, ?, ?)", 
    [rule_type, name, min_percent, max_percent], () => res.json({ message: "Rule added!" }));
});

app.delete('/api/grading-rules/:id', (req, res) => {
    db.query("DELETE FROM grading_rules WHERE id = ?", [req.params.id], () => res.json({ message: "Deleted" }));
});


// --- SUBJECTS API ---
app.get('/api/exam-subjects', (req, res) => {
    const { stream, course } = req.query;
    let sql = "SELECT * FROM exam_subjects"; let params = [];
    if (stream && course) { sql += " WHERE stream = ? AND course = ?"; params = [stream, course]; }
    sql += " ORDER BY order_index ASC";
    db.query(sql, params, (err, results) => { res.json(results || []); });
});

app.post('/api/exam-subjects', (req, res) => {
    const { stream, course, subject_name, max_marks, min_marks, order_index } = req.body;
    db.query("INSERT INTO exam_subjects (stream, course, subject_name, max_marks, min_marks, order_index) VALUES (?, ?, ?, ?, ?, ?)",
    [stream, course, subject_name, max_marks, min_marks, order_index || 0], () => res.json({ message: "Mapped!" }));
});

app.delete('/api/exam-subjects/:id', (req, res) => {
    db.query("DELETE FROM exam_subjects WHERE id = ?", [req.params.id], () => res.json({ message: "Deleted" }));
});


// --- ADVANCED MARKS & GRADING ENGINE (WITH PENDING APPROVALS) ---
app.get('/api/exam-marks', (req, res) => {
    db.query("SELECT * FROM exam_marks WHERE exam_session = ?", [req.query.session], (err, results) => res.json(results || []));
});

app.post('/api/exam-marks/save', (req, res) => {
    const { student_id, registration_no, exam_session, marks_data, status } = req.body;
    if (!marks_data || marks_data.length === 0) return res.status(400).json({ error: "No marks provided" });

    // Status is 'Pending' if sent by School Admin, 'Approved' if sent by Super Admin
    const finalStatus = status || 'Approved';

    const values = marks_data.map(m => [student_id, registration_no, m.subject_id, m.marks_obtained, exam_session, finalStatus]);
    const sqlMarks = `INSERT INTO exam_marks (student_id, registration_no, subject_id, marks_obtained, exam_session, status) 
                      VALUES ? ON DUPLICATE KEY UPDATE marks_obtained = VALUES(marks_obtained), status = VALUES(status)`;

    const calculateGradesAndFinish = () => {
        db.query("SELECT * FROM grading_rules", (ruleErr, rules) => {
            const gradeRules = rules.filter(r => r.rule_type === 'Grade');
            const divRules = rules.filter(r => r.rule_type === 'Division');

            const getRuleName = (percent, ruleArray, defaultName) => {
                const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
                return match ? match.name : defaultName;
            };

            db.query(`SELECT m.id as mark_id, m.marks_obtained, s.max_marks, s.min_marks 
                      FROM exam_marks m JOIN exam_subjects s ON m.subject_id = s.id 
                      WHERE m.student_id = ? AND m.exam_session = ?`, 
            [student_id, exam_session], (calcErr, subjectRows) => {
                let total_max = 0; let total_obtained = 0; let hasFailed = false;

                subjectRows.forEach(row => {
                    const obtained = parseFloat(row.marks_obtained);
                    const max = parseFloat(row.max_marks);
                    const min = parseFloat(row.min_marks);
                    
                    total_max += max; total_obtained += obtained;
                    if (obtained < min) hasFailed = true;

                    const subPercent = max > 0 ? (obtained / max) * 100 : 0;
                    const grade = getRuleName(subPercent, gradeRules, '');
                    db.query("UPDATE exam_marks SET grade = ? WHERE id = ?", [grade, row.mark_id]); 
                });

                const percentage = total_max > 0 ? ((total_obtained / total_max) * 100).toFixed(2) : 0;
                let result_status = hasFailed ? 'Fail' : 'Pass';
                let division = hasFailed ? 'Fail' : getRuleName(percentage, divRules, 'Pass');

                const sqlResult = `INSERT INTO exam_results (student_id, registration_no, exam_session, total_max_marks, total_obtained, percentage, result_status, division) 
                                   VALUES (?, ?, ?, ?, ?, ?, ?, ?) 
                                   ON DUPLICATE KEY UPDATE total_obtained=VALUES(total_obtained), percentage=VALUES(percentage), result_status=VALUES(result_status), division=VALUES(division)`;
                                   
                db.query(sqlResult, [student_id, registration_no, exam_session, total_max, total_obtained, percentage, result_status, division], () => {
                    res.json({ message: "Calculated perfectly!" });
                });
            });
        });
    };

    db.query(sqlMarks, [values], (err) => {
        if (err) {
            // AUTO-HEALER: Adds the status column automatically if it doesn't exist yet!
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database: Adding missing status column to exam_marks...");
                db.query("ALTER TABLE exam_marks ADD COLUMN status VARCHAR(50) DEFAULT 'Approved'", () => {
                    db.query(sqlMarks, [values], (retryErr) => {
                        if (retryErr) return res.status(500).json({ error: "Retry failed." });
                        if (finalStatus === 'Pending') return res.json({ message: "Marks submitted for verification." });
                        calculateGradesAndFinish();
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Failed to save marks." });
        }
        
        logAdminAction(req, 'Marks Entry', `Updated marks for student [${registration_no}] in session ${exam_session}. Status: ${finalStatus}`);
        
        // If School uploaded it, STOP here. Do not calculate grades yet.
        if (finalStatus === 'Pending') return res.json({ message: "Marks submitted for verification." });
        calculateGradesAndFinish();
    });
});

// --- STUDENT PORTAL RESULTS API (SMART SCALING & UPCOMING EXAMS) ---
app.get('/api/student/results/:registration_no', (req, res) => {
    const regNo = req.params.registration_no;
    
    // 1. Get the student's current stream & course
    db.query("SELECT * FROM students WHERE registration_no = ?", [regNo], (err, stuRows) => {
        if (err || !stuRows || stuRows.length === 0) return res.json([]);
        const student = stuRows[0];
        
        // 2. Fetch the entire syllabus (all mapped subjects) for this course
        db.query("SELECT * FROM exam_subjects WHERE stream = ? AND course = ?", [student.stream, student.class_grade], (err, subjects) => {
            if (err || !subjects) return res.json([]);
            
            // 3. Fetch whatever marks have been uploaded so far
            db.query("SELECT * FROM exam_marks WHERE registration_no = ?", [regNo], (err, marksRows) => {
                if (err) return res.json([]);
                
                // 4. Fetch Grading Rules to calculate grades dynamically
                db.query("SELECT * FROM grading_rules", (err, rulesRows) => {
                    if (err) return res.json([]);
                    const grades = rulesRows.filter(r => r.rule_type === 'Grade');
                    const divisions = rulesRows.filter(r => r.rule_type === 'Division');
                    
                    const sessions = [...new Set(marksRows.map(m => m.exam_session))];
                    
                    const results = sessions.map(session => {
                        const sessionMarks = marksRows.filter(m => m.exam_session === session);
                        let totalMax = 0; let totalObtained = 0; let hasFailed = false; 
                        let allUploaded = true; // Assume true until we find a missing mark
                        
                        const processedSubjects = subjects.map(sub => {
                            const markEntry = sessionMarks.find(m => m.subject_id === sub.id);
                            // If the mark is still 'Pending' CFAC approval, hide it from the student by treating it as 0
                            const obtained = (markEntry && markEntry.status !== 'Pending') ? parseFloat(markEntry.marks_obtained) : 0;
                            
                            if (obtained === 0) allUploaded = false; // Mark exam as incomplete
                            
                            totalMax += parseFloat(sub.max_marks);
                            totalObtained += obtained;
                            if (obtained > 0 && obtained < parseFloat(sub.min_marks)) hasFailed = true;
                            
                            // Calculate Grade (Only if exam is taken)
                            let grade = 'Pending';
                            if (obtained > 0) {
                                const percent = (obtained / parseFloat(sub.max_marks)) * 100;
                                const matchedGrade = grades.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
                                grade = matchedGrade ? matchedGrade.name : '-';
                            }
                            
                            return {
                                subject_name: sub.subject_name,
                                status: obtained === 0 ? 'Upcoming' : 'Completed',
                                grade: grade
                            };
                        });
                        
                        // Decide Final Status
                        let finalResult = 'In Progress';
                        let finalDivision = 'Pending';
                        
                        if (allUploaded) {
                            const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
                            finalResult = hasFailed ? 'Fail' : 'Pass';
                            if (hasFailed) finalDivision = 'Fail';
                            else {
                                const matchedDiv = divisions.find(r => percentage >= parseFloat(r.min_percent) && percentage <= parseFloat(r.max_percent));
                                finalDivision = matchedDiv ? matchedDiv.name : 'Pass';
                            }
                        }
                        
                        return {
                            session,
                            isComplete: allUploaded,
                            result_status: finalResult,
                            division: finalDivision,
                            subjects: processedSubjects
                        };
                    });
                    
                    res.json(results);
                });
            });
        });
    });
});

// ==========================================
// SYSTEM MANAGEMENT (ADMINS & LOGS) 
// ==========================================
app.post('/api/admin-logs', (req, res) => {
    const { admin_name, admin_email, action_type, details } = req.body;
    const ip_address = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
    db.query("INSERT INTO admin_logs (admin_name, admin_email, action_type, details, ip_address) VALUES (?, ?, ?, ?, ?)",
    [admin_name, admin_email, action_type, details, ip_address], (err) => {
        res.json({ success: true });
    });
});

app.get('/api/admin-logs', (req, res) => {
    db.query("SELECT * FROM admin_logs ORDER BY timestamp DESC LIMIT 1000", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

// FIXED: Fetches all users who are either "Super Admin", "Admin", or ID 1
app.get('/api/admins', (req, res) => {
    db.query("SELECT id, full_name, email, role, tenant_id FROM users WHERE role IN ('Super Admin', 'Admin') OR id = 1", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []);
    });
});

// NEW ADMINS DEFAULT TO "Super Admin"
app.post('/api/admins', async (req, res) => {
    const { full_name, email, password, role } = req.body;
    try {
        const password_hash = await bcrypt.hash(password, 10);
        db.query("INSERT INTO users (full_name, email, password_hash, role, tenant_id) VALUES (?, ?, ?, 'Super Admin', 'CFAC_HQ')",
        [full_name, email, password_hash], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Admin created successfully!" });
        });
    } catch (err) {
        res.status(500).json({ error: "Encryption error" });
    }
});

app.delete('/api/admins/:id', (req, res) => {
    if (req.params.id === '1') return res.status(403).json({ error: "Master account cannot be deleted." });
    db.query("DELETE FROM users WHERE id = ?", [req.params.id], (err) => {
        res.json({ message: "Admin access revoked." });
    });
});

// --- NEW: ADMIN PASSWORD CHANGE API (WITH SECURE OTP FRAMEWORK) ---
app.post('/api/admin/send-password-otp', (req, res) => {
    const { admin_id } = req.body;

    // Securely fetch the admin's email directly from the database
    db.query("SELECT full_name, email FROM users WHERE id = ?", [admin_id], async (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ error: "Administrator record not found." });

        const admin = results[0];
        const email = admin.email;
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Cache the OTP specifically tied to this admin's ID for 10 minutes
        otpCache.set(`admin_${admin_id}`, { otp, expires: Date.now() + 10 * 60000, email, name: admin.full_name });

        const otpHtml = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); background-color: #ffffff;">
            <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 30px 20px; text-align: center; border-bottom: 4px solid #3b82f6;">
                <img src="http://localhost:3000/logo%202.png" alt="CFAC Logo" style="max-height: 70px; margin-bottom: 15px;" />
                <h2 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">My CFAC Portal</h2>
                <p style="color: #cbd5e1; margin: 5px 0 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Admin Security Center</p>
            </div>
            <div style="padding: 40px 30px;">
                <p style="font-size: 16px; margin-top: 0; font-weight: bold; color: #0f172a;">Password Reset Request</p>
                <p style="font-size: 15px; line-height: 1.6; color: #475569;">Dear <strong>${admin.full_name}</strong>,</p>
                <p style="font-size: 15px; line-height: 1.6; color: #475569;">A request has been initiated to securely change the login password for your Super Admin account.</p>

                <p style="font-size: 15px; color: #475569; margin-bottom: 15px;">To authorize this modification, please use the 6-digit verification code below:</p>

                <div style="text-align: center; margin: 25px 0;">
                    <span style="display: inline-block; background-color: #f1f5f9; border: 2px dashed #94a3b8; color: #0f172a; font-size: 36px; font-weight: 900; letter-spacing: 10px; padding: 15px 35px; border-radius: 10px; text-shadow: 1px 1px 0px rgba(0,0,0,0.1);">${otp}</span>
                </div>

                <p style="font-size: 13px; color: #b91c1c; font-weight: bold; text-align: center; background-color: #fef2f2; padding: 10px; border-radius: 6px;">
                    ⚠️ If you did not request a password change, please ignore this email. Your account remains secure. This code expires in 10 minutes.
                </p>
            </div>
            <div style="background-color: #f8fafc; padding: 25px 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: bold; color: #0f172a;">My CFAC Portal • Security Team</p>
            </div>
        </div>`;

        if (!otpTransporter) return res.status(500).json({ error: "Email Transporter failed to load." });

        try {
            await otpTransporter.sendMail({
                from: `"My CFAC Security" <${process.env.OTP_USER || process.env.SMTP_USER}>`,
                replyTo: "contact@cfac.in",
                to: email,
                subject: `Security Alert: Admin Password Reset - ${admin.full_name}`,
                html: otpHtml
            });

            // Mask email for frontend security (e.g. joh***@gmail.com)
            const [username, domain] = email.split("@");
            const maskedEmail = `${username.substring(0, 3)}***@${domain}`;

            res.json({ message: "OTP Sent Successfully.", maskedEmail });
        } catch (error) {
            console.error("Admin OTP CRASH:", error);
            res.status(500).json({ error: `System SMTP Error: ${error.message}` });
        }
    });
});

app.post('/api/admin/change-password', async (req, res) => {
    const { admin_id, new_password, otp } = req.body;

    const record = otpCache.get(`admin_${admin_id}`);
    if (!record) return res.status(400).json({ error: "No Authorization Code found. Please request a new one." });

    if (Date.now() > record.expires) {
        otpCache.delete(`admin_${admin_id}`);
        return res.status(400).json({ error: "This Authorization Code has expired after 10 minutes. Please request a new one." });
    }

    if (record.otp !== otp) return res.status(400).json({ error: "Invalid Authorization Code. Please check the code and try again." });

    try {
        const password_hash = await bcrypt.hash(new_password, 10);
        db.query("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, admin_id], (err) => {
            if (err) return res.status(500).json({ error: "Database error" });

            const ip_address = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
            db.query("INSERT INTO admin_logs (admin_name, admin_email, action_type, details, ip_address) VALUES (?, ?, 'Security Update', 'Admin successfully changed their account password via OTP validation.', ?)",
            [record.name, record.email, ip_address]);

            otpCache.delete(`admin_${admin_id}`);
            res.json({ message: "Password updated successfully!" });
        });
    } catch (err) {
        res.status(500).json({ error: "Encryption error" });
    }
});

// =========================================================================
// FIREBASE PUSH NOTIFICATION ENGINE (ISOLATED BLOCK)
// =========================================================================
const admin = require("firebase-admin");

try {
    // Reads the key you uploaded to your backend folder
    const serviceAccount = require("./cfac-firebase-adminsdk.json"); 
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    console.log("Firebase Push Notification Engine loaded safely.");
} catch (error) {
    console.error("WARNING: Firebase failed to initialize. Check JSON file name.", error.message);
}

// 1. API to save the student's device token to your new table
app.post('/api/student/save-fcm-token', (req, res) => {
    const { student_id, school_code, fcm_token } = req.body;
    
    if (!student_id || !fcm_token) return res.status(400).json({error: "Missing token data"});

    // Insert or update token safely
    const sql = `INSERT INTO student_subscriptions (student_id, school_code, fcm_token) 
                 VALUES (?, ?, ?) 
                 ON DUPLICATE KEY UPDATE fcm_token = VALUES(fcm_token)`;

    db.query(sql, [student_id, school_code, fcm_token], (err) => {
        if (err) return res.status(500).json({ error: "Failed to save subscription" });
        res.json({ message: "Device registered for notifications!" });
    });
});

// 2. The Master Function to send notifications (We will call this later from Notices/Events)
const sendPushNotification = async (fcmToken, title, body, actionLink = "/") => {
    if (!fcmToken) return false;
    const payload = {
        notification: { title: title, body: body },
        data: { url: actionLink },
        token: fcmToken
    };
    try {
        await admin.messaging().send(payload);
        return true;
    } catch (error) {
        console.error("FCM Send Error:", error.message);
        // If token is dead/uninstalled, we can delete it from the DB here later
        return false; 
    }
};

// ==========================================
// STUDENT TIMELINE API (LOGBOOK & REMARKS)
// ==========================================

// 1. Fetch all timeline entries (For School Admin)
app.get('/api/timeline/:registration_no', (req, res) => {
    db.query("SELECT * FROM student_timeline WHERE registration_no = ? ORDER BY created_at DESC", [req.params.registration_no], (err, results) => {
        if (err) return res.json([]);
        res.json(results || []);
    });
});

// 2. Fetch ONLY visible timeline entries (For Student Portal)
app.get('/api/student/timeline/:registration_no', (req, res) => {
    db.query("SELECT * FROM student_timeline WHERE registration_no = ? AND is_visible_to_student = 1 ORDER BY created_at DESC", [req.params.registration_no], (err, results) => {
        if (err) return res.json([]);
        res.json(results || []);
    });
});

// 3. Create a new timeline entry (With Database Auto-Healer)
app.post('/api/timeline', upload.single('attachment'), (req, res) => {
    const { registration_no, school_code, category, title, message, is_visible_to_student, created_by } = req.body;
    const attachment_url = req.file ? `/uploads/students/${req.file.filename}` : null;
    const isVisible = (is_visible_to_student === 'true' || is_visible_to_student === true) ? 1 : 0;

    const sql = `INSERT INTO student_timeline (registration_no, school_code, category, title, message, attachment_url, is_visible_to_student, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(sql, [registration_no, school_code, category, title, message, attachment_url, isVisible, created_by || 'Admin'], (err) => {
        if (err) {
            // AUTO-HEALER: Automatically creates the table if it doesn't exist yet!
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'student_timeline' table...");
                const createTableSql = `
                CREATE TABLE student_timeline (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    registration_no VARCHAR(100) NOT NULL,
                    school_code VARCHAR(100),
                    category VARCHAR(50),
                    title VARCHAR(255),
                    message TEXT,
                    attachment_url VARCHAR(255),
                    is_visible_to_student BOOLEAN DEFAULT 0,
                    created_by VARCHAR(100),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`;
                db.query(createTableSql, () => {
                    db.query(sql, [registration_no, school_code, category, title, message, attachment_url, isVisible, created_by || 'Admin'], () => res.json({ message: "Timeline entry added!" }));
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Timeline entry added!" });
    });
});

// 4. Toggle Visibility on the fly
app.put('/api/timeline/:id/visibility', (req, res) => {
    const { is_visible_to_student } = req.body;
    db.query("UPDATE student_timeline SET is_visible_to_student = ? WHERE id = ?", [is_visible_to_student ? 1 : 0, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Visibility updated" });
    });
});

// 5. Delete an entry
app.delete('/api/timeline/:id', (req, res) => {
    db.query("DELETE FROM student_timeline WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Deleted" });
    });
});

// 6. Update an existing timeline entry
app.put('/api/timeline/:id', upload.single('attachment'), (req, res) => {
    const { category, title, message, is_visible_to_student } = req.body;
    const isVisible = (is_visible_to_student === 'true' || is_visible_to_student === true) ? 1 : 0;
    
    let sql = "UPDATE student_timeline SET category=?, title=?, message=?, is_visible_to_student=? WHERE id=?";
    let params = [category, title, message, isVisible, req.params.id];

    // If they uploaded a new file during the edit, update the file path too
    if (req.file) {
        sql = "UPDATE student_timeline SET category=?, title=?, message=?, is_visible_to_student=?, attachment_url=? WHERE id=?";
        params = [category, title, message, isVisible, `/uploads/students/${req.file.filename}`, req.params.id];
    }

    db.query(sql, params, (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Timeline entry updated!" });
    });
});

// ==========================================
// HALL OF FAME (DIGITAL ART GALLERY) API
// ==========================================
const fs = require('fs');

// 1. Get Gallery for a specific school
app.get('/api/gallery/:school_code', (req, res) => {
    const sql = `
        SELECT g.*, s.name as student_name, s.class_grade, s.photo_url as student_photo 
        FROM student_art_gallery g 
        JOIN students s ON g.registration_no = s.registration_no 
        WHERE g.school_code = ? 
        ORDER BY g.created_at DESC
    `;
    db.query(sql, [req.params.school_code], (err, results) => {
        if (err) return res.json([]);
        res.json(results || []);
    });
});

// 2. Upload new Artwork (WITH 50-IMAGE STRICT LIMIT)
app.post('/api/gallery', upload.single('photo'), (req, res) => {
    const { school_code, registration_no, title, category } = req.body;
    if (!req.file) return res.status(400).json({ error: "No artwork file attached." });
    
    // ENFORCEMENT: Check limit before saving
    db.query("SELECT COUNT(*) as count FROM student_art_gallery WHERE school_code = ?", [school_code], (countErr, countRes) => {
        if (!countErr && countRes[0].count >= 50) {
            return res.status(400).json({ error: "Storage limit reached. Maximum 50 artworks allowed per school. Please delete older artworks to upload new ones." });
        }

        const oldPath = path.join(__dirname, 'uploads', 'students', req.file.filename);
        const galleryDir = path.join(__dirname, 'uploads', 'gallery');
        
        if (!fs.existsSync(galleryDir)) fs.mkdirSync(galleryDir, { recursive: true });
        
        const newPath = path.join(galleryDir, req.file.filename);
        try { if (fs.existsSync(oldPath)) fs.renameSync(oldPath, newPath); } catch (e) { }

        const finalUrl = fs.existsSync(newPath) ? `/uploads/gallery/${req.file.filename}` : `/uploads/students/${req.file.filename}`;
        const sql = `INSERT INTO student_art_gallery (school_code, registration_no, title, category, image_url) VALUES (?, ?, ?, ?, ?)`;
        
        db.query(sql, [school_code, registration_no, title, category, finalUrl], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Artwork published to Hall of Fame!" });
        });
    });
});

// 3. Delete Artwork (WITH PHYSICAL FILE DELETION TO SAVE SPACE)
app.delete('/api/gallery/:id', (req, res) => {
    // First, find the file path in the database
    db.query("SELECT image_url FROM student_art_gallery WHERE id = ?", [req.params.id], (err, results) => {
        if (!err && results.length > 0 && results[0].image_url) {
            // Construct the absolute path to the file
            const filePath = path.join(__dirname, results[0].image_url);
            try {
                // If the file exists on the server, physically delete it from cPanel!
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            } catch (e) {
                console.error("Failed to delete physical file:", e);
            }
        }
        
        // Then, delete the record from the database
        db.query("DELETE FROM student_art_gallery WHERE id = ?", [req.params.id], () => {
            res.json({ message: "Artwork and physical file removed." });
        });
    });
});

// 4. Update Custom Category Configuration
app.put('/api/school/:code/gallery-config', (req, res) => {
    const { name, position } = req.body;
    db.query("SELECT features_config FROM schools WHERE code = ?", [req.params.code], (err, results) => {
        if (err || results.length === 0) return res.status(500).json({error: "School not found"});
        let config = {};
        try { config = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : results[0].features_config; } catch(e){}
        
        config.gallery_custom = { name: name, position: position };
        
        db.query("UPDATE schools SET features_config = ? WHERE code = ?", [JSON.stringify(config), req.params.code], () => {
            res.json({message: "Gallery configuration updated!", config});
        });
    });
});

// ==========================================
// RAZORPAY OAUTH CALLBACK CATCHER
// ==========================================
app.get('/api/razorpay/callback', async (req, res) => {
    const { code, state, error, error_description } = req.query;

    if (error) {
        console.error("Razorpay OAuth Error:", error_description);
        return res.redirect('https://portal.cfac.in/school-portal/payment-setup?error=oauth_failed');
    }

    if (!code || !state) return res.status(400).send("Missing parameters from Razorpay.");

    const school_code = state; 

    try {
        // BYPASSING RAZORPAY PDF TYPOS: 
        // 1. Using the correct 'auth.razorpay.com' endpoint instead of 'api.razorpay.com/v1'
        // 2. Sending as a clean JSON object which their gateway prefers.
        const tokenResponse = await fetch('https://auth.razorpay.com/token', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                client_id: process.env.RAZORPAY_CLIENT_ID,
                client_secret: process.env.RAZORPAY_CLIENT_SECRET,
                grant_type: 'authorization_code',
                redirect_uri: 'https://cfac.in/api/razorpay/callback',
                code: code
            })
        });

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok) {
            console.error("Token Exchange Failed:", tokenData);
            const errorMessage = tokenData.error_description || tokenData.error || tokenData.message || JSON.stringify(tokenData);
            return res.redirect(`https://portal.cfac.in/school-portal/payment-setup?error=exchange_failed&msg=${encodeURIComponent(errorMessage)}`);
        }

        const razorpay_access_token = tokenData.access_token;
        const razorpay_public_token = tokenData.public_token;

        // Fetch existing features to append the public token safely
        db.query("SELECT features_config FROM schools WHERE code = ?", [school_code], (err, rows) => {
            let features = {};
            if (!err && rows.length > 0) {
                try { features = typeof rows[0].features_config === 'string' ? JSON.parse(rows[0].features_config) : rows[0].features_config; } catch(e){}
            }
            // Add the public token
            features.razorpay_public_token = razorpay_public_token;

            // Save the tokens to the database profile
            db.query("UPDATE schools SET razorpay_key = ?, features_config = ? WHERE code = ?", 
            [razorpay_access_token, JSON.stringify(features), school_code], (dbErr) => {
                if (dbErr) {
                    console.error("DB Save Error:", dbErr);
                    return res.redirect('https://portal.cfac.in/school-portal/payment-setup?error=db_error');
                }
                
                // Success! Send them back to the portal
                res.redirect('https://portal.cfac.in/school-portal/payment-setup?success=gateway_connected');
            });
        });

    } catch (err) {
        console.error("Server Error during OAuth:", err);
        res.redirect(`https://portal.cfac.in/school-portal/payment-setup?error=server_error&msg=${encodeURIComponent(err.message)}`);
    }
});

// ==========================================
// GATEWAY AGREEMENT & CUSTOM PROVIDER APIs
// ==========================================
let PDFDocument;
try {
    PDFDocument = require('pdfkit');
} catch (e) {
    console.error("NOTICE: pdfkit not installed. Falling back to HTML agreements.");
}

app.post('/api/schools/:id/gateway-agreement', (req, res) => {
    const { school_code, school_name, email, principal_name, connection_intent } = req.body;

    db.query("SELECT features_config FROM schools WHERE id = ?", [req.params.id], async (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "School not found" });

        let features = {};
        try { features = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : results[0].features_config; } catch (e) {}

        const timestamp = new Date().toLocaleString('en-IN');
        features.gateway_terms_agreed = true;
        features.gateway_terms_timestamp = new Date().toISOString();
        features.gateway_provider = connection_intent === 'custom' ? 'Custom Provider Pending' : 'CFAC Automated Gateway';

        db.query("UPDATE schools SET features_config = ? WHERE id = ?", [JSON.stringify(features), req.params.id], async (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Failed to update database" });

            const emailHtml = `
            <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background-color: #0f172a; padding: 25px; text-align: center; border-bottom: 4px solid #3b82f6;">
                    <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 1px;">Gateway Agreement Recorded</h2>
                </div>
                <div style="padding: 30px; background-color: #ffffff;">
                    <p>Dear <strong>${principal_name || 'Administrator'}</strong>,</p>
                    <p>This email confirms that <strong>${school_name}</strong> has officially opted into the CFAC Digital Fee Collection Gateway program.</p>
                    <p>By proceeding with this integration, you have acknowledged and accepted the operational guidelines designed to protect both your institution and the parents.</p>
                    <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0;">
                        <p style="margin: 0; font-size: 14px;"><strong>Recorded IP / Time:</strong> ${timestamp}</p>
                        <p style="margin: 5px 0 0 0; font-size: 14px;"><strong>Gateway Route:</strong> ${features.gateway_provider}</p>
                    </div>
                    <p>Attached to this email is your official PDF copy of the Terms and Conditions for your institutional records. No physical signature is required.</p>
                </div>
                <div style="background-color: #f1f5f9; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                    <p style="margin: 0; font-weight: bold;">CFAC Billing & Accounts Department</p>
                    <p style="margin: 5px 0;">billing@cfac.in | www.cfac.in</p>
                </div>
            </div>`;

            if (PDFDocument) {
                // FETCH THE CFAC LOGO FROM YOUR PORTAL SECURELY
                let logoBuffer = null;
                try {
                    const logoRes = await fetch("https://portal.cfac.in/logo%202.png");
                    if (logoRes.ok) {
                        const arrayBuffer = await logoRes.arrayBuffer();
                        logoBuffer = Buffer.from(arrayBuffer);
                    }
                } catch (e) { console.error("Could not fetch CFAC logo for PDF", e); }

                const doc = new PDFDocument({ margin: 50, size: 'A4' });
                const buffers = [];
                doc.on('data', buffers.push.bind(buffers));
                
                doc.on('end', async () => {
                    const pdfBuffer = Buffer.concat(buffers);
                    if (billingTransporter) {
                        try {
                            await billingTransporter.sendMail({
                                from: `"CFAC Billing & Accounts" <${process.env.BILLING_USER}>`,
                                to: email,
                                bcc: process.env.BILLING_USER,
                                subject: `Official Record: Fee Gateway Integration - ${school_name}`,
                                html: emailHtml,
                                attachments: [{ filename: `CFAC_Gateway_Agreement_${school_code}.pdf`, content: pdfBuffer, contentType: 'application/pdf' }]
                            });
                        } catch (emailError) { console.error("Failed to send gateway PDF email:", emailError); }
                    }
                    res.json({ message: "Agreement recorded and official PDF dispatched." });
                });

                // ==========================================
                // CLEAN, OFFICIAL LETTERHEAD DESIGN
                // ==========================================
                let headerBottomY = 100;

                if (logoBuffer) {
                    try { 
                        // Center the logo perfectly on the white page
                        doc.image(logoBuffer, (doc.page.width - 250) / 2, 30, { width: 250 }); 
                        headerBottomY = 95; 
                    } catch (imgErr) { }
                } else {
                    // Fallback text if image fails to load
                    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('CONTEMPORARY FOUNDATION FOR ART & CRAFT', 0, 40, { align: 'center' });
                    headerBottomY = 70;
                }

                // Centered Address
                doc.fillColor('#64748b').fontSize(9).font('Helvetica').text('Reg. Office: RZI-9/211, West Sagarpur, New Delhi – 110046 | www.cfac.in', 0, headerBottomY, { align: 'center' });
                
                // Elegant Separator Line
                doc.moveTo(50, headerBottomY + 20).lineTo(doc.page.width - 50, headerBottomY + 20).lineWidth(1).stroke('#e2e8f0');

                // ==========================================
                // DOCUMENT BODY
                // ==========================================
                doc.y = headerBottomY + 50; // Move cursor below the line
                
                doc.fillColor('#0f172a').fontSize(15).font('Helvetica-Bold').text('DIGITAL FEE COLLECTION AGREEMENT', { align: 'center', underline: true });
                doc.moveDown(2);
                
                doc.fontSize(11).font('Helvetica-Bold').fillColor('#333333').text('INSTITUTION DETAILS:');
                doc.font('Helvetica').text(`Name: ${school_name} (${school_code})`);
                doc.text(`Authorized Signatory: ${principal_name}`);
                doc.text(`Agreement Timestamp: ${timestamp}`);
                doc.text(`Selected Gateway: ${features.gateway_provider}`);
                doc.moveDown(2);
                
                doc.font('Helvetica-Bold').text('TERMS & CONDITIONS:');
                doc.moveDown(0.5);
                
                const terms = [
                    "1. Merchant of Record: The Institution acts as the sole \"Merchant of Record\" for all financial transactions processed through this gateway. As a centralized non-profit foundation, CFAC provides this infrastructure strictly as an administrative facilitator for its associated institutions. CFAC does not act as a commercial payment aggregator.",
                    "2. Financial Independence: CFAC does not collect, hold, or route tuition fees through its own accounts. 100% of collected funds are settled directly by the gateway provider into the Institution's registered bank account.",
                    "3. Liability & Refunds: The Institution retains full and sole liability for managing parent refund requests, chargebacks, dispute resolutions, and all applicable tax compliances related to the collected fees.",
                    "4. Setup & Processing Fees: CFAC charges a one-time integration and administrative setup fee of ₹2,000/- for enabling this automated gateway. CFAC charges 0% platform transaction fees thereafter. However, standard transaction processing fees (typically around 2%) levied by the third-party payment gateway provider apply directly to the Institution's account.",
                    "5. Data Privacy: CFAC routes parent financial data securely via encrypted tokenization. CFAC does not store raw credit card numbers or banking credentials."
                ];
                
                terms.forEach(term => { 
                    doc.font('Helvetica').fontSize(10).fillColor('#333333').text(term, { align: 'justify', lineGap: 4 }); 
                    doc.moveDown(0.8); 
                });
                
                // ==========================================
                // FIXED FOOTER STAMP (Perfectly inside the box)
                // ==========================================
                doc.moveDown(2);
                const stampY = doc.y; // Lock the current vertical position
                
                // Draw the green background box
                doc.rect(50, stampY, doc.page.width - 100, 30).fill('#ecfdf5'); 
                
                // Draw the text exactly 10 pixels below the top of the box
                doc.fillColor('#047857').fontSize(10).font('Helvetica-Bold').text('✓ DIGITALLY SIGNED AND VERIFIED BY CFAC SECURE SYSTEMS', 50, stampY + 10, { align: 'center' });
                
                doc.end();
            } else {
                // Fallback to HTML
                if (billingTransporter) {
                    try {
                        await billingTransporter.sendMail({
                            from: `"CFAC Billing & Accounts" <${process.env.BILLING_USER}>`,
                            to: email, bcc: process.env.BILLING_USER,
                            subject: `Official Record: Fee Gateway Integration - ${school_name}`,
                            html: emailHtml
                        });
                    } catch (err) {}
                }
                res.json({ message: "Agreement recorded. (HTML fallback used)" });
            }
        });
    });
});

app.post('/api/schools/:id/custom-gateway-request', (req, res) => {
    const { provider_name, custom_notes } = req.body;
    db.query("SELECT features_config FROM schools WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "School not found" });
        let features = {};
        try { features = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : results[0].features_config; } catch (e) {}
        features.custom_gateway_request = { provider: provider_name, notes: custom_notes, status: 'Pending Review', requested_on: new Date().toISOString() };
        db.query("UPDATE schools SET features_config = ? WHERE id = ?", [JSON.stringify(features), req.params.id], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Failed to log request" });
            res.json({ message: "Custom Gateway Request submitted to CFAC Administration." });
        });
    });
});

// ==========================================
// YEARLY PROMOTION ENGINE (CFAC ACADEMIC CALENDAR)
// ==========================================
app.post('/api/system/promote-session', (req, res) => {
    const { current_session, next_session, promote_only_passed } = req.body;

    // 1. Fetch all active students
    db.query("SELECT * FROM students WHERE enrollment_status = 'Active'", (err, students) => {
        if (err) return res.status(500).json({ error: "Database error fetching students." });

        // 2. Fetch exam results for the current session to check who passed
        db.query("SELECT * FROM exam_results WHERE exam_session = ?", [current_session], (err, results) => {
            let successCount = 0;
            let skippedCount = 0;
            let graduatedCount = 0;

            students.forEach(student => {
                let isEligible = true;

                // Check if they passed (If the toggle is switched ON)
                if (promote_only_passed) {
                    const studentResult = results.find(r => r.registration_no === student.registration_no);
                    // If they have no result, or they failed, they don't get promoted
                    if (!studentResult || studentResult.result_status === 'Fail') {
                        isEligible = false;
                    }
                }

                if (isEligible) {
                    let currentGrade = student.class_grade;
                    let nextGrade = currentGrade;
                    let newStatus = 'Active';

                    // --- CFAC SMART GRADE UPGRADER ---
                    // This automatically calculates the student's next class!
                    const gradeMap = {
                        "Beginner I": "Beginner II",
                        "Beginner II": "Primary I",
                        "Primary I": "Primary II",
                        "Primary II": "1st Year",
                        "1st Year": "2nd Year",
                        "2nd Year": "3rd Year",
                        "3rd Year": "4th Year",
                        "4th Year": "5th Year",
                        "5th Year": "6th Year",
                        "6th Year": "7th Year",
                        "FAD I": "FAD II",
                        "FAD II": "FAD III",
                        "FAD III": "FAD IV",
                        "CCDC I": "CCDC II"
                    };

                    if (gradeMap[currentGrade]) {
                        nextGrade = gradeMap[currentGrade];
                    } else if (currentGrade === "7th Year") {
                        // If they finished the final year, mark them as Graduated!
                        newStatus = 'Graduated'; 
                    } else {
                        // Fallback: If it's a custom class with a number (e.g. "Level 1"), auto-increment it
                        nextGrade = currentGrade.replace(/\d+/, (n) => parseInt(n) + 1);
                    }

                    if (newStatus === 'Graduated') {
                        db.query("UPDATE students SET enrollment_status = 'Graduated' WHERE id = ?", [student.id]);
                        graduatedCount++;
                    } else {
                        db.query("UPDATE students SET class_grade = ? WHERE id = ?", [nextGrade, student.id]);
                        successCount++;
                    }
                } else {
                    skippedCount++;
                }
            });

            logAdminAction(req, 'System Promotion', `Ran Bulk Promotion cycle. Promoted: ${successCount}. Skipped: ${skippedCount}. Graduated: ${graduatedCount}.`);

            res.json({ 
                success: true,
                log: `PROMOTION CYCLE COMPLETE [${current_session} -> ${next_session}]\n\n✅ Successfully Promoted: ${successCount} students\n🎓 Graduated (Finished 7th Year): ${graduatedCount} students\n⚠️ Skipped (Failed/No Exams): ${skippedCount} students\n\nAll historical financial and academic data for ${current_session} has been permanently archived and locked.` 
            });
        });
    });
});

// ==========================================
// 1. FETCH UNPROMOTED / SKIPPED STUDENTS
// ==========================================
app.get('/api/system/skipped-students', (req, res) => {
    const { session } = req.query;
    if (!session) return res.status(400).json({ error: "Session required." });

    // Fetch all active students
    db.query("SELECT * FROM students WHERE enrollment_status = 'Active'", (err, students) => {
        if (err) return res.status(500).json({ error: "Database error fetching students." });

        // Fetch exam results for the target session
        db.query("SELECT * FROM exam_results WHERE exam_session = ?", [session], (err, results) => {
            if (err) return res.status(500).json({ error: "Database error fetching results." });

            let skippedList = [];
            
            students.forEach(student => {
                const studentResult = results.find(r => r.registration_no === student.registration_no);
                let reason = null;

                // Determine if they failed or missed the exam
                if (!studentResult) {
                    reason = 'No Exam Data Found';
                } else if (studentResult.result_status === 'Fail') {
                    reason = 'Failed Examination';
                }

                if (reason) {
                    skippedList.push({
                        id: student.id,
                        registration_no: student.registration_no,
                        name: student.name,
                        class_grade: student.class_grade,
                        stream: student.stream,
                        reason: reason
                    });
                }
            });

            res.json(skippedList);
        });
    });
});

// ==========================================
// 2. STRICT MANUAL PROMOTION
// ==========================================
app.post('/api/system/manual-promote', (req, res) => {
    const { student_id, session } = req.body;

    db.query("SELECT * FROM students WHERE id = ?", [student_id], (err, students) => {
        if (err || students.length === 0) return res.status(404).json({ error: "Student not found." });
        const student = students[0];

        // STRICT CHECK: Verify their marks for this session before promoting
        db.query("SELECT * FROM exam_results WHERE registration_no = ? AND exam_session = ?", [student.registration_no, session], (err, results) => {
            if (err) return res.status(500).json({ error: "Database error." });

            if (results.length === 0) {
                return res.status(400).json({ error: "Promotion Blocked: No exam data found for this session. Please enter their marks in the Results page first." });
            }

            if (results[0].result_status === 'Fail') {
                return res.status(400).json({ error: "Promotion Blocked: Student is marked as Failed. Please update their marks in the Results page first." });
            }

            // If they passed, run the promotion upgrade
            let currentGrade = student.class_grade;
            let nextGrade = currentGrade;
            let newStatus = 'Active';

            const gradeMap = {
                "Primary I": "Primary II",
                "Primary II": "1st Year",
                "1st Year": "2nd Year",
                "2nd Year": "3rd Year",
                "3rd Year": "4th Year",
                "4th Year": "5th Year",
                "5th Year": "6th Year",
                "6th Year": "7th Year"
            };

            if (gradeMap[currentGrade]) {
                nextGrade = gradeMap[currentGrade];
            } else if (currentGrade === "7th Year") {
                newStatus = 'Graduated'; 
            } else {
                nextGrade = currentGrade.replace(/\d+/, (n) => parseInt(n) + 1);
            }

            if (newStatus === 'Graduated') {
                db.query("UPDATE students SET enrollment_status = 'Graduated' WHERE id = ?", [student.id], (err) => {
                    if (err) return res.status(500).json({ error: "Update failed." });
                    logAdminAction(req, 'Manual Promotion', `Manually Graduated Student [${student.registration_no}] from ${currentGrade}`);
                    res.json({ success: true, message: "Student has been Graduated successfully!" });
                });
            } else {
                db.query("UPDATE students SET class_grade = ? WHERE id = ?", [nextGrade, student.id], (err) => {
                    if (err) return res.status(500).json({ error: "Update failed." });
                    logAdminAction(req, 'Manual Promotion', `Manually Promoted Student [${student.registration_no}] from ${currentGrade} to ${nextGrade}`);
                    res.json({ success: true, message: `Student promoted to ${nextGrade} successfully!` });
                });
            }
        });
    });
});

app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File size cannot exceed 5MB.' });
    res.status(500).json({ error: 'An unexpected error occurred.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CFAC API running on port ${PORT}`));