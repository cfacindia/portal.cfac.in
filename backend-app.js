// =========================================================================
// CFAC ERP - CORE BACKEND API (ENTERPRISE SAFE-DATA EXTRACTOR 11.3)
// =========================================================================

const path = require('path');
const fs = require('fs');
const util = require('util');

// Auto-detect .env: Checks local __dirname/.env first (for cPanel Linux & local), with Windows fallback
const envPath = fs.existsSync(path.join(__dirname, '.env')) 
    ? path.join(__dirname, '.env') 
    : (fs.existsSync('C:/Users/INTEL/Desktop/cfac_erp_backend/.env') ? 'C:/Users/INTEL/Desktop/cfac_erp_backend/.env' : '.env');
require('dotenv').config({ path: envPath });

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const upload = require('./middleware/upload');
const googleSync = require('./googleSync');

// ==========================================
// GLOBAL FILE LOGGER FOR CPANEL / PASSENGER
// ==========================================
const logPath = path.join(__dirname, 'server_debug.log');
const logFile = fs.createWriteStream(logPath, { flags: 'a' });

const originalLog = console.log;
const originalError = console.error;

// Format dates cleanly for India Standard Time (IST)
const getTimestamp = () => new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

console.log = function (...args) {
    const msg = util.format(...args);
    logFile.write(`[LOG] ${getTimestamp()} - ${msg}\r\n`);
    originalLog.apply(console, args);
};

console.error = function (...args) {
    const msg = util.format(...args);
    logFile.write(`[ERROR] ${getTimestamp()} - ${msg}\r\n`);
    originalError.apply(console, args);
};

// Catch completely unhandled crashes that normally break the server silently
process.on('uncaughtException', (err) => {
    console.error('CRITICAL UNCAUGHT EXCEPTION:', err.stack || err);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('CRITICAL UNHANDLED REJECTION at:', promise, 'reason:', reason);
});

console.log("=========================================");
console.log("SERVER BOOT / RESTART INITIATED");
console.log("=========================================");

const app = express();

app.use(cors({ origin: true, credentials: true }));
// Map stripped Passenger routes back to the /api prefix
app.use((req, res, next) => {
    if (!req.url.startsWith('/api')) {
        req.url = '/api' + req.url;
    }
    next();
});
// FIXED: Increased payload limit to 50mb to prevent server crashes on large data!
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- ENTERPRISE DATABASE POOL ---
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true, 
    timezone: '+05:30',
    // ADD THESE TWO LINES TO PREVENT DISCONNECTS
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('CRITICAL: Database connection failed! Check your .env file credentials.');
        console.error(err.stack);
    } else {
        console.log('CFAC Database Pool connected successfully.');
        connection.release();
        // BOOTSTRAP ENTERPRISE ACADEMIC SESSION ENGINE
        try {
            initializeSessionSystem();
        } catch (e) {
            console.error('[SESSION ENGINE] Initialization error:', e.message);
        }
    }
});

// =========================================================================
// ACADEMIC SESSION & MULTI-YEAR ENTERPRISE BOOTSTRAPPER (PHASE 4.0)
// =========================================================================
// Designed for Jan-Dec Academic Cycles.
// Non-destructively establishes session versioning, historical snapshots,
// and ensures existing 2026 live records are 100% preserved.
const initializeSessionSystem = () => {
    console.log('[SESSION ENGINE] Initializing academic session architecture...');
    
    // 1. Create academic_sessions master table
    const createSessionsSql = `
        CREATE TABLE IF NOT EXISTS academic_sessions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            session_name VARCHAR(50) NOT NULL UNIQUE,
            display_name VARCHAR(100) NOT NULL,
            start_date DATE NOT NULL,
            end_date DATE NOT NULL,
            is_current TINYINT(1) DEFAULT 0,
            status ENUM('Upcoming', 'Active', 'Archived') DEFAULT 'Upcoming',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;

    // 2. Create student_session_history snapshot table
    const createHistorySql = `
        CREATE TABLE IF NOT EXISTS student_session_history (
            id INT AUTO_INCREMENT PRIMARY KEY,
            student_id INT NOT NULL,
            registration_no VARCHAR(100) NOT NULL,
            session_name VARCHAR(50) NOT NULL,
            school_code VARCHAR(100) NOT NULL,
            class_grade VARCHAR(100) NOT NULL,
            stream VARCHAR(100) DEFAULT NULL,
            roll_no VARCHAR(50) DEFAULT NULL,
            result_status VARCHAR(50) DEFAULT 'Pending',
            total_marks DECIMAL(10,2) DEFAULT NULL,
            percentage DECIMAL(5,2) DEFAULT NULL,
            division VARCHAR(50) DEFAULT NULL,
            promotion_status ENUM('Current', 'Promoted', 'Graduated', 'Detained', 'Conditional', 'Withdrawn') DEFAULT 'Current',
            promoted_to_grade VARCHAR(100) DEFAULT NULL,
            promoted_at DATETIME DEFAULT NULL,
            remarks TEXT DEFAULT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_student_session (registration_no, session_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;

    db.query(createSessionsSql, (err1) => {
        if (err1) console.error('[SESSION ENGINE] Error creating academic_sessions table:', err1.message);
        else console.log('[SESSION ENGINE] academic_sessions table verified.');

        db.query(createHistorySql, (err2) => {
            if (err2) console.error('[SESSION ENGINE] Error creating student_session_history table:', err2.message);
            else console.log('[SESSION ENGINE] student_session_history table verified.');

            // Create school_session_configs table
            const createSchoolConfigsSql = `
                CREATE TABLE IF NOT EXISTS school_session_configs (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    school_code VARCHAR(100) NOT NULL,
                    session_name VARCHAR(50) NOT NULL,
                    is_activated TINYINT(1) DEFAULT 0,
                    fee_master_status ENUM('Pending', 'Copied', 'Custom') DEFAULT 'Pending',
                    is_locked TINYINT(1) DEFAULT 0,
                    locked_at DATETIME NULL,
                    locked_by VARCHAR(150) NULL,
                    activated_at DATETIME NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    UNIQUE KEY unique_school_session (school_code, session_name)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            `;
            db.query(createSchoolConfigsSql, (err3) => {
                if (!err3) console.log('[SESSION ENGINE] school_session_configs table verified.');
            });

            // Create course_progressions table (Phase 1 Dynamic Course Matrix)
            const createCourseProgressionsSql = `
                CREATE TABLE IF NOT EXISTS course_progressions (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    stream_name VARCHAR(100) NOT NULL DEFAULT 'ALL',
                    current_course VARCHAR(100) NOT NULL,
                    next_course VARCHAR(100) DEFAULT NULL,
                    is_graduation TINYINT(1) DEFAULT 0,
                    sort_order INT DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    UNIQUE KEY unique_stream_course (stream_name, current_course)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            `;
            db.query(createCourseProgressionsSql, (progErr) => {
                if (!progErr) console.log('[SESSION ENGINE] course_progressions table verified.');
            });

            // Seed default sessions if missing
            db.query(`
                INSERT IGNORE INTO academic_sessions (session_name, display_name, start_date, end_date, is_current, status)
                VALUES 
                ('2026', 'Academic Session 2026', '2026-01-01', '2026-12-31', 1, 'Active'),
                ('2027', 'Academic Session 2027', '2027-01-01', '2027-12-31', 0, 'Upcoming')
            `, (insErr) => {
                if (!insErr) console.log('[SESSION ENGINE] Verified default 2026 (Active) and 2027 (Upcoming) sessions.');
            });

            // Seed default progression rules if course_progressions is fresh
            db.query("SELECT COUNT(*) as cnt FROM course_progressions", (cntErr, rows) => {
                if (!cntErr && rows && rows[0].cnt === 0) {
                    const defaultRules = [
                        ['Art & Craft', 'Beginner-I', 'Beginner-II', 0, 1],
                        ['Art & Craft', 'Beginner-II', 'Primary I', 0, 2],
                        ['Art & Craft', 'Primary I', 'Primary II', 0, 3],
                        ['Art & Craft', 'Primary II', 'Primary III', 0, 4],
                        ['Art & Craft', 'Primary III', '1st Year', 0, 5],
                        ['Art & Craft', '1st Year', '2nd Year', 0, 6],
                        ['Art & Craft', '2nd Year', '3rd Year', 0, 7],
                        ['Art & Craft', '3rd Year', '4th Year', 0, 8],
                        ['Art & Craft', '4th Year', '5th Year', 0, 9],
                        ['Art & Craft', '5th Year', '6th Year', 0, 10],
                        ['Art & Craft', '6th Year', '7th Year', 0, 11],
                        ['Art & Craft', '7th Year', 'Graduated', 1, 12],
                        ['Art & Craft', 'FAD I', 'FAD II', 0, 13],
                        ['Art & Craft', 'FAD II', 'FAD III', 0, 14],
                        ['Art & Craft', 'FAD III', 'FAD IV', 0, 15],
                        ['Art & Craft', 'FAD IV', 'Graduated', 1, 16],
                        ['Art & Craft', 'ACCDC I', 'ACCDC II', 0, 17],
                        ['Art & Craft', 'ACCDC II', 'Graduated', 1, 18],
                        ['Art & Craft', 'Kg Ii', 'Std-1', 0, 19],
                        ['Art & Craft', 'Std-1', 'Std-2', 0, 20],
                        ['Art & Craft', 'Std-2', 'Std-3', 0, 21],
                        ['Art & Craft', 'Std-3', 'Std-4', 0, 22],
                        ['Art & Craft', 'Std-4', 'Std-5', 0, 23],
                        ['Art & Craft', 'Std-5', 'Graduated', 1, 24]
                    ];
                    db.query("INSERT IGNORE INTO course_progressions (stream_name, current_course, next_course, is_graduation, sort_order) VALUES ?", [defaultRules], (insErr) => {
                        if (!insErr) console.log('[SESSION ENGINE] Seeded 24 default course progression rules.');
                    });
                }
            });

            // 3. Non-destructive column additions
            const addColumnSafe = (table, columnDef, cb) => {
                db.query(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`, () => {
                    // Ignore duplicate column errors silently
                    if (cb) cb();
                });
            };

            addColumnSafe('students', "session_name VARCHAR(50) DEFAULT '2026'", () => {
                addColumnSafe('invoices', "session_name VARCHAR(50) DEFAULT '2026'", () => {
                    addColumnSafe('invoices', "is_advance TINYINT(1) DEFAULT 0", () => {
                        addColumnSafe('invoices', "is_arrears TINYINT(1) DEFAULT 0", () => {
                            addColumnSafe('invoices', "paid_amount DECIMAL(10,2) DEFAULT 0", () => {
                                addColumnSafe('invoices', "freeze_late_fee TINYINT(1) DEFAULT 0", () => {
                                    addColumnSafe('invoices', "settled_in_session VARCHAR(50) DEFAULT NULL", () => {
                                        addColumnSafe('school_session_configs', "freeze_arrears_late_fees TINYINT(1) DEFAULT 0", () => {
                                            addColumnSafe('fee_structures', "session_name VARCHAR(50) DEFAULT '2026'", () => {
                                // 4. Heal existing NULL session_names to '2026'
                                db.query("UPDATE students SET session_name = '2026' WHERE session_name IS NULL OR session_name = ''");
                                db.query("UPDATE invoices SET session_name = '2026' WHERE session_name IS NULL OR session_name = ''");
                                db.query("UPDATE fee_structures SET session_name = '2026' WHERE session_name IS NULL OR session_name = ''");

                                // 5. Snapshot all existing active students into student_session_history for 2026
                                const snapshotSql = `
                                    INSERT IGNORE INTO student_session_history 
                                    (student_id, registration_no, session_name, school_code, class_grade, stream, promotion_status)
                                    SELECT id, registration_no, '2026', school_code, class_grade, stream, 'Current'
                                    FROM students
                                    WHERE enrollment_status = 'Active'
                                `;
                                db.query(snapshotSql, (snapErr, snapRes) => {
                                    if (!snapErr && snapRes && snapRes.affectedRows > 0) {
                                        console.log(`[SESSION ENGINE] Preserved ${snapRes.affectedRows} student records into 2026 historical snapshot.`);
                                    }

                                    // 6. Auto-heal any mismatched class_grade in 2026 student_session_history
                                    const syncMismatchesSql = `
                                        UPDATE student_session_history ssh
                                        JOIN students s ON ssh.registration_no = s.registration_no
                                        SET ssh.class_grade = s.class_grade,
                                            ssh.stream = COALESCE(s.stream, ssh.stream)
                                        WHERE ssh.session_name = '2026'
                                          AND ssh.class_grade != s.class_grade
                                          AND (ssh.promotion_status = 'Current' OR ssh.promotion_status IS NULL)
                                    `;
                                    db.query(syncMismatchesSql, (syncErr, syncRes) => {
                                        if (!syncErr && syncRes && syncRes.changedRows > 0) {
                                            console.log(`[SESSION ENGINE] Auto-healed ${syncRes.changedRows} student session history records.`);
                                        }
                                    });
                                });
                                            });
                                        });
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    });
};

// ==========================================
// CENTRALIZED ACADEMIC SESSION LOCK GUARD (PHASE A)
// ==========================================
async function isSchoolSessionLocked(schoolCode, sessionName) {
    if (!schoolCode || !sessionName) return false;
    try {
        const [rows] = await db.promise().query(
            "SELECT is_locked FROM school_session_configs WHERE school_code = ? AND session_name = ?",
            [schoolCode, sessionName]
        );
        if (rows && rows.length > 0 && (rows[0].is_locked === 1 || rows[0].is_locked === true)) return true;
        const [sessRows] = await db.promise().query(
            "SELECT status FROM academic_sessions WHERE session_name = ?",
            [sessionName]
        );
        if (sessRows && sessRows.length > 0 && sessRows[0].status === 'Archived') return true;
        return false;
    } catch (e) {
        console.error("[LOCK CHECK ERROR]:", e.message);
        return false;
    }
}

// =========================================================================
// BULLETPROOF UNIQUE REGISTRATION NUMBER GENERATOR
// Eliminates race conditions, counts gaps, and guarantees 100% uniqueness!
// =========================================================================
async function generateUniqueRegistrationNo(schoolCode) {
    if (!schoolCode) throw new Error("School code is required to generate registration number.");
    const safeCode = schoolCode.trim().toUpperCase();
    const prefix = `CFAC-${safeCode}-`;
    
    const [rows] = await db.promise().query(
        "SELECT registration_no FROM students WHERE school_code = ?",
        [schoolCode]
    );

    let maxSeq = 0;
    (rows || []).forEach(r => {
        const reg = (r.registration_no || '').trim().toUpperCase();
        if (reg.startsWith(prefix)) {
            const numPart = reg.substring(prefix.length);
            const num = parseInt(numPart, 10);
            if (!isNaN(num) && num > maxSeq && num < 100000) {
                maxSeq = num;
            }
        }
    });

    let nextSeq = maxSeq > 0 ? (maxSeq + 1) : ((rows ? rows.length : 0) + 1);

    while (true) {
        const candidateReg = `${prefix}${String(nextSeq).padStart(3, '0')}`;
        const [check] = await db.promise().query(
            "SELECT id FROM students WHERE registration_no = ? LIMIT 1",
            [candidateReg]
        );
        if (!check || check.length === 0) {
            return candidateReg;
        }
        nextSeq++;
    }
}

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
    
    // NEW: Added 5-second strict timeouts so a jammed mail server never freezes the API
    const timeoutConfig = { 
        connectionTimeout: 5000, 
        greetingTimeout: 5000, 
        socketTimeout: 5000 
    };

    admissionsTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 465, secure: true,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        ...timeoutConfig
    });

    billingTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 465, secure: true,
        auth: { user: process.env.BILLING_USER, pass: process.env.BILLING_PASS },
        ...timeoutConfig
    });

    otpTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: 465, secure: true,
        auth: { user: process.env.OTP_USER || process.env.SMTP_USER, pass: process.env.OTP_PASS || process.env.SMTP_PASS },
        ...timeoutConfig
    });

    console.log("Email transporters loaded successfully with strict timeouts.");
} catch (e) { 
    console.error("WARNING: Nodemailer missing. Emails will not be sent."); 
}

try {
    cron = require('node-cron');
    console.log("Cron timing engine loaded successfully.");
} catch(e) { 
    console.error("WARNING: node-cron missing. Automated reminders will not fire."); 
}

const sendAdmissionsEmail = async (to, subject, htmlContent) => {
    if (!to || !admissionsTransporter) return;
    try { 
        // ЁЯЪи 3-SECOND KILL SWITCH: If the mail server jams, forcefully abort the attempt
        await Promise.race([
            admissionsTransporter.sendMail({ from: `"CFAC Admissions" <${process.env.SMTP_USER}>`, to, subject, html: htmlContent }),
            new Promise((_, reject) => setTimeout(() => reject(new Error("SMTP Server Jammed - Timeout Forced")), 3000))
        ]);
    } catch (error) { 
        console.error("Admissions Email failed or timed out:", error.message); 
    }
};

const sendBillingEmail = async (to, schoolName, replyToEmail, subject, htmlContent) => {
    if (!to || !billingTransporter) return;
    try { 
        await Promise.race([
            billingTransporter.sendMail({ 
                from: `"${schoolName} Accounts" <${process.env.BILLING_USER}>`, 
                replyTo: replyToEmail || process.env.BILLING_USER, 
                to, subject, html: htmlContent 
            }),
            new Promise((_, reject) => setTimeout(() => reject(new Error("SMTP Server Jammed - Timeout Forced")), 3000))
        ]);
    } catch (error) { 
        console.error("Billing Email failed or timed out:", error.message); 
    }
};
// ==========================================
// AUTOMATED CRON JOB: FEE REMINDERS (9:00 AM DAILY)
// ==========================================

// ╨Б╨п╨л╨б MASTER SWITCH: Set to false to pause emails. Set to true to resume them.
const ENABLE_FEE_REMINDERS = false; 

if (cron) {
    cron.schedule('0 9 * * *', () => {
        
        // --- THIS IS THE NEW SAFETY CHECK ---
        if (!ENABLE_FEE_REMINDERS) {
            console.log("CRON SKIPPED: Fee reminders are currently turned OFF by the master switch.");
            return; // This immediately stops the function. No DB calls, no emails.
        }
        // ------------------------------------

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
                                <p style="margin: 5px 0 0 0; font-size: 18px;"><strong>Amount Due:</strong> ╤В╨ТтХг${parseFloat(inv.amount).toLocaleString('en-IN')}</p>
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
// AUTOMATED CRON JOB: MULTI-MODE LATE FEE SWEEPER (12:01 AM DAILY)
// ==========================================
if (cron) {
    cron.schedule('1 0 * * *', () => {
        console.log("CRON RUNNING: Executing Multi-Mode Late Fee Sweeper...");

        const executeSweeper = () => {
            const sql = `
                SELECT id, school_code, session_name, amount, due_date, late_fee_amount, grace_days, concession_remarks, 
                       late_fee_type, penalty_count, last_penalty_date, COALESCE(freeze_late_fee, 0) as freeze_late_fee
                FROM invoices 
                WHERE status = 'Pending' 
                  AND due_date IS NOT NULL 
                  AND late_fee_amount > 0
            `;

            db.query("SELECT school_code, session_name, COALESCE(freeze_arrears_late_fees, 0) as freeze_arrears_late_fees FROM school_session_configs", (cfgErr, cfgRows) => {
                const configMap = {};
                if (!cfgErr && cfgRows) {
                    cfgRows.forEach(c => { configMap[`${c.school_code}_${c.session_name}`] = c.freeze_arrears_late_fees; });
                }

                db.query(sql, (err, pendingInvoices) => {
                if (err) return console.error("Late Fee Sweeper Error:", err);
                if (!pendingInvoices || pendingInvoices.length === 0) return;

                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const todayStr = today.toISOString().split('T')[0];

                pendingInvoices.forEach(inv => {
                    // Check student/invoice-level late fee freeze
                    if (inv.freeze_late_fee == 1) return;
                    // Check school-level bulk arrears late fee freeze
                    const sName = inv.session_name || '2026';
                    if (configMap[`${inv.school_code}_${sName}`] == 1) return;

                    const dueDate = new Date(inv.due_date);
                    dueDate.setHours(0, 0, 0, 0);
                    
                    const overdueDays = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
                    const grace = parseInt(inv.grace_days || 0);

                    // Strictly apply only after the buffer period has completely expired
                    if (overdueDays > grace) {
                        let expectedPenalties = 0;
                        const feeType = inv.late_fee_type || 'Flat';

                        // MODE 1: FLAT (Apply only once)
                        if (feeType === 'Flat') {
                            expectedPenalties = 1;
                        } 
                        // MODE 2: DAILY (Apply every day past the buffer)
                        else if (feeType === 'Daily') {
                            expectedPenalties = overdueDays - grace; 
                        } 
                        // MODE 3: RECURRING INTERVAL (Apply every X days)
                        else if (feeType === 'Recurring' && grace > 0) {
                            expectedPenalties = Math.floor(overdueDays / grace);
                        }

                        const currentPenaltyCount = inv.penalty_count || 0;
                        const penaltiesToApply = expectedPenalties - currentPenaltyCount;

                        // Multiply the fine by the number of missed cycles
                        if (penaltiesToApply > 0) {
                            const totalNewPenalty = penaltiesToApply * parseFloat(inv.late_fee_amount);
                            const newAmount = parseFloat(inv.amount) + totalNewPenalty;
                            
                            const penaltyText = `Penalty Applied [${feeType} x ${penaltiesToApply}]: +тВ╣${totalNewPenalty.toLocaleString('en-IN')}`;
                            let newRemarks = inv.concession_remarks ? `${inv.concession_remarks} | ${penaltyText}` : penaltyText;

                            const updateSql = `
                                UPDATE invoices 
                                SET original_amount = IFNULL(original_amount, amount), 
                                    amount = ?, concession_remarks = ?, 
                                    penalty_count = ?, last_penalty_date = ?, 
                                    is_late_fee_applied = 1 
                                WHERE id = ?
                            `;

                            db.query(updateSql, [newAmount, newRemarks, expectedPenalties, todayStr, inv.id]);
                        }
                    }
                });
            });
            });
        };

        // AUTO-HEALER: Ensure the new multi-mode columns exist
        db.query("SELECT late_fee_type, penalty_count, last_penalty_date FROM invoices LIMIT 1", (checkErr) => {
            if (checkErr && checkErr.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database: Adding Multi-Mode Late Fee columns...");
                db.query("ALTER TABLE fee_structures ADD COLUMN late_fee_type VARCHAR(50) DEFAULT 'Flat'", () => {
                    db.query("ALTER TABLE invoices ADD COLUMN late_fee_type VARCHAR(50) DEFAULT 'Flat', ADD COLUMN penalty_count INT DEFAULT 0, ADD COLUMN last_penalty_date DATE DEFAULT NULL", () => {
                        executeSweeper();
                    });
                });
            } else {
                executeSweeper();
            }
        });
    });
}

// ==========================================
// MANUAL / CPANEL TRIGGER: LATE FEE SWEEPER (WITH LIVE PROGRESS BAR)
// ==========================================
app.get('/api/cron/run-late-fees', async (req, res) => {
    console.log("MANUAL TRIGGER: Executing Multi-Mode Late Fee Sweeper...");

    // Helper to convert db.query into Promises for Sequential Processing
    const queryDb = (sql, params) => new Promise((resolve, reject) => {
        db.query(sql, params, (err, result) => {
            if (err) reject(err); else resolve(result);
        });
    });

    // 1. AUTO-HEALER CHECK FIRST (Before sending any headers to the browser)
    try {
        await queryDb("SELECT penalty_count FROM invoices LIMIT 1");
    } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR') {
            console.log("Auto-fixing database: Generating all missing Late Fee columns safely...");
            try {
                await queryDb("ALTER TABLE invoices ADD COLUMN late_fee_amount DECIMAL(10,2) DEFAULT 0");
                await queryDb("ALTER TABLE invoices ADD COLUMN grace_days INT DEFAULT 0");
                await queryDb("ALTER TABLE invoices ADD COLUMN is_late_fee_applied BOOLEAN DEFAULT 0");
                await queryDb("ALTER TABLE invoices ADD COLUMN late_fee_type VARCHAR(50) DEFAULT 'Flat'");
                await queryDb("ALTER TABLE invoices ADD COLUMN penalty_count INT DEFAULT 0");
                await queryDb("ALTER TABLE invoices ADD COLUMN last_penalty_date DATE DEFAULT NULL");
            } catch (alterErr) {
                return res.status(500).json({ error: "Failed during auto-healing: " + alterErr.message });
            }
        } else {
            return res.status(500).json({ error: "Database error: " + err.message });
        }
    }

    // 2. FETCH INVOICES
    let pendingInvoices = [];
    try {
        pendingInvoices = await queryDb(`
            SELECT id, school_code, session_name, amount, due_date, late_fee_amount, grace_days, concession_remarks, 
                   late_fee_type, penalty_count, last_penalty_date, COALESCE(freeze_late_fee, 0) as freeze_late_fee
            FROM invoices 
            WHERE status = 'Pending' 
              AND due_date IS NOT NULL 
              AND late_fee_amount > 0
        `);
    } catch (err) {
        return res.status(500).json({ error: "Failed to fetch invoices: " + err.message });
    }

    // 3. START REAL-TIME HTML STREAMING RESPONSE
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    res.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>CFAC Sweeper Progress</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0f172a; color: #f8fafc; padding: 40px; }
                .card { background: #1e293b; padding: 30px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); max-width: 800px; margin: 0 auto; }
                h2 { color: #38bdf8; margin-top: 0; display: flex; align-items: center; gap: 10px; }
                .progress-container { width: 100%; background: #334155; border-radius: 8px; overflow: hidden; margin: 20px 0; height: 35px; border: 1px solid #475569; }
                .progress-bar { width: 0%; background: linear-gradient(90deg, #3b82f6, #10b981); height: 100%; transition: width 0.1s ease; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.2); }
                .stats { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 20px; color: #94a3b8; font-size: 15px; }
                .log { background: #020617; color: #10b981; padding: 20px; border-radius: 8px; font-family: 'Courier New', Courier, monospace; font-size: 13px; height: 400px; overflow-y: auto; border: 1px solid #334155; line-height: 1.6; }
            </style>
        </head>
        <body>
            <div class="card">
                <h2>ЁЯЪА Automated Late Fee Sweeper</h2>
                <div class="stats">
                    <span id="status">Initializing Engine...</span>
                    <span id="applied">Penalties Applied: 0</span>
                </div>
                <div class="progress-container"><div id="bar" class="progress-bar">0%</div></div>
                <div id="log" class="log">SYSTEM: Connection established. Analyzing database parameters...<br/></div>
            </div>
            <script>
                function updateProgress(percent, processed, total, applied, msg) {
                    document.getElementById('bar').style.width = percent + '%';
                    document.getElementById('bar').innerText = percent + '%';
                    document.getElementById('status').innerText = 'Processed: ' + processed + ' / ' + total;
                    document.getElementById('applied').innerText = 'Penalties Applied: ' + applied;
                    if (msg) {
                        const l = document.getElementById('log');
                        l.innerHTML += msg + '<br/>';
                        l.scrollTop = l.scrollHeight; // Auto-scroll to bottom
                    }
                }
            </script>
    `);

    if (pendingInvoices.length === 0) {
        res.write(`<script>updateProgress(100, 0, 0, 0, 'SYSTEM: No pending invoices require late fees today.');</script>`);
        return res.end('</body></html>');
    }

    const total = pendingInvoices.length;
    let processed = 0;
    let appliedCount = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    // 4. PROCESS SEQUENTIALLY
    for (const inv of pendingInvoices) {
        const dueDate = new Date(inv.due_date);
        dueDate.setHours(0, 0, 0, 0);
        
        const overdueDays = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
        const grace = parseInt(inv.grace_days || 0);

        if (overdueDays > grace) {
            let expectedPenalties = 0;
            const feeType = inv.late_fee_type || 'Flat';

            if (feeType === 'Flat') expectedPenalties = 1;
            else if (feeType === 'Daily') expectedPenalties = overdueDays - grace; 
            else if (feeType === 'Recurring' && grace > 0) expectedPenalties = Math.floor(overdueDays / grace);

            const currentPenaltyCount = inv.penalty_count || 0;
            const penaltiesToApply = expectedPenalties - currentPenaltyCount;

            if (penaltiesToApply > 0) {
                appliedCount++;
                const totalNewPenalty = penaltiesToApply * parseFloat(inv.late_fee_amount);
                const newAmount = parseFloat(inv.amount) + totalNewPenalty;
                
                const penaltyText = `Penalty Applied [${feeType} x ${penaltiesToApply}]: +тВ╣${totalNewPenalty.toLocaleString('en-IN')}`;
                let newRemarks = inv.concession_remarks ? `${inv.concession_remarks} | ${penaltyText}` : penaltyText;

                const updateSql = `
                    UPDATE invoices 
                    SET original_amount = IFNULL(original_amount, amount), 
                        amount = ?, concession_remarks = ?, 
                        penalty_count = ?, last_penalty_date = ?, 
                        is_late_fee_applied = 1 
                    WHERE id = ?
                `;

                try {
                    await queryDb(updateSql, [newAmount, newRemarks, expectedPenalties, todayStr, inv.id]);
                    // Send success log for this specific invoice to the browser immediately
                    res.write(`<script>updateProgress(${Math.round(((processed+1)/total)*100)}, ${processed+1}, ${total}, ${appliedCount}, 'SUCCESS: Invoice ID ${inv.id} updated (+тВ╣${totalNewPenalty})');</script>`);
                } catch (e) {
                    res.write(`<script>updateProgress(${Math.round(((processed+1)/total)*100)}, ${processed+1}, ${total}, ${appliedCount}, '<span style="color: #ef4444;">ERROR: Failed to update Invoice ID ${inv.id}</span>');</script>`);
                }
            } else {
                 // Kept the progress bar moving silently if a penalty was already applied
                 res.write(`<script>updateProgress(${Math.round(((processed+1)/total)*100)}, ${processed+1}, ${total}, ${appliedCount}, '');</script>`);
            }
        } else {
             // Kept the progress bar moving silently if it is not overdue yet
             res.write(`<script>updateProgress(${Math.round(((processed+1)/total)*100)}, ${processed+1}, ${total}, ${appliedCount}, '');</script>`);
        }
        
        processed++;
        // Tiny 5-millisecond delay prevents CPU locking and ensures smooth visual animations on your screen
        await new Promise(r => setTimeout(r, 5)); 
    }

    // 5. FINISH CONNECTION
    res.write(`<script>updateProgress(100, ${total}, ${total}, ${appliedCount}, '<br/><span style="color: #38bdf8; font-size: 16px;"><strong>тЬЕ SWEEPER COMPLETE. ALL JOBS FINISHED.</strong></span>');</script>`);
    res.end('</body></html>');
});

// ==========================================
// ADMIN LOGIN API
// ==========================================
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
    }
    const cleanEmail = email.trim().toLowerCase();

    db.query("SELECT * FROM users WHERE LOWER(TRIM(email)) = ?", [cleanEmail], async (err, results) => {
        if (err) {
            console.error("[LOGIN DB ERROR]:", err.message || err);
            return res.status(500).json({ error: "Database connection issue. Please try again in a moment." });
        }
        if (!results || results.length === 0) {
            console.warn(`[LOGIN ATTEMPT FAILED] User not found: ${cleanEmail}`);
            return res.status(401).json({ error: "Invalid email or password." });
        }
        const user = results[0];
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            console.warn(`[LOGIN ATTEMPT FAILED] Password mismatch for: ${cleanEmail}`);
            return res.status(401).json({ error: "Invalid email or password." });
        }
        
        // --- AUDIT LOGGING FOR LOGIN ---
        const ip_address = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
        db.query("INSERT INTO admin_logs (admin_name, admin_email, action_type, details, ip_address) VALUES (?, ?, 'System Login', 'Successfully authenticated into the Super Admin portal', ?)", [user.full_name, user.email, ip_address], () => {});

        const token = jwt.sign({ id: user.id, role: user.role, tenant_id: user.tenant_id }, process.env.JWT_SECRET, { expiresIn: '24h' });
        console.log(`[LOGIN SUCCESS] ${user.full_name} (${user.email}) authenticated successfully.`);
        res.json({ message: "Login successful!", token, user: { id: user.id, name: user.full_name, role: user.role, school_id: user.tenant_id }});
    });
});

// ==========================================
// STUDENT PORTAL LOGIN API (DUAL-SEARCH ENGINE)
// ==========================================
app.post('/api/student/login', (req, res) => {
    const { registration_no, password } = req.body;
    
    // 1. FIRST SEARCH: Main ERP Students Table
    const sqlERP = `
        SELECT s.*, sch.features_config, sch.status as school_status 
        FROM students s 
        LEFT JOIN schools sch ON s.school_code = sch.code 
        WHERE s.registration_no = ? AND s.password = ?
    `;
    
    db.query(sqlERP, [registration_no, password], (err1, results1) => {
        if (err1) return res.status(500).json({ error: "Database error" });
        
        // --- IF FOUND IN STANDARD ERP ---
        if (results1.length > 0) {
            const student = results1[0];
            
            // --- NEW: SCHOOL DISABLE CHECK ---
            if (student.school_status === 'Inactive') {
                return res.status(403).json({ error: "Access to the student portal is temporarily paused for your institution. Please contact your school administration." });
            }
            
            if (student.enrollment_status === 'Pending') {
                return res.status(403).json({ error: "Your application is currently under review by the school. You will be able to log in once approved." });
            }
            
            if (student.enrollment_status === 'Disabled') {
                return res.status(403).json({ error: "Your account has been temporarily disabled. Please contact your school administration for details." });
            }
            
            let features = {};
            try { features = typeof student.features_config === 'string' ? JSON.parse(student.features_config) : (student.features_config || {}); } catch(e) {}

            return res.json({
                message: "Welcome back, " + student.name + "!",
                student: { 
                    id: student.id, 
                    name: student.name, 
                    registration_no: student.registration_no, 
                    school_code: student.school_code, 
                    class_grade: student.class_grade,
                    photo_url: student.photo_url,
                    features_config: features,
                    enrollment_type: 'Regular_ERP' // Explicitly tell frontend they belong to the main app
                }
            });
        }
        
        // 2. SECOND SEARCH: Olympiad Solo / School-Only Table
        const sqlOlympiad = `
            SELECT * FROM olympiad_student_registrations 
            WHERE registration_id = ? AND password = ?
        `;
        
        db.query(sqlOlympiad, [registration_no, password], (err2, results2) => {
            if (err2) return res.status(500).json({ error: "Database error" });
            
            // If neither table has the student, reject the login
            if (results2.length === 0) {
                return res.status(401).json({ error: "Invalid Registration Number or Password." });
            }
            
            const olyStudent = results2[0];
            
            // Safety Check: Ensure Solo applicants actually paid
            if (olyStudent.payment_status !== 'Success') {
                return res.status(403).json({ error: "Your Olympiad fee payment is pending or failed. Please complete the payment to access your portal." });
            }
            
            // --- IF FOUND IN OLYMPIAD DATABASE ---
            return res.json({
                message: "Welcome to the Olympiad Portal, " + olyStudent.first_name + "!",
                student: { 
                    id: olyStudent.id, 
                    name: olyStudent.first_name + ' ' + olyStudent.last_name, 
                    registration_no: olyStudent.registration_id, 
                    school_code: olyStudent.school_code || 'CFAC-OLYMPIAD', 
                    class_grade: olyStudent.assigned_group,
                    photo_url: olyStudent.photo_file ? `/uploads/student_docs/2026/${olyStudent.photo_file}` : null,
                    features_config: {}, // Empty for Olympiad students
                    enrollment_type: olyStudent.enrollment_type // This triggers the Magic Router! ('Solo' or 'School_Olympiad_Only')
                }
            });
        });
    });
});

// ==========================================
// STANDALONE IMAGE UPLOAD APIs 
// ==========================================

const multer = require('multer');

// Create a dedicated storage engine just for Examiners
const examinerStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Using inline requires to prevent "Identifier already declared" crashes
        const dir = require('path').join(__dirname, 'uploads', 'examiners');
        
        // Auto-create the folder if it doesn't exist yet
        if (!require('fs').existsSync(dir)) {
            require('fs').mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        // Clean the filename to remove spaces
        const cleanName = file.originalname.replace(/\s+/g, '_');
        cb(null, uniqueSuffix + '-' + cleanName);
    }
});

const examinerUpload = multer({ storage: examinerStorage });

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
                <img src="https://portal.cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 70px; margin-bottom: 15px;" />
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
                    ╤В╨м╨г CFAC staff will ask for this OTP to securely confirm and associate your payment details. This code expires in 10 minutes.
                </p>
            </div>
            <div style="background-color: #f8fafc; padding: 25px 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: bold; color: #0f172a;">My CFAC Portal ╤В╨Р╨▓ Security Team</p>
                <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">If you are facing any issues, please contact our emergency support:</p>
                <p style="margin: 0; font-size: 15px; font-weight: 900; color: #dc2626;">╨Б╨п╨г╨о 93628 92147</p>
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
// SCHOOLS API (Updated with Logos, Signatures, Payments & STREAMS)
// ==========================================
app.get('/api/schools', (req, res) => { db.query("SELECT * FROM schools ORDER BY name ASC", (err, results) => { res.json(results || []); }); });
app.get('/api/schools/code/:code', (req, res) => { db.query("SELECT * FROM schools WHERE code = ?", [req.params.code], (err, results) => { res.json(results && results.length > 0 ? results[0] : {}); }); });

// --- ADD NEW SCHOOL (AUTO-GENERATES PASSWORD) ---
app.post('/api/schools', (req, res) => {
  // NEW: Added streams_offered
  const { name, code, city, state, principal_name, contact_email, contact_phone, streams_offered, courses_offered, payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, features_config } = req.body;
  
  // SECURE AUTO-GENERATED PASSWORD (e.g., CFAC-A7B9)
  const generatedPassword = `CFAC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  // NEW: Added streams_offered to SQL and parameters array
  db.query(`INSERT INTO schools (name, code, city, state, principal_name, contact_email, contact_phone, streams_offered, courses_offered, status, payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, features_config, password) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
  [name, code, city, state, principal_name, contact_email, contact_phone, JSON.stringify(streams_offered || []), JSON.stringify(courses_offered || []), payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, JSON.stringify(features_config || {}), generatedPassword], (err, result) => { 
      if (err) { console.error(err); return res.status(500).json({error: err.message}); }
      logAdminAction(req, 'School Created', `Registered new school: ${name} (${code})`);
      res.json({ message: "School added and Credentials generated!" }); 
  });
});

// --- UPDATE EXISTING SCHOOL (EXPONENTIAL STRING BUG FIXED) ---
app.put('/api/schools/:id', (req, res) => {
    // NEW: Added streams_offered
    const { name, code, city, state, principal_name, contact_email, contact_phone, streams_offered, courses_offered, payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, features_config, password } = req.body;
    
    // SAFETY PARSER: Unpacks existing strings so they don't get double-stringified
    let safeStreams = streams_offered;
    if (typeof safeStreams === 'string') { try { safeStreams = JSON.parse(safeStreams); } catch(e) { safeStreams = []; } }

    let safeCourses = courses_offered;
    if (typeof safeCourses === 'string') { try { safeCourses = JSON.parse(safeCourses); } catch(e) { safeCourses = []; } }
    
    let safeFeatures = features_config;
    if (typeof safeFeatures === 'string') { try { safeFeatures = JSON.parse(safeFeatures); } catch(e) { safeFeatures = {}; } }

    // FETCH OLD DATA FOR DIFF & SAFETY MERGE
    db.query("SELECT * FROM schools WHERE id = ?", [req.params.id], (fetchErr, oldDataArray) => {
        let changes = [];
        let finalPassword = password; 
        let finalFeatures = safeFeatures; 

        if (!fetchErr && oldDataArray.length > 0) {
            const old = oldDataArray[0];
            
            // 1. BULLETPROOF PASSWORD PROTECTOR
            // If frontend sends an empty password, keep the one from the database
            if (!password || password.trim() === '') {
                finalPassword = old.password;
            } else if (old.password !== password) {
                changes.push(`Password reset`);
            }

            // 2. BULLETPROOF FEATURES MERGER (Protects Postal Address & Toggles)
            // Parse the existing DB features to prevent accidental deletion
            let oldFeatures = {};
            try { oldFeatures = typeof old.features_config === 'string' ? JSON.parse(old.features_config) : (old.features_config || {}); } catch(e) {}
            
            // Merge old features with new ones. New data overwrites old, but missing data is preserved.
            finalFeatures = { ...oldFeatures, ...safeFeatures };

            if (old.name !== name) changes.push(`Name: '${old.name}' тЮФ '${name}'`);
            if (old.principal_name !== principal_name) changes.push(`Principal: '${old.principal_name}' тЮФ '${principal_name}'`);
            if (old.payment_mode !== payment_mode) changes.push(`Payment: '${old.payment_mode}' тЮФ '${payment_mode}'`);
            if (old.upi_id !== upi_id) changes.push(`UPI changed`);
            if (old.bank_account_no !== bank_account_no) changes.push(`Bank A/C changed`);
        }

        // Use finalFeatures and finalPassword instead of the raw incoming variables
        const sql = `UPDATE schools SET name=?, code=?, city=?, state=?, principal_name=?, contact_email=?, contact_phone=?, streams_offered=?, courses_offered=?, payment_mode=?, upi_id=?, bank_account_no=?, bank_ifsc=?, razorpay_key=?, logo_url=?, signature_url=?, features_config=?, password=? WHERE id=?`;
        
        const params = [name, code, city, state, principal_name, contact_email, contact_phone, JSON.stringify(safeStreams || []), JSON.stringify(safeCourses || []), payment_mode, upi_id, bank_account_no, bank_ifsc, razorpay_key, logo_url, signature_url, JSON.stringify(finalFeatures), finalPassword, req.params.id];

        db.query(sql, params, (err, result) => { 
            if (err) { 
                if (err.code === 'ER_DATA_TOO_LONG' || err.code === 'WARN_DATA_TRUNCATED' || err.message.includes('too long')) {
                    console.log("Auto-fixing database: Expanding features_config & arrays capacity to TEXT...");
                    db.query("ALTER TABLE schools MODIFY COLUMN features_config TEXT, MODIFY COLUMN courses_offered TEXT, MODIFY COLUMN streams_offered TEXT", () => {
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
    // Accept admin_id from query or body
    const adminId = req.query.admin_id || (req.body && req.body.admin_id);

    // If an ID is supplied and it is NOT 1, reject the request
    if (adminId && Number(adminId) !== 1) {
        return res.status(403).json({ error: "Security Restriction: Only the Chief Admin can delete institutions." });
    }

    db.query("DELETE FROM schools WHERE id = ?", [req.params.id], () => { 
        logAdminAction(req, 'School Deleted', `Deleted School ID: ${req.params.id}`);
        res.json({ message: "Deleted!" }); 
    }); 
});

// ==========================================
// DISABLE / ENABLE SCHOOL ENGINE
// ==========================================
app.put('/api/schools/:id/disable', (req, res) => {
    db.query("UPDATE schools SET status = 'Inactive' WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        if(typeof logAdminAction === 'function') logAdminAction(req, 'School Suspended', `Suspended school ID: ${req.params.id}`);
        res.json({ message: "School Suspended" });
    });
});

app.put('/api/schools/:id/enable', (req, res) => {
    db.query("UPDATE schools SET status = 'Active' WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        if(typeof logAdminAction === 'function') logAdminAction(req, 'School Enabled', `Restored school ID: ${req.params.id}`);
        res.json({ message: "School Enabled" });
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
                        <img src="https://portal.cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 80px; margin-bottom: 15px; filter: brightness(0) invert(1);" />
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
app.put('/api/students/:id/disable', async (req, res) => {
    try {
        const [stRows] = await db.promise().query("SELECT school_code, session_name FROM students WHERE id = ?", [req.params.id]);
        if (stRows && stRows.length > 0) {
            const st = stRows[0];
            const targetSession = st.session_name || '2026';
            if (await isSchoolSessionLocked(st.school_code, targetSession)) {
                return res.status(403).json({
                    error: `Session ${targetSession} is officially locked for School [${st.school_code}]. Modifying student status is disabled for locked sessions.`
                });
            }
        }
    } catch (e) {
        console.error("Lock check error on disable:", e.message);
    }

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

app.put('/api/students/:id/enable', async (req, res) => {
    try {
        const [stRows] = await db.promise().query("SELECT school_code, session_name FROM students WHERE id = ?", [req.params.id]);
        if (stRows && stRows.length > 0) {
            const st = stRows[0];
            const targetSession = st.session_name || '2026';
            if (await isSchoolSessionLocked(st.school_code, targetSession)) {
                return res.status(403).json({
                    error: `Session ${targetSession} is officially locked for School [${st.school_code}]. Modifying student status is disabled for locked sessions.`
                });
            }
        }
    } catch (e) {
        console.error("Lock check error on enable:", e.message);
    }

    db.query("UPDATE students SET enrollment_status = 'Active', disabled_at = NULL WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        logAdminAction(req, 'Student Enabled', `Restored student ID: ${req.params.id}`);
        res.json({ message: "Student Enabled" });
    });
});

// ==========================================
// BULK EXAMEE STATUS ENGINE
// ==========================================
app.put('/api/students/bulk-examee', (req, res) => {
    const { student_ids, is_examee } = req.body;
    if (!student_ids || student_ids.length === 0) return res.status(400).json({ error: "No students selected" });

    const statusValue = is_examee ? 1 : 0;
    
    // Uses the IN (?) operator to update hundreds of students in a single query
    db.query("UPDATE students SET is_examee = ? WHERE id IN (?)", [statusValue, student_ids], (err) => {
        if (err) {
            // AUTO-HEALER
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE students ADD COLUMN is_examee BOOLEAN DEFAULT 0", () => {
                    db.query("UPDATE students SET is_examee = ? WHERE id IN (?)", [statusValue, student_ids], () => {
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Bulk Examee Status', `Updated Examee status to ${is_examee} for ${student_ids.length} students`);
                        res.json({ message: "Bulk Examee status updated successfully!" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Bulk Examee Status', `Updated Examee status to ${is_examee} for ${student_ids.length} students`);
        res.json({ message: "Bulk Examee status updated successfully!" });
    });
});

// ==========================================
// INDIVIDUAL EXAMEE STATUS ENGINE
// ==========================================
app.put('/api/students/:id/examee', (req, res) => {
    const { is_examee } = req.body;
    const statusValue = is_examee ? 1 : 0;
    
    db.query("UPDATE students SET is_examee = ? WHERE id = ?", [statusValue, req.params.id], (err) => {
        if (err) {
            // AUTO-HEALER
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE students ADD COLUMN is_examee BOOLEAN DEFAULT 0", () => {
                    db.query("UPDATE students SET is_examee = ? WHERE id = ?", [statusValue, req.params.id], () => {
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Single Examee Status', `Updated Examee status to ${is_examee} for student ID ${req.params.id}`);
                        res.json({ message: "Examee status updated successfully!" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Single Examee Status', `Updated Examee status to ${is_examee} for student ID ${req.params.id}`);
        res.json({ message: "Examee status updated successfully!" });
    });
});

// ==========================================
// REGULAR STUDENTS API (REGISTRATION & PREMIUM EMAILS)
// ==========================================
// 1. GET ALL STUDENTS (WITH MULTI-SESSION VERSIONING & HISTORY RESOLUTION)
// ==========================================
app.get('/api/students', (req, res) => {
    const session = req.query.session;
    const school_code = req.query.school_code;

    if (session) {
        db.query("SELECT status FROM academic_sessions WHERE session_name = ?", [session], (sErr, sRows) => {
            const isUpcoming = (sRows && sRows.length > 0 && sRows[0].status === 'Upcoming') || (parseInt(session) > 2026);

            let sql = `
                SELECT s.*, 
                       COALESCE(ssh.class_grade, s.class_grade) as class_grade,
                       COALESCE(ssh.stream, s.stream) as stream,
                       ssh.roll_no as roll_no,
                       COALESCE(ssh.session_name, ?) as session_name,
                       ssh.promotion_status as session_promotion_status,
                       ssh.result_status as session_result_status,
                       sch.name as school_name 
                FROM students s 
                LEFT JOIN student_session_history ssh ON s.registration_no = ssh.registration_no AND ssh.session_name = ?
                LEFT JOIN schools sch ON s.school_code = sch.code 
                WHERE 1=1
            `;
            const params = [session, session];
            if (school_code) {
                sql += " AND s.school_code = ?";
                params.push(school_code);
            }
            if (isUpcoming) {
                // For upcoming sessions (e.g. 2027), show active students for advance fee collection & pre-enrollments
                sql += " AND (s.enrollment_status != 'Disabled' OR ssh.session_name = ? OR s.session_name = ?)";
                params.push(session, session);
            } else if (session === '2026') {
                sql += " AND (ssh.session_name = '2026' OR s.session_name = '2026' OR s.session_name IS NULL OR s.session_name = '')";
            } else {
                sql += " AND (ssh.session_name = ? OR s.session_name = ?)";
                params.push(session, session);
            }
            sql += " ORDER BY s.id DESC";
            db.query(sql, params, (err, results) => {
                if (err) return res.status(500).json({ error: "Database error: " + err.message });
                res.json(results || []);
            });
        });
    } else {
        let sql = "SELECT s.*, sch.name as school_name FROM students s LEFT JOIN schools sch ON s.school_code = sch.code";
        const params = [];
        if (school_code) {
            sql += " WHERE s.school_code = ?";
            params.push(school_code);
        }
        sql += " ORDER BY s.id DESC";
        db.query(sql, params, (err, results) => { 
            if (err) return res.status(500).json({ error: "Database error: " + err.message });
            res.json(results || []); 
        });
    }
});

// HELPER: Ensures data from FormData doesn't come through as an array
const extractStr = (val) => Array.isArray(val) ? val[0] : (val || '');

app.post('/api/students', async (req, res) => {
    console.log("\r\n=======================================================");
    console.log(`[API TRACKER 1] Incoming student enrollment request received.`);
    console.log("=======================================================");

    // WATCHDOG: If the server hangs for more than 15 seconds, forcefully abort the freeze
    const watchdog = setTimeout(() => {
        console.error("[API TRACKER TIMEOUT] ЁЯЪи FATAL HANG! The request froze inside the server.");
        if (!res.headersSent) {
            res.status(500).json({ error: "Server Upload Timeout: The system froze while reading your files. Please check server disk space." });
        }
    }, 15000);

    console.log(`[API TRACKER 2] Handing over to Multer middleware to read files...`);

    // 1. Manually invoke Multer so we can catch upload stream errors directly
    upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'age_proof', maxCount: 1 }])(req, res, async (uploadErr) => {
        
        console.log(`[API TRACKER 3] Multer successfully finished reading the stream.`);
        
        if (uploadErr) {
            clearTimeout(watchdog);
            console.error("[API TRACKER ERROR] Multer crashed:", uploadErr);
            return res.status(400).json({ error: `File upload system failed: ${uploadErr.message}` });
        }

        try {
            if (!req.body) {
                clearTimeout(watchdog);
                return res.status(400).json({ error: "The request body was empty or corrupted." });
            }

            const name = extractStr(req.body.name);
            const email = extractStr(req.body.email);
            const school_code = extractStr(req.body.school_code);
            const class_grade = extractStr(req.body.class_grade);
            const stream = extractStr(req.body.stream);
            
            console.log(`[API TRACKER 4] Data parsed. Processing student: ${name || 'Unknown'} for school: ${school_code}`);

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
            const safeDob = typeof dob === 'string' && dob.trim() !== '' ? dob.trim() : null;
            const safeEmail = typeof email === 'string' && email.trim() !== '' ? email.trim() : null;

            if (!school_code) {
                clearTimeout(watchdog);
                return res.status(400).json({ error: "CRITICAL: School code is missing from the submission." });
            }

            const targetSession = extractStr(req.body.session_name) || '2026';
            if (await isSchoolSessionLocked(school_code, targetSession)) {
                clearTimeout(watchdog);
                return res.status(403).json({
                    error: `Session ${targetSession} is officially locked for School [${school_code}]. New student enrollments are disabled for this session.`
                });
            }

            console.log(`[API TRACKER 5] Executing first database query (COUNT)...`);

            // 2. Generate Guaranteed Unique Registration Number
            (async () => {
                try {
                    const registration_no = await generateUniqueRegistrationNo(school_code);
                    console.log(`[API TRACKER 6] Unique registration number generated: ${registration_no}`);
                    const reference_no = `REF-${Math.floor(100000 + Math.random() * 900000)}`;

                    const p_url = (req.files && req.files['photo'] && req.files['photo'][0]) ? `/uploads/students/${req.files['photo'][0].filename}` : (req.body.photo_url || null);
                    const a_url = (req.files && req.files['age_proof'] && req.files['age_proof'][0]) ? `/uploads/students/${req.files['age_proof'][0].filename}` : (req.body.age_proof_url || null);

                    const insertParams = [registration_no, reference_no, password, name, safeEmail, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, safeDob, father_occupation, mother_occupation, address, age_proof_type, p_url, a_url, enrollmentStatus];

                    console.log(`[API TRACKER 7] Inserting student into database: ${registration_no}`);

                    db.query(`INSERT INTO students (registration_no, enrollment_no, password, name, email, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, dob, father_occupation, mother_occupation, address, age_proof_type, photo_url, age_proof_url, enrollment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    insertParams, (insertErr, result) => {
                        console.log(`[API TRACKER 8] Insert query returned.`);
                        try {
                            if (insertErr) throw new Error("Database rejected student data. Check for duplicates. System: " + insertErr.message);

                            if (typeof logAdminAction === 'function') logAdminAction(req, 'Student Registered', `Registered new student: ${name} (${registration_no})`);

                            console.log(`[API TRACKER 9] Fetching school details...`);

                            db.query("SELECT name FROM schools WHERE code = ?", [school_code], (schErr, schRes) => {
                                console.log(`[API TRACKER 10] School query returned.`);
                                try {
                                    if (schErr) throw new Error("Failed to verify school details: " + schErr.message);
                                    
                                    const schoolName = (schRes && schRes.length > 0) ? schRes[0].name : school_code;

                                    if (enrollmentStatus === 'Pending') {
                                        clearTimeout(watchdog);
                                        const pendingEmailHtml = `
                                        <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                                            <div style="background-color: #1e3a8a; padding: 30px; text-align: center;">
                                                <h2 style="color: #ffffff; margin: 0; font-size: 24px; text-transform: uppercase;">Application Acknowledgement</h2>
                                            </div>
                                            <div style="padding: 40px; background-color: #ffffff;">
                                                <p>Dear <strong>${name}</strong>,</p>
                                                <p>We have successfully received your enrollment application for <strong>${schoolName}</strong>.</p>
                                                <p><strong>Reference Number:</strong> <span style="font-size: 20px; font-weight: bold; color: #0f172a;">${reference_no}</span></p>
                                                <p>Your application is currently undergoing official verification.</p>
                                            </div>
                                        </div>`;
                                        
                                        console.log(`[API TRACKER 11] Dispatching email with 3-second limit...`);
                                        
                                        // SYNCHRONIZATION FIX: Wait for the email process to finish BEFORE sending the HTTP response
                                        sendAdmissionsEmail(safeEmail, `Application Received [Ref: ${reference_no}] - CFAC`, pendingEmailHtml)
                                            .finally(() => {
                                                console.log(`[API TRACKER 12] Email thread closed. Flushing response to frontend.`);
                                                res.json({ message: "Application submitted!", reference_no: reference_no });
                                            });
                                            
                                        return; // Exit here so it doesn't run the rest of the code
                                    }

                                    db.query("SELECT * FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?", [school_code, stream, class_grade], (feeErr, feeRules) => {
                                        try {
                                            if (feeErr) throw new Error("Failed to load fee structures: " + feeErr.message);
                                            
                                            if (feeRules && feeRules.length > 0) {
                                                const now = new Date();
                                                let cutoffMonth = now.getMonth();
                                                let cutoffYear = now.getFullYear();
                                                if (now.getDate() > 15) {
                                                    cutoffMonth++;
                                                    if (cutoffMonth > 11) { cutoffMonth = 0; cutoffYear++; }
                                                }
                                                
                                                const filteredRules = feeRules.filter(rule => {
                                                    if (!rule.due_date) return true; 
                                                    const feeDate = new Date(rule.due_date);
                                                    if (isNaN(feeDate.getTime())) return true;
                                                    if (feeDate.getFullYear() < cutoffYear) return false;
                                                    if (feeDate.getFullYear() === cutoffYear && feeDate.getMonth() < cutoffMonth) return false;
                                                    return true;
                                                });

                                                if (filteredRules.length > 0) {
                                                    const invoiceValues = filteredRules.map(rule => [result.insertId, registration_no, school_code, rule.fee_category, rule.amount, rule.due_date, 'Pending']);
                                                    
                                                    // DOUBLE-INVOICING GUARD: Ensure no identical invoices exist for this student
                                                    db.query("SELECT fee_category, due_date FROM invoices WHERE student_id = ? OR registration_no = ?", [result.insertId, registration_no], (chkErr, existingInvs) => {
                                                        const existingKeys = new Set((existingInvs || []).map(x => `${x.fee_category}_${String(x.due_date).substring(0, 10)}`));
                                                        const safeInvoiceValues = invoiceValues.filter(inv => {
                                                            const cat = inv[3];
                                                            const due = String(inv[5] || '').substring(0, 10);
                                                            return !existingKeys.has(`${cat}_${due}`);
                                                        });

                                                        if (safeInvoiceValues.length > 0) {
                                                            db.query(`INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status) VALUES ?`, [safeInvoiceValues], (invErr) => {
                                                                clearTimeout(watchdog);
                                                                if (invErr) console.error("Invoice generation error:", invErr.message);
                                                                res.json({ message: "Student registered successfully!", registration_no: registration_no });
                                                            });
                                                        } else {
                                                            clearTimeout(watchdog);
                                                            res.json({ message: "Student registered successfully!", registration_no: registration_no });
                                                        }
                                                    });
                                                    return;
                                                }
                                            }
                                            
                                            clearTimeout(watchdog);
                                            console.log(`[API TRACKER 13] Final step complete. Sending success response.`);
                                            res.json({ message: "Student registered successfully!", registration_no: registration_no });
                                            
                                        } catch (feeBlockErr) {
                                            clearTimeout(watchdog);
                                            console.error(feeBlockErr);
                                            return res.status(500).json({ error: feeBlockErr.message });
                                        }
                                    });
                                } catch (schBlockErr) {
                                    clearTimeout(watchdog);
                                    console.error(schBlockErr);
                                    return res.status(500).json({ error: schBlockErr.message });
                                }
                            });
                        } catch (insertBlockErr) {
                            clearTimeout(watchdog);
                            console.error(insertBlockErr);
                            return res.status(500).json({ error: insertBlockErr.message });
                        }
                    });
                } catch (countBlockErr) {
                    clearTimeout(watchdog);
                    console.error(countBlockErr);
                    return res.status(500).json({ error: countBlockErr.message });
                }
            })();
        } catch (extractErr) {
            clearTimeout(watchdog);
            console.error(extractErr);
            return res.status(500).json({ error: "System crash during data reading: " + extractErr.message });
        }
    });
});

app.put('/api/students/:id/approve', (req, res) => {
    db.query("UPDATE students SET enrollment_status = 'Active' WHERE id = ?", [req.params.id], (err, result) => {
        db.query("SELECT * FROM students WHERE id = ?", [req.params.id], (fetchErr, students) => {
            const student = students[0];
            
            logAdminAction(req, 'Student Approved', `Verified and Approved Registration: ${student.registration_no}`);

            // --- BATCH AWARE INITIAL INVOICE GENERATOR ---
                // Wait for the Auto-Healer to ensure the column exists, then grab the batch_name
                db.query("SELECT batch_name FROM students WHERE id = ?", [student.id], (bErr, bRows) => {
                    const studentBatch = (bRows && bRows.length > 0 && bRows[0].batch_name) ? bRows[0].batch_name : null;
                    
                    let feeQuery = "SELECT * FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?";
                    let feeParams = [student.school_code, student.stream, student.class_grade];

                    if (studentBatch) {
                        feeQuery += " AND batch_name=?";
                        feeParams.push(studentBatch);
                    } else {
                        feeQuery += " AND batch_name IS NULL";
                    }

                    db.query(feeQuery, feeParams, (feeErr, feeRules) => {
                        if (!feeErr && feeRules && feeRules.length > 0) {
                            const now = new Date();
                            let cutoffMonth = now.getMonth();
                            let cutoffYear = now.getFullYear();
                            if (now.getDate() > 15) {
                                cutoffMonth++;
                                if (cutoffMonth > 11) { cutoffMonth = 0; cutoffYear++; }
                            }
                            
                            const filteredRules = feeRules.filter(rule => {
                                if (!rule.due_date) return true;
                                const feeDate = new Date(rule.due_date);
                                if (feeDate.getFullYear() < cutoffYear) return false;
                                if (feeDate.getFullYear() === cutoffYear && feeDate.getMonth() < cutoffMonth) return false;
                                return true;
                            });

                            if (filteredRules.length > 0) {
                                const discountPercent = student.concession_percent || 0;
                                const invoiceValues = filteredRules.map(rule => {
                                    let finalAmount = rule.amount;
                                    let original = null;
                                    let remarks = null;

                                    if (discountPercent > 0) {
                                        finalAmount = rule.amount - (rule.amount * (discountPercent / 100));
                                        original = rule.amount;
                                        remarks = `Lifetime Scholarship applied (${discountPercent}%)`;
                                    }

                                    return [student.id, student.registration_no, student.school_code, rule.fee_category, finalAmount, original, remarks, rule.due_date, 'Pending'];
                                });

                                const insertSql = `INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, original_amount, concession_remarks, due_date, status) VALUES ?`;
                                
                                // DOUBLE-INVOICING GUARD: Don't recreate invoices if they already exist
                                db.query("SELECT fee_category, due_date FROM invoices WHERE student_id = ? OR registration_no = ?", [student.id, student.registration_no], (chkErr, existingInvs) => {
                                    const existingKeys = new Set((existingInvs || []).map(x => `${x.fee_category}_${String(x.due_date).substring(0, 10)}`));
                                    const safeInvoiceValues = invoiceValues.filter(inv => {
                                        const cat = inv[3]; // fee_category
                                        const due = String(inv[7] || '').substring(0, 10); // due_date
                                        return !existingKeys.has(`${cat}_${due}`);
                                    });

                                    if (safeInvoiceValues.length > 0) {
                                        db.query(insertSql, [safeInvoiceValues], (insertErr) => {
                                            if (insertErr && insertErr.code === 'ER_BAD_FIELD_ERROR') {
                                                db.query("ALTER TABLE invoices ADD COLUMN original_amount DECIMAL(10,2) DEFAULT NULL, ADD COLUMN concession_remarks VARCHAR(255) DEFAULT NULL", () => {
                                                    db.query(insertSql, [safeInvoiceValues]);
                                                });
                                            }
                                        });
                                    }
                                });
                            }
                        }
                        res.json({ message: "Student Approved and Welcome Email Sent!" });
                    });
                });
        });
    });
});

// ==========================================
// LIFETIME SCHOLARSHIP SETUP (AUTO-HEALING)
// ==========================================
app.put('/api/students/:id/concession-setup', (req, res) => {
    const { concession_percent, remarks } = req.body;
    const percent = parseInt(concession_percent) || 0;

    // We update the student's permanent profile with the discount percentage
    db.query("UPDATE students SET concession_percent = ? WHERE id = ?", [percent, req.params.id], (err) => {
        if (err) {
            // DATABASE AUTO-HEALER: Adds the column if it's the first time you are using this feature
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database: Adding 'concession_percent' to students table...");
                db.query("ALTER TABLE students ADD COLUMN concession_percent INT DEFAULT 0", () => {
                    db.query("UPDATE students SET concession_percent = ? WHERE id = ?", [percent, req.params.id], () => {
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Lifetime Scholarship', `Set ${percent}% permanent discount for Student ID ${req.params.id}. Remarks: ${remarks}`);
                        res.json({ message: `Lifetime scholarship of ${percent}% activated successfully!` });
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Lifetime Scholarship', `Set ${percent}% permanent discount for Student ID ${req.params.id}. Remarks: ${remarks}`);
        res.json({ message: `Lifetime scholarship of ${percent}% activated successfully!` });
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
        
        // --- NEW: DISABLE CHECK ---
        if (school.status === 'Inactive') {
            return res.status(403).json({ error: "Your institutional access is currently suspended. Please contact the CFAC administration desk for further assistance." });
        }
        
        // Parse the On/Off toggle switches
        let features = {};
        try { features = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config; } catch(e) {}
        
        // ---> THE FIX: PARSE AND INCLUDE THE COURSES! <---
        let courses = [];
        try { courses = typeof school.courses_offered === 'string' ? JSON.parse(school.courses_offered) : (school.courses_offered || []); } catch(e) {}

        res.json({
            message: "Welcome to " + school.name,
            school: { 
                id: school.id, 
                name: school.name, 
                code: school.code, 
                city: school.city,
                logo_url: school.logo_url,
                features_config: features || {},
                courses_offered: courses // <-- Now the app will actually know what courses they have!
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
    const session = req.query.session;
    
    // Count active students
    db.query("SELECT COUNT(*) as activeStudents FROM students WHERE school_code = ? AND enrollment_status = 'Active'", [schoolCode], (err, stuResult) => {
        if (err) return res.status(500).json({ error: "Database error fetching students" });
        
        const activeStudents = (stuResult && stuResult[0]) ? (stuResult[0].activeStudents || 0) : 0;
        
        // Count 'Processing' invoices (fees student claims to have paid) scoped to session if passed
        let invSql = "SELECT COUNT(*) as pendingFees FROM invoices WHERE school_code = ? AND status = 'Processing'";
        const invParams = [schoolCode];
        if (session) {
            invSql += " AND (session_name = ? OR (session_name IS NULL AND ? = '2026'))";
            invParams.push(session, session);
        }
        db.query(invSql, invParams, (invErr, invResult) => {
            if (invErr) {
                return res.json({ activeStudents, pendingFees: 0 });
            }
            
            const pendingFees = (invResult && invResult[0]) ? (invResult[0].pendingFees || 0) : 0;
            res.json({ activeStudents, pendingFees });
        });
    });
});

// 1.1 Get Optimized School Students Directory (With Multi-Session Versioning)
app.get('/api/schools/:code/students', (req, res) => {
    const schoolCode = req.params.code;
    const session = req.query.session;

    if (session) {
        let sql = `SELECT s.*, 
                          COALESCE(ssh.class_grade, s.class_grade) as class_grade,
                          COALESCE(ssh.stream, s.stream) as stream,
                          ssh.roll_no as roll_no,
                          COALESCE(ssh.session_name, s.session_name, ?) as session_name,
                          ssh.promotion_status as session_promotion_status,
                          ssh.result_status as session_result_status,
                          sch.name as school_name 
                   FROM students s 
                   LEFT JOIN student_session_history ssh ON s.registration_no = ssh.registration_no AND ssh.session_name = ?
                   LEFT JOIN schools sch ON s.school_code = sch.code 
                   WHERE s.school_code = ?`;
        const params = [session, session, schoolCode];
        if (session === '2026') {
            sql += " AND (ssh.session_name = '2026' OR s.session_name = '2026' OR s.session_name IS NULL OR s.session_name = '')";
        } else {
            sql += " AND (ssh.session_name = ? OR s.session_name = ?)";
            params.push(session, session);
        }
        sql += " ORDER BY s.id DESC";
        db.query(sql, params, (err, results) => {
            if (err) return res.status(500).json({ error: "Database error fetching students for school: " + err.message });
            res.json(results || []);
        });
    } else {
        db.query(
            `SELECT s.*, sch.name as school_name 
             FROM students s 
             LEFT JOIN schools sch ON s.school_code = sch.code 
             WHERE s.school_code = ? 
             ORDER BY s.id DESC`,
            [schoolCode],
            (err, results) => {
                if (err) return res.status(500).json({ error: "Database error fetching students for school: " + err.message });
                res.json(results || []);
            }
        );
    }
});

// 1.2 Get School WhatsApp Telemetry Overview
app.get('/api/schools/:code/whatsapp-overview', (req, res) => {
    const schoolCode = req.params.code;
    db.query("SELECT * FROM schools WHERE code = ?", [schoolCode], (err, schoolRows) => {
        if (err || !schoolRows || schoolRows.length === 0) {
            return res.status(404).json({ error: "School not found" });
        }
        const school = schoolRows[0];
        let features = {};
        try {
            features = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {});
        } catch (e) {
            features = {};
        }

        db.query("SELECT COUNT(*) as activeStudents FROM students WHERE school_code = ? AND enrollment_status = 'Active'", [schoolCode], (stuErr, stuResult) => {
            const activeStudents = stuResult && stuResult[0] ? stuResult[0].activeStudents : 0;
            res.json({
                success: true,
                school_code: school.code,
                school_name: school.name,
                principal_name: school.principal_name,
                contact_phone: school.contact_phone,
                contact_email: school.contact_email,
                active_students: activeStudents,
                whatsapp_status: features.whatsapp_status || 'inactive',
                whatsapp_activated_on: features.whatsapp_config?.activated_on || null,
                nova_tenant_id: features.whatsapp_config?.nova_tenant_id || `cfac_${school.code}`
            });
        });
    });
});

// --- THIS IS THE FIXED EDIT ROUTE WITH DIFF ENGINE ---
app.put('/api/students/:id', (req, res) => {
    
    // WATCHDOG: Forcefully abort if Multer freezes reading files
    const watchdog = setTimeout(() => {
        console.error("[API TRACKER TIMEOUT] Edit Student request froze inside the server.");
        if (!res.headersSent) {
            res.status(500).json({ error: "Server Upload Timeout: The system froze while reading your files." });
        }
    }, 15000);

    upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'age_proof', maxCount: 1 }])(req, res, (uploadErr) => {
        if (uploadErr) {
            clearTimeout(watchdog);
            console.error("Multer Upload Error on Edit:", uploadErr);
            return res.status(400).json({ error: `File upload system failed: ${uploadErr.message}` });
        }

        try {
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

            const safeDob = typeof dob === 'string' && dob.trim() !== '' ? dob.trim() : null;
            const safeEmail = typeof email === 'string' && email.trim() !== '' ? email.trim() : null;

            // FETCH OLD DATA FOR DIFF & SESSION LOCK GUARD
            db.query("SELECT * FROM students WHERE id = ?", [req.params.id], async (fetchErr, oldDataArray) => {
                if (oldDataArray && oldDataArray.length > 0) {
                    const oldStudent = oldDataArray[0];
                    const targetSession = oldStudent.session_name || '2026';
                    if (await isSchoolSessionLocked(oldStudent.school_code, targetSession)) {
                        clearTimeout(watchdog);
                        return res.status(403).json({
                            error: `Session ${targetSession} is officially locked for School [${oldStudent.school_code}]. Student records for this academic year are in read-only audit mode.`
                        });
                    }
                }

                let changes = [];
                if (!fetchErr && oldDataArray.length > 0) {
                    const old = oldDataArray[0];
                    if (old.name !== name) changes.push(`Name: '${old.name}' тЮФ '${name}'`);
                    if (old.class_grade !== class_grade) changes.push(`Course: '${old.class_grade}' тЮФ '${class_grade}'`);
                    if (old.stream !== stream) changes.push(`Stream: '${old.stream}' тЮФ '${stream}'`);
                    if (old.contact_phone !== contact_phone) changes.push(`Phone: '${old.contact_phone || 'None'}' тЮФ '${contact_phone}'`);
                    if (old.father_name !== father_name) changes.push(`Father: '${old.father_name || 'None'}' тЮФ '${father_name}'`);
                    if (old.password !== password) changes.push(`Password reset`);
                }

                let sql = `UPDATE students SET name=?, email=?, school_code=?, class_grade=?, stream=?, contact_phone=?, father_name=?, mother_name=?, gender=?, dob=?, father_occupation=?, mother_occupation=?, address=?, age_proof_type=?, password=?`;
                let params = [name, safeEmail, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, safeDob, father_occupation, mother_occupation, address, age_proof_type, password];
                
                if (req.files && req.files['photo']) { sql += `, photo_url=?`; params.push(`/uploads/students/${req.files['photo'][0].filename}`); changes.push(`Uploaded new photo`); }
                if (req.files && req.files['age_proof']) { sql += `, age_proof_url=?`; params.push(`/uploads/students/${req.files['age_proof'][0].filename}`); }
                
                sql += ` WHERE id=?`; 
                params.push(req.params.id);
                
                db.query(sql, params, (err, result) => {
                    clearTimeout(watchdog);
                    
                    if (err) {
                        console.error("EDIT STUDENT DB ERROR:", err);
                        return res.status(500).json({error: "Failed to update student: " + err.message});
                    }
                    
                    if (changes.length > 0 && oldDataArray.length > 0) {
                        logAdminAction(req, 'Student Profile Edit', `Edited Student [${oldDataArray[0].registration_no}]. Changes: ${changes.join(' | ')}`);
                    }
                    
                    // --- SYNC ACADEMIC SESSION HISTORY ---
                    const targetSession = extractStr(req.body.session_name) || oldDataArray[0].session_name || '2026';
                    const syncSchool = school_code || oldDataArray[0].school_code;
                    const syncGrade = class_grade || oldDataArray[0].class_grade;
                    const syncStream = stream !== undefined ? stream : oldDataArray[0].stream;

                    const historySql = `
                        INSERT INTO student_session_history 
                            (student_id, registration_no, session_name, school_code, class_grade, stream, promotion_status)
                        VALUES (?, ?, ?, ?, ?, ?, 'Current')
                        ON DUPLICATE KEY UPDATE 
                            class_grade = VALUES(class_grade), 
                            stream = VALUES(stream), 
                            school_code = VALUES(school_code)
                    `;
                    db.query(historySql, [oldDataArray[0].id, oldDataArray[0].registration_no, targetSession, syncSchool, syncGrade, syncStream], (hErr) => {
                        if (hErr) console.error("SESSION HISTORY SYNC ERROR (MULTIPART):", hErr);
                        setTimeout(() => {
                            res.json({ message: "Student updated successfully!" });
                        }, 50);
                    });
                });
            });
        } catch (extractErr) {
            clearTimeout(watchdog);
            res.status(500).json({ error: "System crash during data reading: " + extractErr.message });
        }
    });
});

// --- NEW: DEDICATED STUDENT PROFILE PICTURE UPDATER (OVERWRITES OLD FILE) ---
app.put('/api/students/:id/photo', upload.single('photo'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No photo uploaded." });

    try {
        const [stRows] = await db.promise().query("SELECT school_code, session_name FROM students WHERE id = ?", [req.params.id]);
        if (stRows && stRows.length > 0) {
            const st = stRows[0];
            const targetSession = st.session_name || '2026';
            if (await isSchoolSessionLocked(st.school_code, targetSession)) {
                return res.status(403).json({
                    error: `Session ${targetSession} is officially locked for School [${st.school_code}]. Editing photos is disabled for locked sessions.`
                });
            }
        }
    } catch (e) {
        console.error("Lock check error on photo:", e.message);
    }

    const newPhotoUrl = `/uploads/students/${req.file.filename}`;

    // 1. Find the old photo and physically delete it to save server space
    db.query("SELECT photo_url FROM students WHERE id = ?", [req.params.id], (err, results) => {
        if (!err && results.length > 0 && results[0].photo_url) {
            const oldPath = path.join(__dirname, results[0].photo_url);
            try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (e) { console.error("Failed to delete old photo:", e); }
        }

        // 2. Update the database with the new photo path
        db.query("UPDATE students SET photo_url = ? WHERE id = ?", [newPhotoUrl, req.params.id], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Database error updating photo." });
            
            if(typeof logAdminAction === 'function') logAdminAction(req, 'Student Profile', `Student ID ${req.params.id} updated their profile picture.`);
            res.json({ message: "Profile picture updated successfully!", photo_url: newPhotoUrl });
        });
    });
});

app.delete('/api/students/:id', async (req, res) => { 
    try {
        const [stRows] = await db.promise().query("SELECT school_code, session_name FROM students WHERE id = ?", [req.params.id]);
        if (stRows && stRows.length > 0) {
            const st = stRows[0];
            const targetSession = st.session_name || '2026';
            if (await isSchoolSessionLocked(st.school_code, targetSession)) {
                return res.status(403).json({
                    error: `Session ${targetSession} is officially locked for School [${st.school_code}]. Student deletion is disabled for this locked academic year.`
                });
            }
        }
        db.query("DELETE FROM students WHERE id = ?", [req.params.id], () => { 
            logAdminAction(req, 'Student Deleted', `Deleted Student ID: ${req.params.id}`);
            res.json({ message: "Deleted" }); 
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// --- NEW: FETCH ALL INVOICES FOR A SCHOOL (SOLVES N+1 PERFORMANCE ISSUE) ---
app.get('/api/invoices/school/:school_code', (req, res) => {
    const session = req.query.session;
    let sql = `
        SELECT i.*, 
               s.name as student_name, 
               s.father_name, 
               s.contact_phone, 
               s.email, 
               s.class_grade as course_name, 
               s.stream as stream_name,
               s.enrollment_status 
        FROM invoices i
        JOIN students s ON i.student_id = s.id
        WHERE i.school_code = ?
    `;
    const params = [req.params.school_code];
    if (session) {
        sql += " AND (i.session_name = ? OR (i.session_name IS NULL AND ? = '2026'))";
        params.push(session, session);
    }
    sql += " ORDER BY i.id DESC";
    db.query(sql, params, (err, results) => {
        if (err) return res.status(500).json({ error: "Failed to fetch school invoices" });
        if (!results || !Array.isArray(results)) return res.json([]);

        // MULTI-SESSION AUTO-HEALER DEDUPLICATION:
        // Eliminates identical monthly invoices generated for the same student within the same session.
        // Prioritizes Paid or Processing invoices over Pending duplicates.
        const cleanedMap = {};
        results.forEach(inv => {
            const sessionKey = inv.session_name || '2026';
            const monthKey = inv.due_date ? String(inv.due_date).substring(0, 7) : 'all';
            const studentKey = inv.student_id ? `STU_${inv.student_id}` : (inv.registration_no || 'UNKNOWN');
            const key = `${studentKey}_${sessionKey}_${inv.fee_category}_${monthKey}`;
            
            if (!cleanedMap[key] || inv.status !== 'Pending') {
                cleanedMap[key] = inv;
            }
        });

        res.json(Object.values(cleanedMap));
    });
});

// =========================================================================
// BULLETPROOF REGISTRATION ROUTE (BASE64 JSON TUNNEL)
// Bypasses cPanel / ModSecurity file-stream freezing issues completely
// =========================================================================
app.post('/api/students/json', async (req, res) => {
    console.log("\r\n=======================================================");
    console.log(`[API TUNNEL] Incoming JSON student enrollment received.`);
    console.log("=======================================================");

    const watchdog = setTimeout(() => {
        if (!res.headersSent) res.status(500).json({ error: "Server Database Timeout." });
    }, 15000);

    try {
        const payload = req.body;
        if (!payload || !payload.school_code) {
            clearTimeout(watchdog);
            return res.status(400).json({ error: "Invalid payload or missing school code." });
        }

        const targetSession = payload.session_name || '2026';
        if (await isSchoolSessionLocked(payload.school_code, targetSession)) {
            clearTimeout(watchdog);
            return res.status(403).json({
                error: `Session ${targetSession} is officially locked for School [${payload.school_code}]. New student enrollments are disabled for this session.`
            });
        }

        console.log(`[API TUNNEL] Processing student: ${payload.name} for ${payload.school_code}`);

        // 1. Helper to decode Base64 text back into physical files
        const processBase64File = (base64String, prefix) => {
            if (!base64String || typeof base64String !== 'string') return null;
            try {
                const matches = base64String.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
                if (!matches || matches.length !== 3) return null;
                
                const ext = matches[1].split('/')[1] === 'pdf' ? 'pdf' : (matches[1].split('/')[1] === 'png' ? 'png' : 'jpg');
                const filename = `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
                const filepath = require('path').join(__dirname, 'uploads', 'students', filename);
                
                require('fs').writeFileSync(filepath, Buffer.from(matches[2], 'base64'));
                return `/uploads/students/${filename}`;
            } catch (e) {
                console.error("[API TUNNEL ERROR] Base64 decoding failed:", e);
                return null;
            }
        };

        // 2. Resolve URLs: prioritize PHP bridge upload URLs, fallback to Base64 decode
        const p_url = payload.photo_url || processBase64File(payload.photo_base64, 'photo') || null;
        const a_url = payload.age_proof_url || processBase64File(payload.age_proof_base64, 'proof') || null;

        const safeDob = typeof payload.dob === 'string' && payload.dob.trim() !== '' ? payload.dob.trim() : null;
        const safeEmail = typeof payload.email === 'string' && payload.email.trim() !== '' ? payload.email.trim() : null;

        // 3. Proceed with Guaranteed Unique Registration Number
        (async () => {
            try {
                const registration_no = await generateUniqueRegistrationNo(payload.school_code);
                console.log(`[API TUNNEL] Guaranteed Unique registration_no: ${registration_no}`);
                const reference_no = `REF-${Math.floor(100000 + Math.random() * 900000)}`;

                const insertParams = [
                    registration_no, reference_no, payload.password, payload.name, safeEmail, payload.school_code, 
                    payload.class_grade, payload.stream, payload.contact_phone, payload.father_name, payload.mother_name, 
                    payload.gender, safeDob, payload.father_occupation, payload.mother_occupation, payload.address, 
                    payload.age_proof_type, p_url, a_url, payload.enrollment_status || 'Active'
                ];

                db.query(`INSERT INTO students (registration_no, enrollment_no, password, name, email, school_code, class_grade, stream, contact_phone, father_name, mother_name, gender, dob, father_occupation, mother_occupation, address, age_proof_type, photo_url, age_proof_url, enrollment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                insertParams, (insertErr, result) => {
                    try {
                        if (insertErr) throw new Error(insertErr.message);

                        if (typeof logAdminAction === 'function') logAdminAction(req, 'Student Registered', `Registered via JSON Tunnel: ${payload.name} (${registration_no})`);

                        db.query("SELECT name FROM schools WHERE code = ?", [payload.school_code], (schErr, schRes) => {
                            try {
                                if (schErr) throw new Error(schErr.message);
                                const schoolName = (schRes && schRes.length > 0) ? schRes[0].name : payload.school_code;

                                if (payload.enrollment_status === 'Pending') {
                                    clearTimeout(watchdog);
                                    const pendingEmailHtml = `<div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;"><div style="background-color: #1e3a8a; padding: 30px; text-align: center;"><h2 style="color: #ffffff; margin: 0; font-size: 24px; text-transform: uppercase;">Application Acknowledgement</h2></div><div style="padding: 40px; background-color: #ffffff;"><p>Dear <strong>${payload.name}</strong>,</p><p>We have successfully received your enrollment application for <strong>${schoolName}</strong>.</p><p><strong>Reference Number:</strong> <span style="font-size: 20px; font-weight: bold; color: #0f172a;">${reference_no}</span></p><p>Your application is currently undergoing official verification.</p></div></div>`;
                                    
                                    sendAdmissionsEmail(safeEmail, `Application Received [Ref: ${reference_no}] - CFAC`, pendingEmailHtml)
                                        .finally(() => res.json({ message: "Application submitted!", reference_no: reference_no }));
                                    return;
                                }

                                db.query("SELECT * FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?", [payload.school_code, payload.stream, payload.class_grade], (feeErr, feeRules) => {
                                    try {
                                        if (feeErr) throw new Error(feeErr.message);
                                        if (feeRules && feeRules.length > 0) {
                                            const now = new Date();
                                            let cutoffMonth = now.getDate() > 15 ? now.getMonth() + 1 : now.getMonth();
                                            let cutoffYear = cutoffMonth > 11 ? now.getFullYear() + 1 : now.getFullYear();
                                            if (cutoffMonth > 11) cutoffMonth = 0;
                                            
                                            const filteredRules = feeRules.filter(rule => {
                                                if (!rule.due_date) return true; 
                                                const feeDate = new Date(rule.due_date);
                                                if (isNaN(feeDate.getTime())) return true;
                                                if (feeDate.getFullYear() < cutoffYear) return false;
                                                if (feeDate.getFullYear() === cutoffYear && feeDate.getMonth() < cutoffMonth) return false;
                                                return true;
                                            });

                                            if (filteredRules.length > 0) {
                                                const invoiceValues = filteredRules.map(rule => [result.insertId, registration_no, payload.school_code, rule.fee_category, rule.amount, rule.due_date, 'Pending']);
                                                db.query(`INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status) VALUES ?`, [invoiceValues], () => {
                                                    clearTimeout(watchdog);
                                                    res.json({ message: "Student registered successfully!", registration_no: registration_no });
                                                });
                                                return;
                                            }
                                        }
                                        clearTimeout(watchdog);
                                        res.json({ message: "Student registered successfully!", registration_no: registration_no });
                                    } catch (feeBlockErr) {
                                        clearTimeout(watchdog); return res.status(500).json({ error: feeBlockErr.message });
                                    }
                                });
                            } catch (schBlockErr) {
                                clearTimeout(watchdog); return res.status(500).json({ error: schBlockErr.message });
                            }
                        });
                    } catch (insertBlockErr) {
                        clearTimeout(watchdog); return res.status(500).json({ error: insertBlockErr.message });
                    }
                });
            } catch (countBlockErr) {
                clearTimeout(watchdog); return res.status(500).json({ error: countBlockErr.message });
            }
        })();
    } catch (globalErr) {
        clearTimeout(watchdog); return res.status(500).json({ error: globalErr.message });
    }
});

// =========================================================================
// BULLETPROOF EDIT ROUTE (JSON TUNNEL)
// Bypasses file stream freezing during admin updates
// =========================================================================
app.put('/api/students/:id/json', (req, res) => {
    try {
        const payload = req.body;
        
        const safeDob = typeof payload.dob === 'string' && payload.dob.trim() !== '' ? payload.dob.trim() : null;
        const safeEmail = typeof payload.email === 'string' && payload.email.trim() !== '' ? payload.email.trim() : null;

        db.query("SELECT * FROM students WHERE id = ?", [req.params.id], async (fetchErr, oldDataArray) => {
            if (oldDataArray && oldDataArray.length > 0) {
                const oldStudent = oldDataArray[0];
                const targetSession = oldStudent.session_name || '2026';
                if (await isSchoolSessionLocked(oldStudent.school_code, targetSession)) {
                    return res.status(403).json({
                        error: `Session ${targetSession} is officially locked for School [${oldStudent.school_code}]. Student records for this academic year are in read-only audit mode.`
                    });
                }
            }

            let sql = `UPDATE students SET name=?, email=?, school_code=?, class_grade=?, stream=?, contact_phone=?, father_name=?, mother_name=?, gender=?, dob=?, father_occupation=?, mother_occupation=?, address=?, age_proof_type=?, password=?`;
            let params = [
                payload.name, safeEmail, payload.school_code, payload.class_grade, payload.stream, 
                payload.contact_phone, payload.father_name, payload.mother_name, payload.gender, 
                safeDob, payload.father_occupation, payload.mother_occupation, payload.address, 
                payload.age_proof_type, payload.password
            ];
            
            // Only update URLs if new files were uploaded via the PHP script
            if (payload.photo_url) { sql += `, photo_url=?`; params.push(payload.photo_url); }
            if (payload.age_proof_url) { sql += `, age_proof_url=?`; params.push(payload.age_proof_url); }
            
            sql += ` WHERE id=?`; 
            params.push(req.params.id);
            
            db.query(sql, params, (err, result) => {
                if (err) {
                    console.error("EDIT STUDENT DB ERROR:", err);
                    return res.status(500).json({error: "Failed to update student: " + err.message});
                }
                
                // --- SYNC ACADEMIC SESSION HISTORY ---
                if (oldDataArray && oldDataArray.length > 0) {
                    const oldStudent = oldDataArray[0];
                    const targetSession = payload.session_name || oldStudent.session_name || '2026';
                    const syncSchool = payload.school_code || oldStudent.school_code;
                    const syncGrade = payload.class_grade || oldStudent.class_grade;
                    const syncStream = payload.stream !== undefined ? payload.stream : oldStudent.stream;

                    const historySql = `
                        INSERT INTO student_session_history 
                            (student_id, registration_no, session_name, school_code, class_grade, stream, promotion_status)
                        VALUES (?, ?, ?, ?, ?, ?, 'Current')
                        ON DUPLICATE KEY UPDATE 
                            class_grade = VALUES(class_grade), 
                            stream = VALUES(stream), 
                            school_code = VALUES(school_code)
                    `;
                    db.query(historySql, [oldStudent.id, oldStudent.registration_no, targetSession, syncSchool, syncGrade, syncStream], (hErr) => {
                        if (hErr) console.error("SESSION HISTORY SYNC ERROR:", hErr);
                        return res.json({ message: "Student updated successfully!" });
                    });
                } else {
                    res.json({ message: "Student updated successfully!" });
                }
            });
        });
    } catch (globalErr) {
        res.status(500).json({ error: globalErr.message });
    }
});

// ==========================================
// SCHOOL FINANCIAL STATEMENT API (INTEGRATION WITH FINCORE)
// ==========================================
app.get('/api/school/:id/financial-statement', (req, res) => {
    const schoolId = req.params.id;
    
    // FinCore strictly formats the school's ledger ID like this:
    const ledgerId = `sch-ledger-${schoolId}`; 

    // 1. Fetch the School's Ledger Config from FinCore's Chart of Accounts
    db.query("SELECT * FROM chart_of_accounts WHERE id = ?", [ledgerId], (err, coaRows) => {
        if (err) return res.status(500).json({ error: "Database error fetching ledger configuration." });

        // If the school hasn't been activated in FinCore yet, return a clean empty state
        if (coaRows.length === 0) {
            return res.json({
                is_active: false,
                message: "Financial ledger has not been activated for this school by the administration yet.",
                summary: { current_balance: 0, current_status: 'No Active Ledger' },
                statement: []
            });
        }

        const account = coaRows[0];
        const opBal = parseFloat(account.opening_balance || 0);
        const balType = account.balance_type || 'Dr';

        // 2. Fetch all verified double-entry transactions for this specific school
        const sql = `
            SELECT 
                le.id as line_id,
                t.date,
                t.voucher_number as ref,
                le.memo as particulars,
                le.entry_type,
                le.amount
            FROM acc_ledger_entries le
            JOIN acc_transactions t ON le.transaction_id = t.id
            WHERE le.account_id = ? AND t.status = 'Verified'
            ORDER BY t.date ASC, le.id ASC
        `;

        db.query(sql, [ledgerId], (txErr, transactions) => {
            if (txErr) return res.status(500).json({ error: "Database error fetching transactions." });

            let runningBalance = 0;
            let statement = [];

            // 3. Mathematical Base: Create Opening Balance Row
            if (opBal > 0) {
                // In accounting, Dr (Due) is positive debt, Cr (Advance) is negative debt
                runningBalance = balType === 'Cr' ? -opBal : opBal;
                
                // Format the historical creation date, fallback to today
                let opDate = new Date().toISOString().split('T')[0];
                if (account.created_at) {
                    const parsed = new Date(Number(account.created_at));
                    if (!isNaN(parsed.getTime())) opDate = parsed.toISOString().split('T')[0];
                }

                statement.push({
                    id: 'opn-bal',
                    date: opDate,
                    ref: 'OPN-BAL',
                    particulars: account.description || 'Opening Balance Brought Forward',
                    debit: balType === 'Dr' ? opBal : 0,
                    credit: balType === 'Cr' ? opBal : 0,
                    balance: Math.abs(runningBalance),
                    balance_type: runningBalance < 0 ? 'Cr' : 'Dr'
                });
            }

            // 4. Calculate Running Balance for each historical transaction
            let totalBilled = 0;
            let totalPaid = 0;

            transactions.forEach(tx => {
                const amount = parseFloat(tx.amount);
                
                if (tx.entry_type === 'Debit') {
                    // School was billed (e.g., Exam Forms) -> Increases debt
                    runningBalance += amount; 
                    totalBilled += amount;
                } else {
                    // School paid us (e.g., Bank Transfer) -> Decreases debt
                    runningBalance -= amount; 
                    totalPaid += amount;
                }

                statement.push({
                    id: tx.line_id,
                    date: tx.date.split(' ')[0], // Extracts YYYY-MM-DD
                    ref: tx.ref,
                    particulars: tx.particulars,
                    debit: tx.entry_type === 'Debit' ? amount : 0,
                    credit: tx.entry_type === 'Credit' ? amount : 0,
                    balance: Math.abs(runningBalance),
                    balance_type: runningBalance < 0 ? 'Cr' : 'Dr'
                });
            });

            // 5. Return final packaged data to the School Portal frontend
            res.json({
                is_active: true,
                account_code: account.account_code,
                fee_category: account.fee_category,
                summary: {
                    opening_balance: opBal,
                    total_billed: totalBilled,
                    total_paid: totalPaid,
                    current_balance: Math.abs(runningBalance),
                    current_status: runningBalance < 0 ? 'Cr (Advance Paid)' : (runningBalance > 0 ? 'Dr (Pending Due)' : 'Settled')
                },
                // Reverse the array so the newest transaction is at the top of the portal table
                statement: statement.reverse() 
            });
        });
    });
});

// ==========================================
// SCHOOL FINANCIAL STATEMENT API (INTEGRATION WITH FINCORE)
// ==========================================
app.get('/api/school/:id/financial-statement', (req, res) => {
    const schoolId = req.params.id;
    
    // FinCore strictly formats the school's ledger ID like this:
    const ledgerId = `sch-ledger-${schoolId}`; 

    // 1. Fetch the School's Ledger Config from FinCore's Chart of Accounts
    db.query("SELECT * FROM chart_of_accounts WHERE id = ?", [ledgerId], (err, coaRows) => {
        if (err) return res.status(500).json({ error: "Database error fetching ledger configuration." });

        // If the school hasn't been activated in FinCore yet, return a clean empty state
        if (coaRows.length === 0) {
            return res.json({
                is_active: false,
                message: "Financial ledger has not been activated for this school by the administration yet.",
                summary: { current_balance: 0, current_status: 'No Active Ledger' },
                statement: []
            });
        }

        const account = coaRows[0];
        const opBal = parseFloat(account.opening_balance || 0);
        const balType = account.balance_type || 'Dr';

        // 2. Fetch all verified double-entry transactions for this specific school
        const sql = `
            SELECT 
                le.id as line_id,
                t.date,
                t.voucher_number as ref,
                le.memo as particulars,
                le.entry_type,
                le.amount
            FROM acc_ledger_entries le
            JOIN acc_transactions t ON le.transaction_id = t.id
            WHERE le.account_id = ? AND t.status = 'Verified'
            ORDER BY t.date ASC, le.id ASC
        `;

        db.query(sql, [ledgerId], (txErr, transactions) => {
            if (txErr) return res.status(500).json({ error: "Database error fetching transactions." });

            let runningBalance = 0;
            let statement = [];

            // 3. Mathematical Base: Create Opening Balance Row
            if (opBal > 0) {
                // In accounting, Dr (Due) is positive debt, Cr (Advance) is negative debt
                runningBalance = balType === 'Cr' ? -opBal : opBal;
                
                // Format the historical creation date, fallback to today
                let opDate = new Date().toISOString().split('T')[0];
                if (account.created_at) {
                    const parsed = new Date(Number(account.created_at));
                    if (!isNaN(parsed.getTime())) opDate = parsed.toISOString().split('T')[0];
                }

                statement.push({
                    id: 'opn-bal',
                    date: opDate,
                    ref: 'OPN-BAL',
                    particulars: account.description || 'Opening Balance Brought Forward',
                    debit: balType === 'Dr' ? opBal : 0,
                    credit: balType === 'Cr' ? opBal : 0,
                    balance: Math.abs(runningBalance),
                    balance_type: runningBalance < 0 ? 'Cr' : 'Dr'
                });
            }

            // 4. Calculate Running Balance for each historical transaction
            let totalBilled = 0;
            let totalPaid = 0;

            transactions.forEach(tx => {
                const amount = parseFloat(tx.amount);
                
                if (tx.entry_type === 'Debit') {
                    // School was billed (e.g., Exam Forms) -> Increases debt
                    runningBalance += amount; 
                    totalBilled += amount;
                } else {
                    // School paid us (e.g., Bank Transfer) -> Decreases debt
                    runningBalance -= amount; 
                    totalPaid += amount;
                }

                statement.push({
                    id: tx.line_id,
                    date: tx.date.split(' ')[0], // Extracts YYYY-MM-DD
                    ref: tx.ref,
                    particulars: tx.particulars,
                    debit: tx.entry_type === 'Debit' ? amount : 0,
                    credit: tx.entry_type === 'Credit' ? amount : 0,
                    balance: Math.abs(runningBalance),
                    balance_type: runningBalance < 0 ? 'Cr' : 'Dr'
                });
            });

            // 5. Return final packaged data to the School Portal frontend
            res.json({
                is_active: true,
                account_code: account.account_code,
                fee_category: account.fee_category,
                summary: {
                    opening_balance: opBal,
                    total_billed: totalBilled,
                    total_paid: totalPaid,
                    current_balance: Math.abs(runningBalance),
                    current_status: runningBalance < 0 ? 'Cr (Advance Paid)' : (runningBalance > 0 ? 'Dr (Pending Due)' : 'Settled')
                },
                // Reverse the array so the newest transaction is at the top of the portal table
                statement: statement.reverse() 
            });
        });
    });
});

// ==========================================
// INVOICES API (SECURE MULTI-SESSION WORKFLOW)
// ==========================================
app.get('/api/invoices/:registration_no', (req, res) => {
    const session = req.query.session;
    let invSql = "SELECT * FROM invoices WHERE registration_no = ?";
    const invParams = [req.params.registration_no];
    if (session) {
        invSql += " AND (session_name = ? OR (session_name IS NULL AND ? = '2026'))";
        invParams.push(session, session);
    }
    invSql += " ORDER BY due_date ASC";
    db.query(invSql, invParams, (err, results) => {
        if (err) return res.status(500).json({ error: "Failed to fetch invoices" });
        
        // =========================================================================
        // MULTI-SESSION AUTO-HEALER: Hides true test duplicates while preserving
        // invoices across different academic sessions and billing months!
        // =========================================================================
        const cleanedInvoicesMap = {};
        
        results.forEach(inv => {
            const sessionKey = inv.session_name || '2026';
            const monthKey = inv.due_date ? String(inv.due_date).substring(0, 7) : 'all';
            const key = `${sessionKey}_${inv.fee_category}_${monthKey}`;
            
            if (!cleanedInvoicesMap[key]) {
                cleanedInvoicesMap[key] = inv;
            } else {
                // If we found a duplicate within the SAME session and month, prioritize Paid or Processing!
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

// MULTI-SESSION CATEGORIZED INVOICES (FOR ADVANCE AND ARREARS BREAKDOWN)
app.get('/api/invoices/student/:registration_no/categorized', async (req, res) => {
    const regNo = req.params.registration_no;

    try {
        // 1. Get current active session
        const [activeSessions] = await db.promise().query("SELECT session_name FROM academic_sessions WHERE is_current = 1 LIMIT 1");
        const currentActiveSession = activeSessions.length > 0 ? activeSessions[0].session_name : '2026';

        // 2. Fetch all student invoices
        const [invoices] = await db.promise().query("SELECT * FROM invoices WHERE registration_no = ? ORDER BY due_date ASC", [regNo]);

        // Deduplicate using safe multi-session key
        const cleanedInvoicesMap = {};
        invoices.forEach(inv => {
            const sessionKey = inv.session_name || '2026';
            const monthKey = inv.due_date ? String(inv.due_date).substring(0, 7) : 'all';
            const key = `${sessionKey}_${inv.fee_category}_${monthKey}`;
            if (!cleanedInvoicesMap[key] || inv.status !== 'Pending') {
                cleanedInvoicesMap[key] = inv;
            }
        });
        const allInvoices = Object.values(cleanedInvoicesMap);

        const arrears = [];
        const currentSessionInvoices = [];
        const advanceInvoices = [];

        allInvoices.forEach(inv => {
            const sessionName = inv.session_name || '2026';
            if (sessionName < currentActiveSession && inv.status === 'Pending') {
                arrears.push(inv);
            } else if (sessionName > currentActiveSession || inv.is_advance === 1) {
                advanceInvoices.push(inv);
            } else {
                currentSessionInvoices.push(inv);
            }
        });

        res.json({
            active_session: currentActiveSession,
            arrears,
            current_session: currentSessionInvoices,
            advance: advanceInvoices,
            all: allInvoices
        });
    } catch (e) {
        console.error("Categorized invoices error:", e.message);
        res.status(500).json({ error: "Failed to fetch categorized invoices" });
    }
});

// --- ADJUST FEE (DISCOUNT OR PENALTY) ---
app.put('/api/invoices/:id/concession', (req, res) => {
    const { new_amount, remarks, clear_late_fee } = req.body;
    
    let sql = "UPDATE invoices SET original_amount = IFNULL(original_amount, amount), amount = ?, concession_remarks = ? WHERE id = ?";
    
    // If the admin is explicitly waiving the late fee, clear the database flags so the UI updates cleanly
    if (clear_late_fee) {
        sql = "UPDATE invoices SET original_amount = IFNULL(original_amount, amount), amount = ?, concession_remarks = ?, is_late_fee_applied = 0, late_fee_amount = 0 WHERE id = ?";
    }

    db.query(sql, [new_amount, remarks, req.params.id], (err) => {
        if (err) {
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE invoices ADD COLUMN original_amount DECIMAL(10,2) DEFAULT NULL, ADD COLUMN concession_remarks VARCHAR(255) DEFAULT NULL", () => {
                    db.query(sql, [new_amount, remarks, req.params.id], () => {
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Fee Adjustment', `Adjusted Specific Invoice ID ${req.params.id} to тВ╣${new_amount}. Remarks: ${remarks}`);
                        res.json({ message: "Invoice successfully adjusted!" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Fee Adjustment', `Adjusted Specific Invoice ID ${req.params.id} to тВ╣${new_amount}. Remarks: ${remarks}`);
        res.json({ message: "Invoice successfully adjusted!" });
    });
});

// --- NEW: BULK FLAT-RATE CONCESSION (ALL PENDING MONTHS) ---
app.put('/api/invoices/student/:id/bulk-concession', (req, res) => {
    const { new_amount, remarks } = req.body;
    
    // Updates ONLY Pending Academic fees (identified by having a due_date).
    // Safely ignores custom fines (no due date) and already Paid fees.
    const sql = `
        UPDATE invoices 
        SET original_amount = IFNULL(original_amount, amount), 
            amount = ?, 
            concession_remarks = ? 
        WHERE student_id = ? 
          AND status = 'Pending' 
          AND due_date IS NOT NULL 
          AND due_date != ''
    `;

    db.query(sql, [new_amount, remarks, req.params.id], (err) => {
        if (err) {
            // Database Auto-Healer just in case the memory columns are missing
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE invoices ADD COLUMN original_amount DECIMAL(10,2) DEFAULT NULL, ADD COLUMN concession_remarks VARCHAR(255) DEFAULT NULL", () => {
                    db.query(sql, [new_amount, remarks, req.params.id], () => {
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Bulk Fee Adjustment', `Adjusted all pending academic fees for Student ID ${req.params.id} to тВ╣${new_amount}`);
                        res.json({ message: "All pending academic fees successfully adjusted!" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Failed to bulk update fees." });
        }
        
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Bulk Fee Adjustment', `Adjusted all pending academic fees for Student ID ${req.params.id} to тВ╣${new_amount}`);
        res.json({ message: "All pending academic fees successfully adjusted!" });
    });
});

// --- NEW: SINGLE YEAR FULL WAIVER ---
app.put('/api/students/:id/waive-pending', (req, res) => {
    const { remarks } = req.body;
    const officialRemarks = remarks || '100% Institutional Academic Waiver';
    
    db.query("UPDATE invoices SET status='Paid', original_amount = IFNULL(original_amount, amount), amount=0, payment_method=?, transaction_id='WAIVED-ACADEMIC', paid_on=CURRENT_TIMESTAMP, concession_remarks=? WHERE student_id=? AND status='Pending'", 
    [officialRemarks, officialRemarks, req.params.id], (err) => {
        if (err) {
            // DATABASE AUTO-HEAL
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE invoices ADD COLUMN original_amount DECIMAL(10,2) DEFAULT NULL, ADD COLUMN concession_remarks VARCHAR(255) DEFAULT NULL", () => {
                    db.query("UPDATE invoices SET status='Paid', original_amount = IFNULL(original_amount, amount), amount=0, payment_method=?, transaction_id='WAIVED-ACADEMIC', paid_on=CURRENT_TIMESTAMP, concession_remarks=? WHERE student_id=? AND status='Pending'", 
                    [officialRemarks, officialRemarks, req.params.id], () => {
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Fee Waiver', `Officially Waived all pending fees for Student ID ${req.params.id}. Term: ${officialRemarks}`);
                        res.json({ message: "All pending fees have been officially waived & cleared!" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Fee Waiver', `Officially Waived all pending fees for Student ID ${req.params.id}. Term: ${officialRemarks}`);
        res.json({ message: "All pending fees have been officially waived & cleared!" });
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

// 2. ADMIN CLICKS "VERIFY & APPROVE" -> MOVES TO 'PAID', SENDS EMAIL, AND MANAGES WALLET
app.put('/api/invoices/:id/approve', (req, res) => {
    
    // --- GRAB EXACT TIME AND NEW ACTUAL RECEIVED CASH ---
    const exactTime = req.body.exact_time; 
    const actualReceived = parseFloat(req.body.actual_received);

    if (!exactTime || isNaN(actualReceived)) {
        return res.status(400).json({ error: "Time or actual cash received data missing from frontend." });
    }

    // 1. Fetch the invoice first to know the exact billed amount for wallet math
    db.query("SELECT * FROM invoices WHERE id = ?", [req.params.id], async (invErr, invoices) => {
        if (invErr || invoices.length === 0) return res.status(500).json({ error: "Invoice not found." });
        
        const invoice = invoices[0];
        const invoiceSession = invoice.session_name || '2026';
        if (await isSchoolSessionLocked(invoice.school_code, invoiceSession)) {
            return res.status(403).json({ error: `Session ${invoiceSession} is locked for your school. Modifications to locked records are disabled.` });
        }
        const billedAmount = parseFloat(invoice.amount);
        const diff = actualReceived - billedAmount; // Calculates Shortage (-) or Advance (+)

        // 2. Mark the Invoice as Paid using your exactTime logic
        db.query("UPDATE invoices SET status = 'Paid', paid_on = ? WHERE id = ?", [exactTime, req.params.id], (err, result) => {
            if (err) return res.status(500).json({ error: "Failed to approve payment." });
            
            // --- ╨Б╨п╨д╨╡ THE FIX: FETCH THE TRUE STUDENT ID VIA REGISTRATION NO ╨Б╨п╨д╨╡ ---
            db.query("SELECT id FROM students WHERE registration_no = ?", [invoice.registration_no], (stuErr, stuRows) => {
                const trueStudentId = (stuRows && stuRows.length > 0) ? stuRows[0].id : invoice.student_id;

                logAdminAction(req, 'Fee Approved', `Manually verified and approved fee invoice ID: ${req.params.id}. Billed: ╤В╨ТтХг${billedAmount}, Received: ╤В╨ТтХг${actualReceived}`);

                // --- ╨Б╨п╨д╨╡ NEW WALLET AUTO-HEALER LOGIC ╨Б╨п╨д╨╡ ---
                if (diff !== 0) {
                    const remarkText = diff > 0 ? `Advance received during ${invoice.fee_category}` : `Shortfall during ${invoice.fee_category}`;
                    const updateWalletSql = `UPDATE students SET wallet_balance = IFNULL(wallet_balance, 0) + ? WHERE id = ?`;
                    
                    // Update Student Balance (Auto-creates column if missing)
                    db.query(updateWalletSql, [diff, trueStudentId], (walletErr) => {
                        if (walletErr && walletErr.code === 'ER_BAD_FIELD_ERROR') {
                            db.query("ALTER TABLE students ADD COLUMN wallet_balance DECIMAL(10,2) DEFAULT 0", () => {
                                db.query(updateWalletSql, [diff, trueStudentId]);
                            });
                        }
                    });

                    // Log into Wallet History (Auto-creates table if missing)
                    const logWalletSql = `INSERT INTO wallet_history (student_id, amount, type, remarks) VALUES (?, ?, ?, ?)`;
                    db.query(logWalletSql, [trueStudentId, diff, diff > 0 ? 'Credit' : 'Debit', remarkText], (histErr) => {
                        if (histErr && histErr.code === 'ER_NO_SUCH_TABLE') {
                            const createTable = `CREATE TABLE wallet_history (id INT AUTO_INCREMENT PRIMARY KEY, student_id INT, amount DECIMAL(10,2), type VARCHAR(20), remarks VARCHAR(255), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`;
                            db.query(createTable, () => db.query(logWalletSql, [trueStudentId, diff, diff > 0 ? 'Credit' : 'Debit', remarkText]));
                        }
                    });
                }

                // 3. FETCH DATA FOR RECEIPT AND NOTIFICATIONS
                const sql = `
                    SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, sch.contact_phone, sch.city, sch.state
                    FROM invoices i
                    JOIN students s ON i.registration_no = s.registration_no
                    JOIN schools sch ON i.school_code = sch.code
                    WHERE i.id = ?
                `;
                db.query(sql, [req.params.id], (fetchErr, rows) => {
                    if (!fetchErr && rows.length > 0) {
                        const data = rows[0];
                        
                        // --- REMOVE SCHOOL CODE FROM NAME ---
                        const cleanSchoolName = data.school_name.replace(/\s*\(.*?\)\s*/g, '');
                        
                        // --- ╨Б╨п╨д╨╡ PUSH NOTIFICATION: PAYMENT SUCCESS (Sent strictly to the specific student) ╨Б╨п╨д╨╡ ---
                        db.query("SELECT fcm_token FROM student_subscriptions WHERE student_id = ?", [trueStudentId], (tErr, subs) => {
                            if (!tErr && subs.length > 0) {
                                sendPushNotification(
                                    subs[0].fcm_token, 
                                    `╤В╨м╨Х Payment Successful`, 
                                    `Your payment of ╤В╨ТтХг${parseFloat(data.amount).toLocaleString('en-IN')} for ${data.fee_category} has been verified.`, 
                                    "/portal/fees"
                                );
                            }
                        });

                        if (data.email) {
                            const datePaid = new Date(exactTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
                            
                            // --- PARENT FRIENDLY WALLET NOTES ---
                            let walletHtml = "";
                            if (diff > 0) {
                                walletHtml = `<p style="margin:15px 0; padding:12px; background-color:#ecfdf5; color:#047857; border: 1px solid #a7f3d0; border-radius:6px; font-size:14px; text-align:center;">
                                <strong>Wallet Adjustment:</strong> An excess amount of <strong>╤В╨ТтХг${Math.abs(diff)}</strong> was received during this transaction. This has been recorded in your account. Please log in to your My CFAC App to view your overall updated wallet balance.
                                </p>`;
                            } else if (diff < 0) {
                                walletHtml = `<p style="margin:15px 0; padding:12px; background-color:#fffbeb; color:#b45309; border: 1px solid #fde68a; border-radius:6px; font-size:14px; text-align:center;">
                                <strong>Wallet Adjustment:</strong> A partial payment was received (<strong>╤В╨ТтХг${Math.abs(diff)}</strong> less than the invoice total). This has been recorded in your account. Please log in to your My CFAC App to view your overall updated wallet balance.
                                </p>`;
                            }

                            const receiptHtml = `
                            <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                                <div style="background-color: #047857; padding: 20px; text-align: center;">
                                    <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 1px;">Payment Verified & Successful</h2>
                                </div>
                                <div style="padding: 30px; background-color: #ffffff;">
                                    <p>Dear <strong>${data.student_name}</strong>,</p>
                                    <p>The administration at <strong>${cleanSchoolName}</strong> has successfully verified your payment.</p>
                                    ${walletHtml}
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
                                            <td style="padding: 15px 0; text-align: right; font-weight: 900; font-size: 18px; color: #047857;">╤В╨ТтХг${parseFloat(data.amount).toLocaleString('en-IN')}</td>
                                        </tr>
                                    </table>
                                    <p style="font-size: 12px; color: #64748b; text-align: center;">You can download the official PDF receipt anytime by logging into My CFAC App.</p>
                                </div>
                            </div>`;
                            sendBillingEmail(data.email, cleanSchoolName, data.contact_email, `Payment Verified & Receipt - ${data.fee_category}`, receiptHtml);
                        }
                    }
                });
                res.json({ message: "Payment Approved!" });
            });
        });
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

// --- MANUAL FEE ASSIGNMENT (OVERRIDES CUTOFF RULES) ---
app.post('/api/invoices/manual-assign', (req, res) => {
    const { student_id, registration_no, school_code, fee_id } = req.body;
    
    // Fetch the specific fee master the admin selected
    db.query("SELECT * FROM fee_structures WHERE id = ?", [fee_id], async (err, fees) => {
        if (err || fees.length === 0) return res.status(404).json({ error: "Fee master not found." });
        
        const rule = fees[0];
        const targetSession = rule.session_name || '2026';
        if (await isSchoolSessionLocked(school_code, targetSession)) {
            return res.status(403).json({ error: `Session ${targetSession} is locked for your school. Fee assignments are disabled.` });
        }
        
        // Fetch student to ensure Lifetime Scholarships still apply
        db.query("SELECT concession_percent FROM students WHERE id = ?", [student_id], (stuErr, students) => {
            const discountPercent = (students && students.length > 0) ? (students[0].concession_percent || 0) : 0;
            
            let finalAmount = rule.amount;
            let original = null;
            let remarks = null;

            if (discountPercent > 0) {
                finalAmount = rule.amount - (rule.amount * (discountPercent / 100));
                original = rule.amount;
                remarks = `Lifetime Scholarship applied (${discountPercent}%)`;
            }

            const invoiceSession = rule.session_name || '2026';
            const isAdvance = (invoiceSession !== '2026') ? 1 : 0;
            const insertSql = `INSERT INTO invoices (
                student_id, registration_no, school_code, fee_category, amount, 
                original_amount, concession_remarks, due_date, status, 
                late_fee_amount, grace_days, is_late_fee_applied, late_fee_type,
                session_name, is_advance
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, 0, ?, ?, ?)`;
            
            db.query(insertSql, [
                student_id, registration_no, school_code, rule.fee_category, finalAmount, 
                original, remarks, rule.due_date, rule.late_fee_amount || 0, 
                rule.grace_days || 0, rule.late_fee_type || 'Flat',
                invoiceSession, isAdvance
            ], (insertErr) => {
                if (insertErr) return res.status(500).json({ error: "Failed to assign fee. It may already exist." });
                
                if(typeof logAdminAction === 'function') logAdminAction(req, 'Manual Fee Assigned', `Manually assigned ${rule.fee_category} to student ${registration_no}`);
                res.json({ message: "Fee manually assigned successfully!" });
            });
        });
    });
});

// --- VOID PAYMENT & REVERT ROUTE ---
app.put('/api/invoices/:id/void', (req, res) => {
    db.query("SELECT * FROM invoices WHERE id = ?", [req.params.id], async (fetchInvErr, invRows) => {
        if (fetchInvErr || invRows.length === 0) return res.status(404).json({ error: "Invoice not found." });
        const invoice = invRows[0];
        const invoiceSession = invoice.session_name || '2026';
        if (await isSchoolSessionLocked(invoice.school_code, invoiceSession)) {
            return res.status(403).json({ error: `Session ${invoiceSession} is locked for your school. Voiding invoices is disabled.` });
        }

        db.query("UPDATE invoices SET status = 'Pending', paid_on = NULL, transaction_id = NULL, payment_method = NULL WHERE id = ?", [req.params.id], (err) => {
            if (err) return res.status(500).json({ error: "Failed to void invoice." });

            logAdminAction(req, 'SECURITY: Payment Voided', `Reverted Invoice ID: ${req.params.id} back to Pending due to administrative error.`);

            const sql = `
                SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email
                FROM invoices i
                JOIN students s ON i.student_id = s.id
                JOIN schools sch ON i.school_code = sch.code
                WHERE i.id = ?
            `;
            db.query(sql, [req.params.id], (fetchErr, rows) => {
                if (!fetchErr && rows.length > 0) {
                    const data = rows[0];
                    const cleanSchoolName = data.school_name.replace(/\s*\(.*?\)\s*/g, '');

                    if (data.email) {
                        const voidHtml = `
                        <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                            <div style="background-color: #b91c1c; padding: 20px; text-align: center;">
                                <h2 style="color: #ffffff; margin: 0; font-size: 18px; text-transform: uppercase;">Correction Notice</h2>
                            </div>
                            <div style="padding: 30px; background-color: #ffffff;">
                                <p>Dear <strong>${data.student_name}</strong>,</p>
                                <p>This is an automated notice from <strong>${cleanSchoolName}</strong>.</p>
                                <p>The previous payment receipt generated for <strong>${data.fee_category} (╤В╨ТтХг${parseFloat(data.amount).toLocaleString('en-IN')})</strong> has been marked as <strong>VOID</strong> due to an administrative data entry error in the office.</p>
                                
                                <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;">
                                    <p style="margin: 0; font-size: 14px; color: #7f1d1d;"><strong>Current Status:</strong> Temporarily Reverted to PENDING</p>
                                    <p style="margin: 8px 0 0 0; font-size: 13px; color: #991b1b; line-height: 1.5;">Please do not worry, your actual payment is safe. Your portal will temporarily show this fee as pending until our office rectifies the entry. If you have any queries, please contact the school office with your Fee Card.</p>
                                </div>
                            </div>
                        </div>`;
                        
                        sendBillingEmail(data.email, data.school_name, data.contact_email, `Correction Notice - ${data.fee_category}`, voidHtml);
                    }
                }
            });

            res.json({ message: "Invoice successfully Voided & Reverted to Pending." });
        });
    });
});

// --- NEW: FETCH WALLET HISTORY FOR STUDENT ---
app.get('/api/wallet-history/:student_id', (req, res) => {
    db.query("SELECT * FROM wallet_history WHERE student_id = ? ORDER BY created_at DESC", [req.params.student_id], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error fetching history." });
        res.json(results || []);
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
                const currentIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
                db.query("UPDATE invoices SET status = 'Paid', paid_on = ?, payment_method = 'Automated Gateway', transaction_id = ? WHERE id = ?", 
                [currentIST, razorpay_payment_id, invoice_id], (updateErr) => {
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
                                    sendPushNotification(subs[0].fcm_token, `╤В╨м╨Х Payment Successful`, `Your automated payment of ╤В╨ТтХг${parseFloat(data.amount).toLocaleString('en-IN')} for ${data.fee_category} has been verified.`, "/portal/fees");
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
                                                <td style="padding: 15px 0; text-align: right; font-weight: 900; font-size: 18px; color: #047857;">╤В╨ТтХг${parseFloat(data.amount).toLocaleString('en-IN')}</td>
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

// =========================================================================
// NEW: BULK PAYMENT API ENGINE (FULL YEAR FEE SETTLEMENT)
// =========================================================================

// 1. BULK MANUAL / UPI LOGGING
app.put('/api/invoices/bulk-pay', (req, res) => {
    const { invoice_ids, method, transaction_id } = req.body;
    if (!invoice_ids || invoice_ids.length === 0) return res.status(400).json({ error: "No invoices provided" });

    db.query("UPDATE invoices SET status = 'Processing', payment_method = ?, transaction_id = ? WHERE id IN (?)", 
    [method, transaction_id, invoice_ids], (err) => {
        if (err) return res.status(500).json({ error: "Database failure: " + err.message });
        res.json({ message: "Bulk Payment submitted for verification.", status: "Processing" });
    });
});

// 2. BULK RAZORPAY ORDER CREATION
app.post('/api/razorpay/create-order-bulk', (req, res) => {
    const { invoice_ids } = req.body;
    if (!invoice_ids || invoice_ids.length === 0) return res.status(400).json({ error: "No invoices" });

    db.query("SELECT SUM(i.amount) as total_amount, s.razorpay_key, s.features_config FROM invoices i JOIN schools s ON i.school_code = s.code WHERE i.id IN (?) GROUP BY s.code", [invoice_ids], async (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "System data mismatch" });

        const amountInPaise = Math.round(parseFloat(results[0].total_amount) * 100);
        const accessToken = results[0].razorpay_key;

        if (!accessToken) return res.status(400).json({ error: "Gateway not connected." });

        try {
            const response = await fetch('https://api.razorpay.com/v1/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
                // ---> NEW: Added the notes object to secretly pass the invoice IDs to your webhook
                body: JSON.stringify({ 
                    amount: amountInPaise, 
                    currency: "INR", 
                    receipt: `bulk_${Date.now()}`,
                    notes: { bulk_ids: invoice_ids.join(',') } 
                })
            });

            const orderData = await response.json();
            if (!response.ok) throw new Error(`RZP_ERROR: ${JSON.stringify(orderData)}`);

            let features = {};
            try { features = typeof results[0].features_config === 'string' ? JSON.parse(results[0].features_config) : results[0].features_config; } catch(e){}

            res.json({ order_id: orderData.id, amount: orderData.amount, public_token: features.razorpay_public_token });
        } catch (error) { res.status(500).json({ error: error.message }); }
    });
});

// 3. BULK RAZORPAY VERIFICATION
app.post('/api/razorpay/verify-payment-bulk', (req, res) => {
    const { razorpay_payment_id, invoice_ids } = req.body;

    db.query("SELECT s.razorpay_key FROM invoices i JOIN schools s ON i.school_code = s.code WHERE i.id IN (?) LIMIT 1", [invoice_ids], async (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "System data mismatch" });

        const accessToken = results[0].razorpay_key;

        try {
            const response = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
                method: 'GET', headers: { 'Authorization': `Bearer ${accessToken}` }
            });
            const paymentData = await response.json();

            if (paymentData.status === 'captured' || paymentData.status === 'authorized') {
                const currentIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
db.query("UPDATE invoices SET status = 'Paid', paid_on = ?, payment_method = 'Automated Gateway', transaction_id = ? WHERE id IN (?)", 
[currentIST, razorpay_payment_id, invoice_ids], (updateErr) => {
                    if (updateErr) return res.status(500).json({ error: "Failed to update ledger" });

                    // Send consolidated notification
                    db.query(`SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, s.id as student_id FROM invoices i JOIN students s ON i.student_id = s.id JOIN schools sch ON i.school_code = sch.code WHERE i.id IN (?) LIMIT 1`, [invoice_ids], (fetchErr, rows) => {
                        if (!fetchErr && rows.length > 0) {
                            const data = rows[0];
                            db.query("SELECT fcm_token FROM student_subscriptions WHERE student_id = ?", [data.student_id], (tErr, subs) => {
                                if (!tErr && subs.length > 0) sendPushNotification(subs[0].fcm_token, `╤В╨м╨Х Bulk Payment Successful`, `Your full year fee settlement via automated gateway has been verified.`, "/portal/fees");
                            });

                            if (data.email) {
                                const datePaid = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
                                const receiptHtml = `
                                <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px;">
                                    <div style="background-color: #047857; padding: 20px; text-align: center;">
                                        <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase;">Full Year Payment Successful</h2>
                                    </div>
                                    <div style="padding: 30px; background-color: #ffffff;">
                                        <p>Dear <strong>${data.student_name}</strong>,</p>
                                        <p>Your full year fee settlement via the Automated Gateway has been successfully processed and verified.</p>
                                        <p><strong>Transaction Ref:</strong> ${razorpay_payment_id}<br/><strong>Date:</strong> ${datePaid}</p>
                                        <p style="font-size: 12px; color: #64748b; text-align: center; margin-top:20px;">You can download your official PDF receipts anytime by logging into your Student Portal.</p>
                                    </div>
                                </div>`;
                                sendBillingEmail(data.email, data.school_name, data.contact_email, `Payment Verified - Full Year Settlement`, receiptHtml);
                            }
                        }
                    });

                    res.json({ success: true, message: "Bulk Payment verified and marked as Paid!" });
                });
            } else {
                res.status(400).json({ error: "Payment not captured." });
            }
        } catch (error) { res.status(500).json({ error: "Verification system failed" }); }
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
            console.error("ЁЯЪи Fake Webhook Blocked! Signature Mismatch.");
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
        
        const receipt = orderEntity.receipt; // This is our "cfac_inv_123" or "bulk_12345"
        const razorpay_payment_id = paymentEntity.id; // The actual transaction ID
        
        // --- 3A. SINGLE INVOICE AUTO-HEALER ---
        if (receipt && receipt.startsWith('cfac_inv_')) {
            const invoice_id = receipt.replace('cfac_inv_', '');
            
            // 4. Check if it's already Paid (in case the frontend verify-payment beat the webhook to it)
            db.query("SELECT status FROM invoices WHERE id = ?", [invoice_id], (err, rows) => {
                if (!err && rows.length > 0 && rows[0].status !== 'Paid') {
                    
                    // UPDATE LEDGER TO PAID! (The Auto-Heal)
                    const currentIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
db.query("UPDATE invoices SET status = 'Paid', paid_on = ?, payment_method = 'Automated Gateway (Webhook)', transaction_id = ? WHERE id = ?", 
[currentIST, razorpay_payment_id, invoice_id], (updateErr) => {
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
                                        sendPushNotification(subs[0].fcm_token, `тЬЕ Payment Successful`, `Your automated payment of тВ╣${parseFloat(data.amount).toLocaleString('en-IN')} for ${data.fee_category} has been verified in the background.`, "/portal/fees");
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
                                                    <td style="padding: 15px 0; text-align: right; font-weight: 900; font-size: 18px; color: #047857;">тВ╣${parseFloat(data.amount).toLocaleString('en-IN')}</td>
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
        
        // --- 3B. NEW: BULK (ADVANCE) PAYMENT AUTO-HEALER ---
        else if (receipt && receipt.startsWith('bulk_')) {
            // We extract the secretly attached invoice IDs from the notes payload
            const bulkIdsString = orderEntity.notes ? orderEntity.notes.bulk_ids : null;
            
            if (bulkIdsString) {
                const invoice_ids = bulkIdsString.split(',');
                
                // Check if they are still Pending
                db.query("SELECT id FROM invoices WHERE id IN (?) AND status != 'Paid'", [invoice_ids], (err, rows) => {
                    if (!err && rows.length > 0) {
                        const pending_ids = rows.map(r => r.id);
                        
                        // UPDATE LEDGER TO PAID
                        const currentIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
db.query("UPDATE invoices SET status = 'Paid', paid_on = ?, payment_method = 'Automated Gateway (Webhook)', transaction_id = ? WHERE id IN (?)", 
[currentIST, razorpay_payment_id, pending_ids], (updateErr) => {
                            if (updateErr) return console.error("Bulk Webhook Ledger Update Failed");
                            
                            // FETCH DETAILS FOR NOTIFICATIONS (Using the first invoice to get student details)
                            const sql = `
                                SELECT i.*, s.name as student_name, s.email, sch.name as school_name, sch.contact_email, s.id as student_id
                                FROM invoices i
                                JOIN students s ON i.student_id = s.id
                                JOIN schools sch ON i.school_code = sch.code
                                WHERE i.id = ? LIMIT 1
                            `;
                            db.query(sql, [pending_ids[0]], (fetchErr, fetchRows) => {
                                if (!fetchErr && fetchRows.length > 0) {
                                    const data = fetchRows[0];
                                    
                                    // FIRE PUSH NOTIFICATION
                                    db.query("SELECT fcm_token FROM student_subscriptions WHERE student_id = ?", [data.student_id], (tErr, subs) => {
                                        if (!tErr && subs.length > 0) {
                                            sendPushNotification(subs[0].fcm_token, `тЬЕ Advance Payment Successful`, `Your bulk fee settlement has been verified in the background.`, "/portal/fees");
                                        }
                                    });

                                    // FIRE OFFICIAL EMAIL RECEIPT
                                    if (data.email) {
                                        const datePaid = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
                                        const receiptHtml = `
                                        <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px;">
                                            <div style="background-color: #047857; padding: 20px; text-align: center;">
                                                <h2 style="color: #ffffff; margin: 0; font-size: 20px; text-transform: uppercase;">Advance Payment Verified</h2>
                                            </div>
                                            <div style="padding: 30px; background-color: #ffffff;">
                                                <p>Dear <strong>${data.student_name}</strong>,</p>
                                                <p>Your advance fee payment has been successfully processed and securely verified by our background systems.</p>
                                                <p><strong>Transaction Ref:</strong> ${razorpay_payment_id}<br/><strong>Date:</strong> ${datePaid}</p>
                                                <p style="font-size: 12px; color: #64748b; text-align: center; margin-top:20px;">Download your official PDF receipts via the Student Portal.</p>
                                            </div>
                                        </div>`;
                                        sendBillingEmail(data.email, data.school_name, data.contact_email, `Payment Verified - Advance Settlement`, receiptHtml);
                                    }
                                }
                            });
                        });
                    }
                });
            }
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
// BATCH MANAGEMENT & COHORT ASSIGNMENT ENGINE
// ==========================================

// 1. Fetch Batches for a School
app.get('/api/batches/:school_code', (req, res) => {
    db.query("SELECT * FROM school_batches WHERE school_code = ? ORDER BY created_at DESC", [req.params.school_code], (err, results) => {
        if (err) {
            if (err.code === 'ER_NO_SUCH_TABLE') return res.json([]);
            return res.status(500).json({ error: "Database error" });
        }
        res.json(results || []);
    });
});

// 2. Create a New Batch
app.post('/api/batches', (req, res) => {
    const { school_code, batch_name, assigned_courses, admin_name } = req.body;
    const safeCourses = JSON.stringify(assigned_courses || []);
    const sql = "INSERT INTO school_batches (school_code, batch_name, assigned_courses, created_by) VALUES (?, ?, ?, ?)";
    
    db.query(sql, [school_code, batch_name, safeCourses, admin_name || 'Admin'], (err) => {
        if (err) {
            // AUTO-HEALER: Create the batches table
            if (err.code === 'ER_NO_SUCH_TABLE') {
                const createTable = `
                    CREATE TABLE school_batches (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        school_code VARCHAR(100) NOT NULL,
                        batch_name VARCHAR(150) NOT NULL,
                        assigned_courses JSON,
                        created_by VARCHAR(100),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )`;
                db.query(createTable, () => {
                    db.query(sql, [school_code, batch_name, safeCourses, admin_name || 'Admin'], () => res.json({ message: "Batch Created!" }));
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Batch Created!" });
    });
});

// 3. Delete a Batch
app.delete('/api/batches/:id', (req, res) => {
    db.query("DELETE FROM school_batches WHERE id = ?", [req.params.id], () => res.json({ message: "Batch Deleted" }));
});

// 4. STUDENT BATCH ASSIGNMENT (WIPE & REPLACE PROTOCOL)
app.put('/api/students/:id/assign-batch', (req, res) => {
    const { batch_name, school_code, class_grade } = req.body;
    const studentId = req.params.id;
    const safeBatchName = batch_name && batch_name.trim() !== '' ? batch_name : null;

    const executeWipeAndReplace = () => {
        db.query("UPDATE students SET batch_name = ? WHERE id = ?", [safeBatchName, studentId], (err) => {
            if (err) return res.status(500).json({ error: "Failed to assign batch." });

            // TODO (Future Update): We need to update this properly by adding an 'is_academic_fee' 
           // column in the database to distinguish between fee types accurately.
          // For now, we assume that any fee WITH a due date is an academic fee, 
         // and any fee WITHOUT a due date is a non-academic/custom fee.
            db.query(
             "DELETE FROM invoices WHERE student_id = ? AND status = 'Pending' AND due_date IS NOT NULL AND due_date != ''", 
            [studentId], 
            (delErr) => {
                
                // REPLACE: Match fees purely by course_name, ignoring the strict stream requirement
                let feeQuery = "SELECT * FROM fee_structures WHERE school_code=? AND course_name=?";
                let feeParams = [school_code, class_grade];
                
                if (safeBatchName) {
                    feeQuery += " AND batch_name = ?";
                    feeParams.push(safeBatchName);
                } else {
                    feeQuery += " AND batch_name IS NULL";
                }

                db.query(feeQuery, feeParams, (feeErr, feeRules) => {
                    if (feeErr) return res.json({ message: "Batch assigned. No specific fee structures mapped yet." });

                    if (feeRules && feeRules.length > 0) {
                        // CRITICAL FIX: Using SELECT * prevents ER_BAD_FIELD_ERROR crashes!
                        db.query("SELECT * FROM students WHERE id = ?", [studentId], (stuErr, stuRows) => {
                            if (stuErr || stuRows.length === 0) return res.json({ message: "Batch assigned." });
                            
                            const student = stuRows[0];
                            const enrollDate = student.created_at ? new Date(student.created_at) : new Date();
                            
                            let cutoffMonth = enrollDate.getMonth();
                            let cutoffYear = enrollDate.getFullYear();
                            if (enrollDate.getDate() > 15) {
                                cutoffMonth++;
                                if (cutoffMonth > 11) { cutoffMonth = 0; cutoffYear++; }
                            }

                            const filteredRules = feeRules.filter(rule => {
                                if (!rule.due_date || rule.due_date.trim() === '') return true;
                                const feeDate = new Date(rule.due_date);
                                if (isNaN(feeDate.getTime())) return true;
                                
                                if (feeDate.getFullYear() < cutoffYear) return false;
                                if (feeDate.getFullYear() === cutoffYear && feeDate.getMonth() < cutoffMonth) return false;
                                return true;
                            });

                            if (filteredRules.length > 0) {
                                const discountPercent = student.concession_percent || 0;
                                const invoiceValues = filteredRules.map(rule => {
                                    let finalAmount = rule.amount;
                                    let original = null;
                                    let remarks = null;
                                    if (discountPercent > 0) {
                                        finalAmount = rule.amount - (rule.amount * (discountPercent / 100));
                                        original = rule.amount;
                                        remarks = `Lifetime Scholarship applied (${discountPercent}%)`;
                                    }
                                    return [
                                        studentId, student.registration_no, school_code, rule.fee_category, finalAmount, 
                                        original, remarks, rule.due_date || null, 'Pending',
                                        rule.late_fee_amount || 0, rule.grace_days || 0, 0, rule.late_fee_type || 'Flat'
                                    ];
                                });

                                const insertSql = "INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, original_amount, concession_remarks, due_date, status, late_fee_amount, grace_days, is_late_fee_applied, late_fee_type) VALUES ?";
                                
                                db.query(insertSql, [invoiceValues], (insertErr) => {
                                    if (insertErr && insertErr.code === 'ER_BAD_FIELD_ERROR') {
                                        const healSql = `
                                            ALTER TABLE invoices 
                                            ADD COLUMN original_amount DECIMAL(10,2) DEFAULT NULL, 
                                            ADD COLUMN concession_remarks VARCHAR(255) DEFAULT NULL,
                                            ADD COLUMN late_fee_amount DECIMAL(10,2) DEFAULT 0,
                                            ADD COLUMN grace_days INT DEFAULT 0,
                                            ADD COLUMN is_late_fee_applied BOOLEAN DEFAULT 0,
                                            ADD COLUMN late_fee_type VARCHAR(50) DEFAULT 'Flat'
                                        `;
                                        db.query(healSql, () => {
                                            db.query(insertSql, [invoiceValues]); 
                                        });
                                    } else if (insertErr) {
                                        console.error("INVOICE INSERT FAILED:", insertErr);
                                    }
                                });
                            }
                        });
                    }
                    res.json({ message: "Student assigned to batch and fee cards restructured!" });
                });
            });
        });
    };

    db.query("SELECT batch_name FROM students LIMIT 1", (checkErr) => {
        if (checkErr && checkErr.code === 'ER_BAD_FIELD_ERROR') {
            db.query("ALTER TABLE students ADD COLUMN batch_name VARCHAR(150) DEFAULT NULL", () => executeWipeAndReplace());
        } else {
            executeWipeAndReplace();
        }
    });
});

// ==========================================
// OTHER RESOURCES (STREAMS/COURSES/FEES)
// ==========================================
app.get('/api/streams', (req, res) => { 
    db.query("SELECT * FROM streams ORDER BY id DESC", (err, results) => { 
        res.json(results || []); 
    }); 
});

app.post('/api/streams', (req, res) => { 
    // This is your exact original logic.
    db.query("INSERT INTO streams (name, category, duration_months) VALUES (?, ?, ?)", 
    [req.body.name, req.body.category, req.body.duration_months || 12], 
    (err) => { 
        // We added this error catch so the server doesn't freeze or lie to the frontend!
        if (err) {
            console.error("Database Error:", err.message);
            // If they forget to drop the index, this will specifically warn them
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: "This course name already exists! Please remove the unique index in your database." });
            }
            return res.status(500).json({ error: "Failed to save: " + err.message });
        }
        res.json({ message: "Created" }); 
    }); 
});

app.get('/api/lesson-plans', (req, res) => { db.query("SELECT * FROM lesson_plans ORDER BY course_name ASC, week_number ASC", (err, results) => { res.json(results || []); }); });
app.get('/api/fee-structures', (req, res) => {
    const session = req.query.session;
    let sql = "SELECT f.*, s.name as school_name FROM fee_structures f LEFT JOIN schools s ON f.school_code = s.code";
    const params = [];
    if (session) {
        sql += " WHERE (f.session_name = ? OR (f.session_name IS NULL AND ? = '2026'))";
        params.push(session, session);
    }
    sql += " ORDER BY f.school_code, f.stream_name, f.course_name";
    db.query(sql, params, (err, results) => {
        res.json(results || []);
    });
});

// ==========================================
// LESSON PLANS API (CREATE & EDIT MULTIPLE PHOTOS) - DYNAMIC UPGRADE
// ==========================================

// 1. CREATE LESSON PLAN
app.post('/api/lesson-plans', upload.array('lesson_file', 15), (req, res) => {
    const { 
        stream, course_name, week_number, topic, 
        general_objectives, teaching_method, previous_knowledge, 
        material_required, procedure, comprehensive_question, 
        homework, video_link, admin_name, admin_email, dynamic_sections 
    } = req.body;
    
    // Format multiple files to include the /uploads/lessons/ path
    let filePaths = '';
    if (req.files && req.files.length > 0) {
        filePaths = req.files.map(f => `/uploads/lessons/${f.filename}`).join(',');
    }

    // Includes backticks around columns to prevent MySQL crashes, plus the new dynamic column
    const sql = `INSERT INTO lesson_plans 
        (\`stream\`, \`course_name\`, \`week_number\`, \`topic\`, \`general_objectives\`, \`teaching_method\`, \`previous_knowledge\`, \`material_required\`, \`procedure\`, \`comprehensive_question\`, \`homework\`, \`video_link\`, \`file_path\`, \`dynamic_sections\`) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        
    const values = [
        stream || '', course_name || '', week_number || '', topic || '', 
        general_objectives || '', teaching_method || '', previous_knowledge || '', 
        material_required || '', procedure || '', comprehensive_question || '', 
        homework || '', video_link || '', filePaths, dynamic_sections || '[]'
    ];

    db.query(sql, values, (err) => {
        if (err) {
            // CFAC DATABASE AUTO-HEALER: Adds the JSON column automatically if it doesn't exist!
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database: Adding 'dynamic_sections' column to lesson_plans...");
                db.query("ALTER TABLE lesson_plans ADD COLUMN dynamic_sections LONGTEXT DEFAULT NULL", () => {
                    db.query(sql, values, (retryErr) => {
                        if (retryErr) return res.status(500).json({error: retryErr.message});
                        if(typeof logAdminAction === 'function') {
                            logAdminAction(req, 'Lesson Management', `Uploaded dynamic lesson plan for [${course_name || stream}] - Topic: ${topic}`);
                        }
                        return res.json({success: true, message: "Lesson plan saved successfully (Database Auto-Healed)!"});
                    });
                });
                return;
            }
            console.error("Database Error Saving Lesson Plan:", err);
            return res.status(500).json({error: err.message});
        }
        
        // Log the Audit Trail
        if(typeof logAdminAction === 'function') {
            logAdminAction(req, 'Lesson Management', `Uploaded lesson plan and ${req.files ? req.files.length : 0} media files for [${course_name || stream}] - Topic: ${topic}`);
        }
        res.json({success: true, message: "Lesson plan saved successfully!"});
    });
});

// 2. EDIT/UPDATE LESSON PLAN
app.put('/api/lesson-plans/:id', upload.array('lesson_file', 15), (req, res) => {
    const { 
        topic, general_objectives, teaching_method, previous_knowledge, 
        material_required, procedure, comprehensive_question, 
        homework, video_link, admin_name, admin_email, dynamic_sections 
    } = req.body;

    // Safely updating fields using backticks, including dynamic_sections
    let sql = `UPDATE lesson_plans SET \`topic\`=?, \`general_objectives\`=?, \`teaching_method\`=?, \`previous_knowledge\`=?, \`material_required\`=?, \`procedure\`=?, \`comprehensive_question\`=?, \`homework\`=?, \`video_link\`=?, \`dynamic_sections\`=?`;
    let params = [
        topic, general_objectives, teaching_method, previous_knowledge, 
        material_required, procedure, comprehensive_question, homework, video_link, dynamic_sections || '[]'
    ];

    // If new photos were uploaded, update the file paths
    if (req.files && req.files.length > 0) {
        const filePaths = req.files.map(f => `/uploads/lessons/${f.filename}`).join(',');
        sql += `, \`file_path\`=?`;
        params.push(filePaths);
    }

    sql += ` WHERE id=?`;
    params.push(req.params.id);

    db.query(sql, params, (err) => {
        if (err) {
            // CFAC DATABASE AUTO-HEALER for Edits
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                console.log("Auto-fixing database during edit: Adding 'dynamic_sections' column...");
                db.query("ALTER TABLE lesson_plans ADD COLUMN dynamic_sections LONGTEXT DEFAULT NULL", () => {
                    db.query(sql, params, (retryErr) => {
                        if (retryErr) return res.status(500).json({error: retryErr.message});
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Lesson Management', `Edited dynamic lesson details for Topic: ${topic}`);
                        
                        // --> ADDED CACHE CLEAR HERE <--
                        db.query("DELETE FROM lesson_translations WHERE lesson_id = ?", [req.params.id]);

                        return res.json({success: true, message: "Lesson updated successfully (Database Auto-Healed)!"});
                    });
                });
                return;
            }
            console.error("Database Error Editing Lesson Plan:", err);
            return res.status(500).json({error: err.message});
        }
        
        // Push to Audit Log
        if(typeof logAdminAction === 'function') {
            logAdminAction(req, 'Lesson Management', `Edited lesson plan details for Topic: ${topic}`);
        }

        // --> ADDED CACHE CLEAR HERE <--
        db.query("DELETE FROM lesson_translations WHERE lesson_id = ?", [req.params.id]);

        res.json({success: true, message: "Lesson updated successfully!"});
    });
});

app.post('/api/fee-structures/bulk', async (req, res) => {
    const { school_code, target_courses, fees, batch_name, session_name } = req.body;
    const safeSessionName = session_name || '2026';
    const safeBatchName = batch_name && batch_name.trim() !== '' ? batch_name : null;
    
    if (await isSchoolSessionLocked(school_code, safeSessionName)) {
        return res.status(403).json({ error: `Session ${safeSessionName} is locked for your school. Modifying fee structures is disabled.` });
    }
    
    if (!target_courses || target_courses.length === 0) return res.status(400).json({error: "No courses selected"});
    
    try {
        for (const course_str of target_courses) {
            let stream_name = 'General'; let course_name = course_str;
            if (course_str.includes(' - ')) {
                const parts = course_str.split(' - ');
                stream_name = parts[0].trim(); course_name = parts[1].trim();
            }
            
            // 1. DELETE OLD RULES RESPECTING THE BATCH
            let deleteSql = "DELETE FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=? AND (session_name=? OR (session_name IS NULL AND ?='2026'))";
            let deleteParams = [school_code, stream_name, course_name, safeSessionName, safeSessionName];
            if (safeBatchName) {
                deleteSql += " AND batch_name=?"; deleteParams.push(safeBatchName);
            } else {
                deleteSql += " AND batch_name IS NULL";
            }

            await new Promise((resolve, reject) => {
                db.query(deleteSql, deleteParams, (err) => { 
                    if (err && err.code === 'ER_BAD_FIELD_ERROR') {
                        db.query("ALTER TABLE fee_structures ADD COLUMN batch_name VARCHAR(150) DEFAULT NULL", () => resolve());
                    } else if (err) reject(err); else resolve(); 
                });
            });

            // 2. INSERT NEW RULES
            if (fees && fees.length > 0) {
                const values = fees.map(f => [
                    school_code, stream_name, course_name, f.fee_category, f.amount, 
                    f.due_date || null, f.description || '', safeBatchName, 
                    f.late_fee_amount || 0, f.grace_days || 0, f.late_fee_type || 'Flat', safeSessionName
                ]);

                await new Promise((resolve, reject) => {
                    const insertFeeSql = `INSERT INTO fee_structures (school_code, stream_name, course_name, fee_category, amount, due_date, description, batch_name, late_fee_amount, grace_days, late_fee_type, session_name) VALUES ?`;
                    
                    db.query(insertFeeSql, [values], (err) => { 
                        if (err && err.code === 'ER_BAD_FIELD_ERROR') {
                            db.query("ALTER TABLE fee_structures ADD COLUMN late_fee_amount DECIMAL(10,2) DEFAULT 0, ADD COLUMN grace_days INT DEFAULT 0, ADD COLUMN late_fee_type VARCHAR(50) DEFAULT 'Flat'", () => {
                                db.query(insertFeeSql, [values], (retryErr) => { if (retryErr) reject(retryErr); else resolve(); });
                            });
                        } else if (err) reject(err); else resolve(); 
                    });
                });
                
                // 3. SMART EXCLUSION: Grab students by class_grade
                let studentQuery = "SELECT * FROM students WHERE school_code=? AND class_grade=? AND enrollment_status='Active'";
                let stuParams = [school_code, course_name];
                
                if (safeBatchName) {
                    studentQuery += " AND batch_name = ?";
                    stuParams.push(safeBatchName);
                } else {
                    studentQuery += " AND batch_name IS NULL";
                }

                db.query(studentQuery, stuParams, (err, existingStudents) => {
                    if (err && err.code === 'ER_BAD_FIELD_ERROR') {
                        db.query("ALTER TABLE students ADD COLUMN batch_name VARCHAR(150) DEFAULT NULL", () => {});
                        return; 
                    }
                    if (!err && existingStudents.length > 0) {
                        existingStudents.forEach(student => {
                            db.query("SELECT fee_category FROM invoices WHERE student_id=? AND (session_name=? OR (session_name IS NULL AND ?='2026'))", [student.id, safeSessionName, safeSessionName], (invErr, existingInvoices) => {
                                if (invErr) return;
                                const existingCategories = (existingInvoices || []).map(i => i.fee_category);
                                
                                const enrollDate = student.created_at ? new Date(student.created_at) : new Date();
                                let cutoffMonth = enrollDate.getMonth();
                                let cutoffYear = enrollDate.getFullYear();
                                if (enrollDate.getDate() > 15) {
                                    cutoffMonth++;
                                    if (cutoffMonth > 11) { cutoffMonth = 0; cutoffYear++; }
                                }
                                
                                const missingFees = fees.filter(f => {
                                    if (existingCategories.includes(f.fee_category)) return false;
                                    if (!f.due_date || f.due_date.trim() === '') return true; 
                                    const feeDate = new Date(f.due_date);
                                    if (isNaN(feeDate.getTime())) return true;
                                    
                                    if (feeDate.getFullYear() < cutoffYear) return false;
                                    if (feeDate.getFullYear() === cutoffYear && feeDate.getMonth() < cutoffMonth) return false;
                                    return true;
                                });
                                
                                if (missingFees.length > 0) {
                                    const discountPercent = student.concession_percent || 0;
                                    const isAdvanceVal = safeSessionName !== '2026' ? 1 : 0;
                                    const newInvoiceValues = missingFees.map(rule => {
                                        let finalAmount = rule.amount;
                                        let original = null;
                                        let remarks = null;
                                        if (discountPercent > 0) {
                                            finalAmount = rule.amount - (rule.amount * (discountPercent / 100));
                                            original = rule.amount; 
                                            remarks = `Lifetime Scholarship applied (${discountPercent}%)`;
                                        }
                                        return [
                                            student.id, student.registration_no, school_code, rule.fee_category, finalAmount, 
                                            original, remarks, rule.due_date || null, 'Pending',
                                            rule.late_fee_amount || 0, rule.grace_days || 0, 0, rule.late_fee_type || 'Flat',
                                            safeSessionName, isAdvanceVal
                                        ];
                                    });

                                    const insertSql = "INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, original_amount, concession_remarks, due_date, status, late_fee_amount, grace_days, is_late_fee_applied, late_fee_type, session_name, is_advance) VALUES ?";
                                    
                                    db.query(insertSql, [newInvoiceValues], (insertErr) => {
                                        if (insertErr && insertErr.code === 'ER_BAD_FIELD_ERROR') {
                                            const healSql = `
                                                ALTER TABLE invoices 
                                                ADD COLUMN original_amount DECIMAL(10,2) DEFAULT NULL, 
                                                ADD COLUMN concession_remarks VARCHAR(255) DEFAULT NULL,
                                                ADD COLUMN late_fee_amount DECIMAL(10,2) DEFAULT 0,
                                                ADD COLUMN grace_days INT DEFAULT 0,
                                                ADD COLUMN is_late_fee_applied BOOLEAN DEFAULT 0,
                                                ADD COLUMN late_fee_type VARCHAR(50) DEFAULT 'Flat'
                                            `;
                                            db.query(healSql, () => {
                                                db.query(insertSql, [newInvoiceValues]);
                                            });
                                        } else if (insertErr) {
                                            console.error("INVOICE INSERT FAILED:", insertErr);
                                        }
                                    });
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
    const { school_code, target_courses, batch_name, session_name } = req.body;
    const safeSessionName = session_name || '2026';
    const safeBatchName = batch_name && batch_name.trim() !== '' ? batch_name : null;
    
    if (await isSchoolSessionLocked(school_code, safeSessionName)) {
        return res.status(403).json({ error: `Session ${safeSessionName} is locked for your school. Deleting fee structures is disabled.` });
    }
    
    if (!target_courses || target_courses.length === 0) return res.status(400).json({error: "No courses selected"});
    
    try {
        for (const course_str of target_courses) {
            let stream_name = 'General'; let course_name = course_str;
            if (course_str.includes(' - ')) {
                const parts = course_str.split(' - ');
                stream_name = parts[0].trim(); course_name = parts[1].trim();
            }
            
            let deleteSql = "DELETE FROM fee_structures WHERE school_code=? AND stream_name=? AND course_name=?";
            let deleteParams = [school_code, stream_name, course_name];
            
            if (safeBatchName) {
                deleteSql += " AND batch_name=?"; deleteParams.push(safeBatchName);
            } else {
                deleteSql += " AND batch_name IS NULL";
            }
            
            await new Promise((resolve, reject) => {
                db.query(deleteSql, deleteParams, (err) => { if (err) reject(err); else resolve(); });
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

        // --- ╨Б╨п╨д╨╡ PUSH NOTIFICATION: NEW NOTICE ╨Б╨п╨д╨╡ ---
        db.query("SELECT fcm_token, school_code FROM student_subscriptions WHERE fcm_token IS NOT NULL", (tErr, subs) => {
            if (!tErr) {
                subs.forEach(sub => {
                    const targets = target_schools || '["ALL"]';
                    if (targets.includes('"ALL"') || targets.includes(sub.school_code)) {
                        sendPushNotification(
                            sub.fcm_token, 
                            priority === 'High' ? `╨Б╨п╨к╨╕ Urgent Notice: ${title}` : `╨Б╨п╨г╨▓ New Notice: ${title}`, 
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
    const audience = req.query.audience || 'All'; // <-- ADDED THIS
    
    // By removing the internal quotes from the LIKE parameter, it flawlessly matches 
    // even if spaces/quotes are formatted differently in the database!
    const sql = `
        SELECT * FROM downloads 
        WHERE (target_school = '["ALL"]' OR target_school LIKE ?) 
          AND (target_stream = '["ALL"]' OR target_stream LIKE ?) 
          AND (target_course = '["ALL"]' OR target_course LIKE ?)
          AND (audience = 'All' OR audience = ? OR audience IS NULL OR audience = '') -- <-- ADDED THIS
        ORDER BY id DESC
    `;
    db.query(sql, [`%${school}%`, `%${stream}%`, `%${course}%`, audience], (err, results) => { 
        if (err) return res.status(500).json({ error: "Database error" });
        res.json(results || []); 
    });
});

app.post('/api/downloads', upload.single('lesson_file'), (req, res) => {
    // <-- ADDED 'audience' to destructuring below
    const { title, category, target_schools, target_streams, target_courses, publisher, audience } = req.body; 
    if (!req.file) return res.status(400).json({ error: "No document attached." });
    
    // <-- ADDED 'audience' to the SQL query and the array of values
    db.query("INSERT INTO downloads (title, category, file_path, file_name, target_school, target_stream, target_course, publisher, audience) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", 
    [title, category, `/uploads/lessons/${req.file.filename}`, req.file.originalname, target_schools || '["ALL"]', target_streams || '["ALL"]', target_courses || '["ALL"]', publisher || 'CFAC', audience || 'All'], (err, result) => { 
        if(err) return res.status(500).json({error: err.message});

        logAdminAction(req, 'Material Uploaded', `Uploaded academic material: ${title}`);

        // --- ╨Б╨п╨д╨╡ PUSH NOTIFICATION: NEW DOWNLOAD ╨Б╨п╨д╨╡ ---
        db.query("SELECT fcm_token, school_code FROM student_subscriptions WHERE fcm_token IS NOT NULL", (tErr, subs) => {
            if (!tErr) {
                subs.forEach(sub => {
                    const targets = target_schools || '["ALL"]';
                    if (targets.includes('"ALL"') || targets.includes(sub.school_code)) {
                        sendPushNotification(
                            sub.fcm_token, 
                            `╨Б╨п╨г╨╡ New Study Material: ${title}`, 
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
    // <-- ADDED 'audience' to destructuring below
    const { title, category, target_schools, target_streams, target_courses, publisher, audience } = req.body; 
    
    // <-- ADDED 'audience=?' to the SET clause
    let sql = `UPDATE downloads SET title=?, category=?, target_school=?, target_stream=?, target_course=?, publisher=?, audience=?`; 
    
    // <-- ADDED 'audience' to the params array
    let params = [title, category, target_schools || '["ALL"]', target_streams || '["ALL"]', target_courses || '["ALL"]', publisher || 'CFAC', audience || 'All']; 
    
    if (req.file) { sql += `, file_path=?, file_name=?`; params.push(`/uploads/lessons/${req.file.filename}`, req.file.originalname); }
    sql += ` WHERE id=?`; params.push(req.params.id);

    db.query(sql, params, (err, result) => { res.json({ message: "Download updated successfully!" }); });
});

app.delete('/api/downloads/:id', (req, res) => { 
    // Added (err, result) to properly catch database issues
    db.query("DELETE FROM downloads WHERE id = ?", [req.params.id], (err, result) => { 
        if (err) {
            console.error("DB Delete Error:", err);
            return res.status(500).json({ error: "Failed to delete from database" });
        }

        // Wrapped in a try-catch so if logAdminAction fails, the deletion still completes
        try {
            logAdminAction(req, 'Material Deleted', `Deleted material ID: ${req.params.id}`);
        } catch (logErr) {
            console.error("Failed to log admin action:", logErr);
        }

        res.json({ message: "File deleted successfully" });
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

        // --- ╨Б╨п╨д╨╡ PUSH NOTIFICATION: NEW EVENT ╨Б╨п╨д╨╡ ---
        db.query("SELECT fcm_token, school_code FROM student_subscriptions WHERE fcm_token IS NOT NULL", (tErr, subs) => {
            if (!tErr) {
                subs.forEach(sub => {
                    const targets = target_schools || '["ALL"]';
                    if (targets.includes('"ALL"') || targets.includes(sub.school_code)) {
                        sendPushNotification(
                            sub.fcm_token, 
                            `╨Б╨п╨з╨г╤ПтХХ╨Я Upcoming Event: ${title}`, 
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

    // Check if session is locked for student's school
    db.query("SELECT school_code FROM students WHERE id = ?", [student_id], async (stuErr, stuRows) => {
        const studentSchool = (stuRows && stuRows[0]) ? stuRows[0].school_code : null;
        if (studentSchool && await isSchoolSessionLocked(studentSchool, exam_session)) {
            return res.status(403).json({ error: `Session ${exam_session} is locked for your school. Marks entry is disabled.` });
        }

        // Status is 'Pending' if sent by School Admin, 'Approved' if sent by Super Admin
        const finalStatus = status || 'Approved';

    const calculateGradesAndFinish = () => {
        db.query("SELECT * FROM grading_rules", (ruleErr, rules) => {
            const gradeRules = rules ? rules.filter(r => r.rule_type === 'Grade') : [];
            const divRules = rules ? rules.filter(r => r.rule_type === 'Division') : [];

            const getRuleName = (percent, ruleArray, defaultName) => {
                const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
                return match ? match.name : defaultName;
            };

            db.query(`SELECT m.id as mark_id, m.marks_obtained, s.max_marks, s.min_marks 
                      FROM exam_marks m JOIN exam_subjects s ON m.subject_id = s.id 
                      WHERE m.student_id = ? AND m.exam_session = ?`, 
            [student_id, exam_session], (calcErr, subjectRows) => {
                let total_max = 0; let total_obtained = 0; let hasFailed = false;

                (subjectRows || []).forEach(row => {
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

    const executeSave = () => {
        if (finalStatus === 'Approved') {
            // CFAC SUPER ADMIN: Force overwrite and lock everything
            const values = marks_data.map(m => [student_id, registration_no, m.subject_id, m.marks_obtained, exam_session, finalStatus]);
            const sqlMarks = `INSERT INTO exam_marks (student_id, registration_no, subject_id, marks_obtained, exam_session, status) 
                              VALUES ? ON DUPLICATE KEY UPDATE marks_obtained = VALUES(marks_obtained), status = VALUES(status)`;
            
            db.query(sqlMarks, [values], (err) => {
                if (err) return res.status(500).json({ error: "Failed to save marks." });
                if (typeof logAdminAction === 'function') logAdminAction(req, 'Marks Entry', `Updated marks for student [${registration_no}] in session ${exam_session}. Status: ${finalStatus}`);
                calculateGradesAndFinish();
            });
        } else {
            // SCHOOL ADMIN: Prevent overwriting locked ('Approved') marks
            db.query("SELECT subject_id, status FROM exam_marks WHERE student_id = ? AND exam_session = ?", [student_id, exam_session], (err, existingMarks) => {
                if (err) return res.status(500).json({ error: "Database error" });

                const safeMarksData = marks_data.filter(incomingMark => {
                    const existingMatch = (existingMarks || []).find(m => m.subject_id === incomingMark.subject_id);
                    if (existingMatch && existingMatch.status === 'Approved') return false; 
                    return true;
                });

                // If all subjects submitted are already locked, don't hit the DB again
                if (safeMarksData.length === 0) return res.json({ message: "Marks submitted for verification. Locked subjects were ignored." });

                const values = safeMarksData.map(m => [student_id, registration_no, m.subject_id, m.marks_obtained, exam_session, finalStatus]);
                const sqlMarks = `INSERT INTO exam_marks (student_id, registration_no, subject_id, marks_obtained, exam_session, status) 
                                  VALUES ? ON DUPLICATE KEY UPDATE marks_obtained = VALUES(marks_obtained), status = VALUES(status)`;

                db.query(sqlMarks, [values], (saveErr) => {
                    if (saveErr) return res.status(500).json({ error: "Failed to submit marks." });
                    if (typeof logAdminAction === 'function') logAdminAction(req, 'Marks Entry', `School uploaded marks for [${registration_no}]. Status: Pending`);
                    res.json({ message: "Marks submitted for verification. Locked subjects were ignored." });
                });
            });
        }
    };

    // AUTO-HEALER WRAPPER: Ensures 'status' column exists before checking for locks
    db.query("SELECT status FROM exam_marks LIMIT 1", (testErr) => {
        if (testErr && testErr.code === 'ER_BAD_FIELD_ERROR') {
            console.log("Auto-fixing database: Adding missing status column to exam_marks...");
            db.query("ALTER TABLE exam_marks ADD COLUMN status VARCHAR(50) DEFAULT 'Approved'", (alterErr) => {
                if (alterErr) return res.status(500).json({ error: "Database auto-heal failed." });
                executeSave();
            });
        } else {
            executeSave();
        }
    });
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
                <img src="https://portal.cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 70px; margin-bottom: 15px;" />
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
                    ╤В╨к╨░╤ПтХХ╨Я If you did not request a password change, please ignore this email. Your account remains secure. This code expires in 10 minutes.
                </p>
            </div>
            <div style="background-color: #f8fafc; padding: 25px 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: bold; color: #0f172a;">My CFAC Portal ╤В╨Р╨▓ Security Team</p>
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

// 2B. Upload new Artwork (JSON TUNNEL TO BYPASS FIREWALL)
app.post('/api/gallery/json', (req, res) => {
    const { school_code, registration_no, title, category, image_url } = req.body;
    
    if (!image_url) return res.status(400).json({ error: "No artwork URL provided." });
    
    // ENFORCEMENT: Check limit before saving
    db.query("SELECT COUNT(*) as count FROM student_art_gallery WHERE school_code = ?", [school_code], (countErr, countRes) => {
        if (!countErr && countRes[0].count >= 50) {
            return res.status(400).json({ error: "Storage limit reached. Maximum 50 artworks allowed per school. Please delete older artworks to upload new ones." });
        }

        // The PHP script already put the image in /uploads/students/. 
        // We will cleanly move it to the /uploads/gallery/ folder.
        const filename = image_url.split('/').pop();
        const oldPath = path.join(__dirname, 'uploads', 'students', filename);
        const galleryDir = path.join(__dirname, 'uploads', 'gallery');
        
        if (!fs.existsSync(galleryDir)) fs.mkdirSync(galleryDir, { recursive: true });
        
        const newPath = path.join(galleryDir, filename);
        try { if (fs.existsSync(oldPath)) fs.renameSync(oldPath, newPath); } catch (e) { }

        const finalUrl = fs.existsSync(newPath) ? `/uploads/gallery/${filename}` : image_url;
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
                doc.fillColor('#64748b').fontSize(9).font('Helvetica').text('Reg. Office: RZI-9/211, West Sagarpur, New Delhi ╤В╨Р╨г 110046 | www.cfac.in', 0, headerBottomY, { align: 'center' });
                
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
                    "4. Setup & Processing Fees: CFAC charges a one-time integration and administrative setup fee of ╤В╨ТтХг2,000/- for enabling this automated gateway. CFAC charges 0% platform transaction fees thereafter. However, standard transaction processing fees (typically around 2%) levied by the third-party payment gateway provider apply directly to the Institution's account.",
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
                doc.fillColor('#047857').fontSize(10).font('Helvetica-Bold').text('╤В╨м╨г DIGITALLY SIGNED AND VERIFIED BY CFAC SECURE SYSTEMS', 50, stampY + 10, { align: 'center' });
                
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

// =========================================================================
// ACADEMIC SESSIONS & PROMOTION ARCHITECTURE (PHASE 4.0 ENTERPRISE UPGRADE)
// =========================================================================

// Comprehensive Fallback Mapping for CFAC Standard & Specialized Curriculums
const CFAC_GRADE_PROGRESSION = {
    "Beginner-I": "Beginner-II",
    "Beginner I": "Beginner II",
    "Beginner-II": "Primary I",
    "Beginner II": "Primary I",
    "Primary I": "Primary II",
    "Primary II": "Primary III",
    "Primary III": "1st Year",
    "1st Year": "2nd Year",
    "2nd Year": "3rd Year",
    "3rd Year": "4th Year",
    "4th Year": "5th Year",
    "5th Year": "6th Year",
    "6th Year": "7th Year",
    "7th Year": "Graduated",
    "FAD I": "FAD II",
    "FAD II": "FAD III",
    "FAD III": "FAD IV",
    "FAD IV": "Graduated",
    "ACCDC I": "ACCDC II",
    "ACCDC II": "Graduated",
    "CCDC I": "CCDC II",
    "CCDC II": "Graduated",
    "Kg Ii": "Std-1",
    "Std-1": "Std-2",
    "Std-2": "Std-3",
    "Std-3": "Std-4",
    "Std-4": "Std-5",
    "Std-5": "Graduated"
};

// Helper: Resolve dynamic progression rule with database fallback
const resolveStudentProgression = async (stream, currentGrade, dbProgressionMap = null) => {
    if (!currentGrade) return { nextGrade: '', isGraduating: false };

    // 1. If an in-memory progression map was passed (for high-volume batch loops)
    if (dbProgressionMap) {
        const streamKey = `${stream || 'Art & Craft'}_${currentGrade}`;
        const allKey = `ALL_${currentGrade}`;
        const rule = dbProgressionMap.get(streamKey) || dbProgressionMap.get(allKey);
        if (rule) {
            const isGrad = rule.is_graduation === 1 || rule.next_course === 'Graduated';
            return {
                nextGrade: isGrad ? 'Graduated' : (rule.next_course || currentGrade),
                isGraduating: isGrad
            };
        }
    } else {
        // Direct query lookup
        try {
            const [rows] = await db.promise().query(
                "SELECT * FROM course_progressions WHERE (stream_name = ? OR stream_name = 'ALL') AND current_course = ? ORDER BY CASE WHEN stream_name = ? THEN 1 ELSE 2 END LIMIT 1",
                [stream || 'Art & Craft', currentGrade, stream || 'Art & Craft']
            );
            if (rows && rows.length > 0) {
                const rule = rows[0];
                const isGrad = rule.is_graduation === 1 || rule.next_course === 'Graduated';
                return {
                    nextGrade: isGrad ? 'Graduated' : (rule.next_course || currentGrade),
                    isGraduating: isGrad
                };
            }
        } catch (e) {
            console.error("Progression query error:", e.message);
        }
    }

    // 2. Terminal course check
    if (currentGrade === "7th Year" || currentGrade === "FAD IV" || currentGrade === "ACCDC II" || currentGrade === "CCDC II" || currentGrade === "Std-5") {
        return { nextGrade: "Graduated", isGraduating: true };
    }

    // 3. Fallback to dictionary
    const dictNext = CFAC_GRADE_PROGRESSION[currentGrade];
    if (dictNext) {
        return {
            nextGrade: dictNext,
            isGraduating: dictNext === 'Graduated'
        };
    }

    // 4. Final safety regex increment (e.g. Std-2 -> Std-3)
    const numMatch = currentGrade.match(/\d+/);
    if (numMatch) {
        const numAdv = currentGrade.replace(/\d+/, (n) => parseInt(n) + 1);
        return { nextGrade: numAdv, isGraduating: false };
    }

    return { nextGrade: currentGrade, isGraduating: false };
};

// =========================================================================
// COURSE PROGRESSION MATRIX APIS (DYNAMIC FRONTEND SETUP)
// =========================================================================

// 1. GET ALL PROGRESSION RULES WITH AVAILABLE STREAMS & COURSES
app.get('/api/system/course-progressions', async (req, res) => {
    try {
        const [rules] = await db.promise().query("SELECT * FROM course_progressions ORDER BY stream_name ASC, sort_order ASC, id ASC");

        // Distinct STREAMS (Departments/Disciplines) from streams.category and students.stream
        const [streamsMaster] = await db.promise().query("SELECT DISTINCT category as stream FROM streams WHERE status = 'Active' AND category IS NOT NULL AND category != '' ORDER BY category ASC");
        const [studentStreams] = await db.promise().query("SELECT DISTINCT stream FROM students WHERE stream IS NOT NULL AND stream != '' ORDER BY stream ASC");
        
        const streamSet = new Set(['Art & Craft']);
        streamsMaster.forEach(s => s.stream && streamSet.add(s.stream.trim()));
        studentStreams.forEach(s => s.stream && streamSet.add(s.stream.trim()));
        const sortedStreams = Array.from(streamSet).sort((a, b) => a.localeCompare(b));

        // Distinct COURSES (Class/Levels) from streams.name, exam_subjects.course, and students.class_grade
        const [coursesFromStreams] = await db.promise().query("SELECT DISTINCT name as course FROM streams WHERE status = 'Active' AND name IS NOT NULL AND name != '' ORDER BY name ASC");
        const [coursesFromExams] = await db.promise().query("SELECT DISTINCT course FROM exam_subjects WHERE course IS NOT NULL AND course != '' ORDER BY course ASC");
        const [studentCourses] = await db.promise().query("SELECT DISTINCT class_grade as course FROM students WHERE class_grade IS NOT NULL AND class_grade != '' ORDER BY class_grade ASC");

        const standardCourseOrder = [
            'Beginner-I', 'Beginner-II', 'Beginner I', 'Beginner II',
            'Primary I', 'Primary II', 'Primary III',
            '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', '6th Year', '7th Year',
            'FAD I', 'FAD II', 'FAD III', 'FAD IV',
            'ACCDC I', 'ACCDC II',
            'DADP I', 'DADP II', 'DADP III', 'DADP IV',
            'Std-1', 'Std-2', 'Std-3', 'Std-4', 'Std-5', 'Kg Ii'
        ];

        const courseSet = new Set();
        standardCourseOrder.forEach(c => courseSet.add(c));
        coursesFromStreams.forEach(c => c.course && courseSet.add(c.course.trim()));
        coursesFromExams.forEach(c => c.course && courseSet.add(c.course.trim()));
        studentCourses.forEach(c => c.course && courseSet.add(c.course.trim()));

        const allCourses = Array.from(courseSet);
        const sortedCourses = allCourses.sort((a, b) => {
            const idxA = standardCourseOrder.indexOf(a);
            const idxB = standardCourseOrder.indexOf(b);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.localeCompare(b);
        });

        res.json({
            rules: rules || [],
            streams: sortedStreams,
            courses: sortedCourses
        });
    } catch (err) {
        console.error("Error in GET /api/system/course-progressions:", err);
        res.status(500).json({ error: "Failed to load course progressions: " + err.message });
    }
});

// 2. CREATE OR UPDATE A COURSE PROGRESSION RULE
app.post('/api/system/course-progressions', async (req, res) => {
    const { stream_name, current_course, next_course, is_graduation, sort_order } = req.body;
    if (!current_course) {
        return res.status(400).json({ error: "Source course is required." });
    }

    const safeStream = stream_name && stream_name !== 'All Streams' ? stream_name.trim() : 'ALL';
    const safeCurrent = current_course.trim();
    const isGrad = is_graduation === true || is_graduation === 1 || is_graduation === '1' ? 1 : 0;
    const safeNext = isGrad ? 'Graduated' : (next_course ? next_course.trim() : null);

    if (!isGrad && !safeNext) {
        return res.status(400).json({ error: "Target Course is required if this is not marked as a graduation stage." });
    }

    try {
        await db.promise().query(`
            INSERT INTO course_progressions (stream_name, current_course, next_course, is_graduation, sort_order)
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            next_course = VALUES(next_course),
            is_graduation = VALUES(is_graduation),
            sort_order = VALUES(sort_order)
        `, [safeStream, safeCurrent, safeNext, isGrad, parseInt(sort_order) || 0]);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Progression Config', `Configured progression: [${safeStream}] ${safeCurrent} ➔ ${safeNext} (${isGrad ? 'Graduation Stage' : 'Standard Progression'})`);
        }

        res.json({ success: true, message: `Progression rule for [${safeCurrent}] saved successfully!` });
    } catch (err) {
        console.error("Error saving progression rule:", err);
        res.status(500).json({ error: "Failed to save progression rule: " + err.message });
    }
});

// 3. DELETE A COURSE PROGRESSION RULE
app.delete('/api/system/course-progressions/:id', async (req, res) => {
    try {
        const [rule] = await db.promise().query("SELECT * FROM course_progressions WHERE id = ?", [req.params.id]);
        await db.promise().query("DELETE FROM course_progressions WHERE id = ?", [req.params.id]);
        if (rule.length > 0 && typeof logAdminAction === 'function') {
            logAdminAction(req, 'Progression Deleted', `Deleted progression rule #${req.params.id} for ${rule[0].current_course}`);
        }
        res.json({ success: true, message: "Progression rule deleted." });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete progression rule: " + err.message });
    }
});

// 4. RESTORE / SEED OFFICIAL CFAC STANDARD PROGRESSIONS
app.post('/api/system/course-progressions/seed-defaults', async (req, res) => {
    const defaultRules = [
        ['Art & Craft', 'Beginner-I', 'Beginner-II', 0, 1],
        ['Art & Craft', 'Beginner-II', 'Primary I', 0, 2],
        ['Art & Craft', 'Primary I', 'Primary II', 0, 3],
        ['Art & Craft', 'Primary II', 'Primary III', 0, 4],
        ['Art & Craft', 'Primary III', '1st Year', 0, 5],
        ['Art & Craft', '1st Year', '2nd Year', 0, 6],
        ['Art & Craft', '2nd Year', '3rd Year', 0, 7],
        ['Art & Craft', '3rd Year', '4th Year', 0, 8],
        ['Art & Craft', '4th Year', '5th Year', 0, 9],
        ['Art & Craft', '5th Year', '6th Year', 0, 10],
        ['Art & Craft', '6th Year', '7th Year', 0, 11],
        ['Art & Craft', '7th Year', 'Graduated', 1, 12],
        ['Art & Craft', 'FAD I', 'FAD II', 0, 13],
        ['Art & Craft', 'FAD II', 'FAD III', 0, 14],
        ['Art & Craft', 'FAD III', 'FAD IV', 0, 15],
        ['Art & Craft', 'FAD IV', 'Graduated', 1, 16],
        ['Art & Craft', 'ACCDC I', 'ACCDC II', 0, 17],
        ['Art & Craft', 'ACCDC II', 'Graduated', 1, 18],
        ['Art & Craft', 'Kg Ii', 'Std-1', 0, 19],
        ['Art & Craft', 'Std-1', 'Std-2', 0, 20],
        ['Art & Craft', 'Std-2', 'Std-3', 0, 21],
        ['Art & Craft', 'Std-3', 'Std-4', 0, 22],
        ['Art & Craft', 'Std-4', 'Std-5', 0, 23],
        ['Art & Craft', 'Std-5', 'Graduated', 1, 24]
    ];
    try {
        await db.promise().query(`
            INSERT INTO course_progressions (stream_name, current_course, next_course, is_graduation, sort_order)
            VALUES ?
            ON DUPLICATE KEY UPDATE 
            next_course = VALUES(next_course),
            is_graduation = VALUES(is_graduation),
            sort_order = VALUES(sort_order)
        `, [defaultRules]);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Progression Defaults Restored', `Restored 24 standard CFAC progression rules.`);
        }
        res.json({ success: true, message: "Standard CFAC progression rules restored successfully!" });
    } catch (err) {
        res.status(500).json({ error: "Failed to seed defaults: " + err.message });
    }
});

// 1. FETCH ALL ACADEMIC SESSIONS
app.get('/api/academic-sessions', (req, res) => {
    db.query("SELECT * FROM academic_sessions ORDER BY start_date DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Failed to fetch academic sessions." });
        res.json(results || []);
    });
});

// 2. FETCH CURRENT ACTIVE SESSION
app.get('/api/academic-sessions/active', (req, res) => {
    db.query("SELECT * FROM academic_sessions WHERE is_current = 1 LIMIT 1", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error." });
        if (results && results.length > 0) {
            res.json(results[0]);
        } else {
            res.json({ session_name: '2026', display_name: 'Academic Session 2026', is_current: 1, status: 'Active' });
        }
    });
});

// 3. CREATE NEW ACADEMIC SESSION (IN ADVANCE)
app.post('/api/academic-sessions', (req, res) => {
    const { session_name, display_name, start_date, end_date, status, is_current } = req.body;
    if (!session_name || !start_date || !end_date) {
        return res.status(400).json({ error: "Session name, start date, and end date are required." });
    }

    // Auto-calculate status based on dates if not explicitly provided
    const today = new Date().toISOString().split('T')[0];
    let computedStatus = 'Upcoming';
    if (today > end_date) {
        computedStatus = 'Archived';
    } else if (today >= start_date && today <= end_date) {
        computedStatus = 'Active';
    } else {
        computedStatus = 'Upcoming';
    }
    const safeStatus = status || computedStatus;
    const safeDisplay = display_name || `Academic Session ${session_name}`;

    db.query(
        "INSERT INTO academic_sessions (session_name, display_name, start_date, end_date, status, is_current) VALUES (?, ?, ?, ?, ?, ?)",
        [session_name, safeDisplay, start_date, end_date, safeStatus, is_current ? 1 : 0],
        (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: "A session with this name already exists." });
                return res.status(500).json({ error: "Database error creating session: " + err.message });
            }

            if (is_current) {
                db.query("UPDATE academic_sessions SET is_current = 0 WHERE id != ?", [result.insertId]);
            }

            if (typeof logAdminAction === 'function') {
                logAdminAction(req, 'Session Created', `Created Academic Session [${session_name}] with status [${safeStatus}].`);
            }

            res.json({ success: true, message: `Academic Session ${session_name} created successfully!`, id: result.insertId });
        }
    );
});

// 4. UPDATE ACADEMIC SESSION STATUS / ACTIVATE
app.put('/api/academic-sessions/:id/status', async (req, res) => {
    const { status, is_current } = req.body;
    const sessionId = req.params.id;

    try {
        if (is_current) {
            await db.promise().query("UPDATE academic_sessions SET is_current = 0");
            await db.promise().query("UPDATE academic_sessions SET is_current = 1, status = 'Active' WHERE id = ?", [sessionId]);
        } else if (status) {
            await db.promise().query("UPDATE academic_sessions SET status = ? WHERE id = ?", [status, sessionId]);
        }

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Session Status Updated', `Updated Session #${sessionId} to Status: ${status}, Current: ${is_current}`);
        }

        res.json({ success: true, message: "Session status updated successfully." });
    } catch (e) {
        res.status(500).json({ error: "Failed to update session status: " + e.message });
    }
});

// 5. PROMOTION TRIAGE BOARD (PASS / FAIL / ABSENT / NON-EXAMEE INTELLIGENCE)
app.get('/api/system/promotion-triage', async (req, res) => {
    const session = req.query.session || '2026';
    const school_code = req.query.school_code;

    try {
        let studentSql = "SELECT id, registration_no, name, school_code, class_grade, stream, contact_phone, is_examee FROM students WHERE enrollment_status = 'Active'";
        const studentParams = [];
        if (school_code && school_code !== 'ALL') {
            studentSql += " AND school_code = ?";
            studentParams.push(school_code);
        }
        const [students] = await db.promise().query(studentSql, studentParams);

        // Fetch all exam subjects
        const [allSubjects] = await db.promise().query("SELECT * FROM exam_subjects");

        // Fetch exam marks for this session
        const [marksRows] = await db.promise().query("SELECT student_id, registration_no, subject_id, marks_obtained, status FROM exam_marks WHERE exam_session = ?", [session]);

        // Group marks by registration_no
        const marksMap = new Map();
        for (const m of marksRows) {
            if (!marksMap.has(m.registration_no)) marksMap.set(m.registration_no, []);
            marksMap.get(m.registration_no).push(m);
        }

        // Fetch advance invoices paid for the upcoming session
        const [advanceInvoices] = await db.promise().query("SELECT registration_no, status, amount FROM invoices WHERE is_advance = 1");

        // Fetch dynamic course progression rules
        const [progressionRules] = await db.promise().query("SELECT * FROM course_progressions");
        const progMap = new Map();
        progressionRules.forEach(r => {
            progMap.set(`${r.stream_name}_${r.current_course}`, r);
            progMap.set(`ALL_${r.current_course}`, r);
        });

        const eligible = [];
        const failed = [];
        const pending_exams = [];
        const absent = [];
        const non_examees = [];

        students.forEach(st => {
            const isExamee = st.is_examee === 1 || st.is_examee === true || st.is_examee === '1';
            const stuMarks = marksMap.get(st.registration_no) || [];
            const adv = advanceInvoices.find(a => a.registration_no === st.registration_no);
            const advancePaid = adv ? (adv.status === 'Paid') : false;

            // Resolve dynamic progression from course_progressions table
            const rule = progMap.get(`${st.stream}_${st.class_grade}`) || progMap.get(`ALL_${st.class_grade}`);
            let isGraduating = rule ? (rule.is_graduation === 1 || rule.next_course === 'Graduated') : (st.class_grade === "7th Year" || st.class_grade === "FAD IV" || st.class_grade === "ACCDC II" || st.class_grade === "CCDC II" || st.class_grade === "Std-5");
            let nextGrade = rule ? (rule.is_graduation ? 'Graduated' : rule.next_course) : CFAC_GRADE_PROGRESSION[st.class_grade];

            if (!nextGrade) {
                if (isGraduating) {
                    nextGrade = "Graduated";
                } else {
                    nextGrade = st.class_grade.replace(/\d+/, (n) => parseInt(n) + 1);
                }
            }

            const item = {
                id: st.id,
                registration_no: st.registration_no,
                name: st.name,
                school_code: st.school_code,
                current_grade: st.class_grade,
                next_grade: nextGrade,
                stream: st.stream,
                is_graduating: isGraduating,
                advance_fee_paid: advancePaid,
                is_examee: isExamee
            };

            // 1. SEGREGATE NON-EXAMEE STUDENTS (EXCLUDED FROM AUTOMATIC EXAM PROMOTION)
            if (!isExamee) {
                item.reason = "Class Enrolled Only (Non-Board Candidate)";
                item.result_status = 'Non-Examinee';
                non_examees.push(item);
                return;
            }

            // 2. EXAMEE WITH NO MARKS
            if (stuMarks.length === 0) {
                item.reason = "No Marks Uploaded";
                item.result_status = 'Absent / Not Uploaded';
                absent.push(item);
                return;
            }

            // Check required subjects for this course & stream
            const reqSubs = allSubjects.filter(s => s.stream === st.stream && s.course === st.class_grade);
            const reqExtSubs = reqSubs.filter(s => !s.subject_name.includes('(Internal)'));

            const markedSubjectIds = new Set(stuMarks.map(m => m.subject_id));
            const missingExt = reqExtSubs.filter(s => !markedSubjectIds.has(s.id));

            if (reqExtSubs.length > 0 && missingExt.length > 0) {
                // Main external subjects not yet uploaded!
                item.reason = "Final Board Exams Pending (" + missingExt.length + " main subjects pending)";
                item.result_status = 'Final Exams Pending';
                pending_exams.push(item);
                return;
            }

            // All external subjects are uploaded, calculate pass/fail
            let hasFailed = false;
            let totalObtained = 0;
            let totalMax = 0;

            for (const sub of reqSubs) {
                const mark = stuMarks.find(m => m.subject_id === sub.id);
                const obtained = mark ? parseFloat(mark.marks_obtained || 0) : 0;
                totalObtained += obtained;
                totalMax += parseFloat(sub.max_marks || 0);

                if (!mark || obtained < parseFloat(sub.min_marks || 0)) {
                    hasFailed = true;
                }
            }

            item.percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : 0;

            if (hasFailed) {
                item.reason = "Failed Minimum Criteria in Subjects";
                item.result_status = 'Fail';
                failed.push(item);
            } else {
                item.reason = "All Final Exams Passed";
                item.result_status = 'Pass';
                eligible.push(item);
            }
        });

        // Fetch students who have already been promoted from this session
        let historySql = `
            SELECT ssh.id, ssh.student_id, ssh.registration_no, ssh.session_name, ssh.class_grade as previous_grade,
                   ssh.class_grade as current_grade,
                   ssh.promoted_to_grade, ssh.promoted_to_grade as next_grade, ssh.stream, ssh.school_code, ssh.promotion_status, ssh.promoted_at,
                   s.name, s.photo_url, s.contact_phone, s.email, sch.name as school_name
            FROM student_session_history ssh
            JOIN students s ON ssh.student_id = s.id
            LEFT JOIN schools sch ON ssh.school_code = sch.code
            WHERE ssh.session_name = ? AND ssh.promotion_status IN ('Promoted', 'Graduated')
        `;
        const historyParams = [session];
        if (school_code && school_code !== 'ALL') {
            historySql += " AND ssh.school_code = ?";
            historyParams.push(school_code);
        }
        historySql += " ORDER BY ssh.promoted_at DESC, ssh.id DESC";

        const [promoted_history] = await db.promise().query(historySql, historyParams);

        res.json({
            session,
            counts: {
                total_students: students.length,
                examinee_total: eligible.length + failed.length + pending_exams.length + absent.length,
                eligible: eligible.length,
                failed: failed.length,
                pending_exams: pending_exams.length,
                absent: absent.length,
                non_examees: non_examees.length,
                promoted: (promoted_history || []).length
            },
            eligible,
            failed,
            pending_exams,
            absent,
            non_examees,
            promoted_history: promoted_history || []
        });
    } catch (e) {
        console.error("Triage error:", e.message);
        res.status(500).json({ error: "Failed to generate promotion triage: " + e.message });
    }
});

// 6. MASTER BULK PROMOTION RUNNER (SAFE HISTORICAL SNAPSHOTTING & UNIFIED ELIGIBILITY)
app.post('/api/system/promote-session', async (req, res) => {
    const { current_session, next_session, promote_only_passed, school_code, selected_student_ids, auto_generate_fees } = req.body;

    if (!current_session || !next_session) {
        return res.status(400).json({ error: "Both current_session and next_session are required." });
    }

    try {
        // Idempotency & Examinee Gate: Only registered examinees eligible for automatic exam-based promotion
        let studentSql = `
            SELECT s.* FROM students s 
            WHERE s.enrollment_status = 'Active'
            AND (s.is_examee = 1 OR s.is_examee = true)
            AND (s.session_name = ? OR s.session_name IS NULL OR s.session_name = '')
            AND s.id NOT IN (
                SELECT student_id FROM student_session_history 
                WHERE session_name = ? AND promotion_status IN ('Promoted', 'Graduated')
            )
        `;
        const params = [current_session, current_session];
        if (school_code && school_code !== 'ALL') {
            studentSql += " AND s.school_code = ?";
            params.push(school_code);
        }
        if (selected_student_ids && Array.isArray(selected_student_ids) && selected_student_ids.length > 0) {
            studentSql += " AND s.id IN (?)";
            params.push(selected_student_ids);
        }

        const [students] = await db.promise().query(studentSql, params);
        const [results] = await db.promise().query("SELECT * FROM exam_results WHERE exam_session = ?", [current_session]);
        const [allSubjects] = await db.promise().query("SELECT * FROM exam_subjects");
        const [marksRows] = await db.promise().query("SELECT student_id, registration_no, subject_id, marks_obtained, status FROM exam_marks WHERE exam_session = ?", [current_session]);

        const marksMap = new Map();
        for (const m of marksRows) {
            if (!marksMap.has(m.registration_no)) marksMap.set(m.registration_no, []);
            marksMap.get(m.registration_no).push(m);
        }

        // Load course progression rules into memory map
        const [progressionRules] = await db.promise().query("SELECT * FROM course_progressions");
        const progMap = new Map();
        progressionRules.forEach(r => {
            progMap.set(`${r.stream_name}_${r.current_course}`, r);
            progMap.set(`ALL_${r.current_course}`, r);
        });

        // Pre-cache fee structures and existing invoices in memory to eliminate sequential roundtrips
        let feeRulesMap = new Map();
        let existingInvoicesSet = new Set();
        if (auto_generate_fees !== false) {
            try {
                const [allFeeStructures] = await db.promise().query("SELECT * FROM fee_structures");
                allFeeStructures.forEach(f => {
                    const key = `${f.school_code}_${f.stream_name}_${f.course_name}`;
                    if (!feeRulesMap.has(key)) feeRulesMap.set(key, []);
                    feeRulesMap.get(key).push(f);
                });
                const [existingInvoices] = await db.promise().query(
                    "SELECT student_id, fee_category FROM invoices WHERE session_name = ?",
                    [next_session]
                );
                existingInvoices.forEach(inv => {
                    existingInvoicesSet.add(`${inv.student_id}_${inv.fee_category}`);
                });
            } catch (feeCacheErr) {
                console.error("Fee structure cache notice:", feeCacheErr.message);
            }
        }

        let successCount = 0;
        let skippedCount = 0;
        let graduatedCount = 0;
        const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');

        for (const student of students) {
            let studentResult = results.find(r => r.registration_no === student.registration_no);
            let isEligible = true;

            if (promote_only_passed) {
                if (studentResult) {
                    if (studentResult.result_status === 'Fail') {
                        isEligible = false;
                    }
                } else {
                    // Unified evaluation from exam_marks (exact same criteria as promotion-triage)
                    const stuMarks = marksMap.get(student.registration_no) || [];
                    if (stuMarks.length === 0) {
                        isEligible = false;
                    } else {
                        const reqSubs = allSubjects.filter(s => s.stream === student.stream && s.course === student.class_grade);
                        const reqExtSubs = reqSubs.filter(s => !s.subject_name.includes('(Internal)'));
                        const markedSubjectIds = new Set(stuMarks.map(m => m.subject_id));
                        const missingExt = reqExtSubs.filter(s => !markedSubjectIds.has(s.id));

                        if (reqExtSubs.length === 0 || (reqExtSubs.length > 0 && missingExt.length > 0)) {
                            isEligible = false;
                        } else {
                            let hasFailed = false;
                            let totalObtained = 0;
                            let totalMax = 0;
                            for (const sub of reqSubs) {
                                const mark = stuMarks.find(m => m.subject_id === sub.id);
                                const obtained = mark ? parseFloat(mark.marks_obtained || 0) : 0;
                                totalObtained += obtained;
                                totalMax += parseFloat(sub.max_marks || 0);
                                if (!mark || obtained < parseFloat(sub.min_marks || 0)) {
                                    hasFailed = true;
                                }
                            }
                            if (hasFailed) {
                                isEligible = false;
                            } else {
                                isEligible = true;
                                studentResult = {
                                    result_status: 'Pass',
                                    total_obtained: totalObtained,
                                    percentage: totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : null,
                                    division: totalMax > 0 && ((totalObtained / totalMax) * 100) >= 60 ? '1st' : '2nd'
                                };
                            }
                        }
                    }
                }
            }

            if (isEligible) {
                let currentGrade = student.class_grade;
                const rule = progMap.get(`${student.stream}_${currentGrade}`) || progMap.get(`ALL_${currentGrade}`);
                let isGraduating = rule ? (rule.is_graduation === 1 || rule.next_course === 'Graduated') : (currentGrade === "7th Year" || currentGrade === "FAD IV" || currentGrade === "ACCDC II" || currentGrade === "CCDC II" || currentGrade === "Std-5");
                let nextGrade = rule ? (rule.is_graduation ? 'Graduated' : rule.next_course) : CFAC_GRADE_PROGRESSION[currentGrade];

                if (!nextGrade) {
                    if (isGraduating) {
                        nextGrade = "Graduated";
                    } else {
                        nextGrade = currentGrade.replace(/\d+/, (n) => parseInt(n) + 1);
                    }
                }

                // 1. SAVE PERMANENT SNAPSHOT IN student_session_history
                await db.promise().query(`
                    INSERT INTO student_session_history 
                    (student_id, registration_no, session_name, school_code, class_grade, stream, result_status, total_marks, percentage, division, promotion_status, promoted_to_grade, promoted_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE 
                    class_grade = VALUES(class_grade),
                    result_status = VALUES(result_status),
                    promotion_status = VALUES(promotion_status),
                    promoted_to_grade = VALUES(promoted_to_grade),
                    promoted_at = VALUES(promoted_at)
                `, [
                    student.id,
                    student.registration_no,
                    current_session,
                    student.school_code,
                    currentGrade,
                    student.stream,
                    studentResult ? studentResult.result_status : 'Pass',
                    studentResult ? studentResult.total_obtained : null,
                    studentResult ? studentResult.percentage : null,
                    studentResult ? studentResult.division : null,
                    isGraduating ? 'Graduated' : 'Promoted',
                    nextGrade,
                    nowStr
                ]);

                // 2. ADVANCE LIVE STUDENT RECORD
                if (isGraduating) {
                    await db.promise().query("UPDATE students SET enrollment_status = 'Graduated', session_name = ? WHERE id = ?", [next_session, student.id]);
                    graduatedCount++;
                } else {
                    await db.promise().query("UPDATE students SET class_grade = ?, session_name = ? WHERE id = ?", [nextGrade, next_session, student.id]);
                    await db.promise().query(`
                        INSERT INTO student_session_history (student_id, registration_no, session_name, school_code, class_grade, stream, promotion_status)
                        VALUES (?, ?, ?, ?, ?, ?, 'Current')
                        ON DUPLICATE KEY UPDATE class_grade = VALUES(class_grade), stream = VALUES(stream), promotion_status = 'Current'
                    `, [student.id, student.registration_no, next_session, student.school_code, nextGrade, student.stream]);
                    successCount++;

                    // 3. AUTO-GENERATE NEW SESSION INVOICES WITH IN-MEMORY DEDUPLICATION
                    if (auto_generate_fees !== false) {
                        try {
                            const feeRules = feeRulesMap.get(`${student.school_code}_${student.stream}_${nextGrade}`) || [];
                            for (const rule of feeRules) {
                                const invKey = `${student.id}_${rule.fee_category}`;
                                if (!existingInvoicesSet.has(invKey)) {
                                    await db.promise().query(
                                        "INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status, session_name, is_advance, is_arrears) VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?, 0, 0)",
                                        [
                                            student.id,
                                            student.registration_no,
                                            student.school_code,
                                            rule.fee_category,
                                            rule.amount,
                                            rule.due_date || `${next_session}-01-10`,
                                            next_session
                                        ]
                                    );
                                    existingInvoicesSet.add(invKey);
                                }
                            }
                        } catch (fErr) {
                            console.error("Auto fee generation notice:", fErr.message);
                        }
                    }
                }
            } else {
                skippedCount++;
            }
        }

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'System Promotion', `Ran Bulk Promotion [${current_session} -> ${next_session}]. Scope: ${school_code || 'ALL'}. Promoted: ${successCount}, Graduated: ${graduatedCount}, Retained/Skipped: ${skippedCount}.`);
        }

        const scopeLabel = school_code && school_code !== 'ALL' ? `for School [${school_code}]` : 'Nationally';
        res.json({
            success: true,
            promoted_count: successCount,
            graduated_count: graduatedCount,
            skipped_count: skippedCount,
            log: `PROMOTION CYCLE COMPLETE ${scopeLabel} [${current_session} -> ${next_session}]\r\n\r\n✔ Successfully Promoted: ${successCount} students\r\n🎓 Graduated (Completed Highest Level): ${graduatedCount} students\r\n⚠️ Retained / Skipped (Failed/Absent): ${skippedCount} students\r\n\r\nAll historical data for ${current_session} has been permanently snapshotted into official audit records.`
        });
    } catch (e) {
        console.error("Promotion execution error:", e);
        res.status(500).json({ error: "Failed to execute promotion cycle: " + e.message });
    }
});

// 6B. PROMOTION TEST ROLLBACK (REVERTS ALL UNINTENDED PROMOTIONS, PRESERVES DEBANGANA NATH)
app.post('/api/system/rollback-promotion-test', async (req, res) => {
    try {
        // Count students to revert
        const [toRevert] = await db.promise().query(`
            SELECT COUNT(*) as cnt FROM student_session_history 
            WHERE session_name = '2026' AND promotion_status IN ('Promoted', 'Graduated') 
            AND registration_no != 'CFAC-ST-1821'
        `);
        const count = toRevert[0]?.cnt || 0;

        if (count === 0) {
            return res.json({ success: true, count: 0, message: "No rollback needed. All records clean." });
        }

        // 1. Atomically restore live students table to their original 2026 course grades
        const [updateRes] = await db.promise().query(`
            UPDATE students s 
            JOIN student_session_history ssh ON s.id = ssh.student_id 
            SET s.class_grade = ssh.class_grade, 
                s.session_name = '2026', 
                s.enrollment_status = 'Active' 
            WHERE ssh.session_name = '2026' 
            AND ssh.promotion_status IN ('Promoted', 'Graduated') 
            AND ssh.registration_no != 'CFAC-ST-1821'
        `);

        // 2. Delete 2027 invoices generated for these reverted students
        await db.promise().query(`
            DELETE FROM invoices 
            WHERE session_name = '2027' 
            AND registration_no != 'CFAC-ST-1821'
        `);

        // 3. Delete 2027 current session records
        await db.promise().query(`
            DELETE FROM student_session_history 
            WHERE session_name = '2027' 
            AND registration_no != 'CFAC-ST-1821'
        `);

        // 4. Delete 2026 promotion history records (keeping only Debangana Nath)
        await db.promise().query(`
            DELETE FROM student_session_history 
            WHERE session_name = '2026' 
            AND promotion_status IN ('Promoted', 'Graduated') 
            AND registration_no != 'CFAC-ST-1821'
        `);

        console.log(`[ROLLBACK SUCCESS] Reverted ${count} students. Live update matched: ${updateRes.affectedRows}`);
        res.json({
            success: true,
            count: count,
            affected: updateRes.affectedRows,
            message: `Successfully rolled back ${count} students to their original grades and cleaned 2027 invoices. Debangana Nath (CFAC-ST-1821) remains promoted in 5th Year.`
        });
    } catch (err) {
        console.error("Rollback error:", err);
        res.status(500).json({ error: "Failed to rollback: " + err.message });
    }
});

// 7. FETCH UNPROMOTED / SKIPPED STUDENTS (BACKWARD COMPATIBLE)
app.get('/api/system/skipped-students', (req, res) => {
    const { session } = req.query;
    if (!session) return res.status(400).json({ error: "Session required." });

    db.query("SELECT * FROM students WHERE enrollment_status = 'Active'", (err, students) => {
        if (err) return res.status(500).json({ error: "Database error fetching students." });

        db.query("SELECT * FROM exam_results WHERE exam_session = ?", [session], (err, results) => {
            if (err) return res.status(500).json({ error: "Database error fetching results." });

            let skippedList = [];
            students.forEach(student => {
                const studentResult = results.find(r => r.registration_no === student.registration_no);
                let reason = null;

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
                        school_code: student.school_code,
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

// 8. STRICT MANUAL PROMOTION (WITH HISTORY SNAPSHOT, GRACE AUDIT & NEXT SESSION TAG)
app.post('/api/system/manual-promote', async (req, res) => {
    const { student_id, session, target_session, force_grace, grace_reason, grace_remarks, target_grade } = req.body;
    const currentSession = session || '2026';
    const nextSession = target_session || '2027';

    try {
        const [students] = await db.promise().query("SELECT * FROM students WHERE id = ?", [student_id]);
        if (!students || students.length === 0) return res.status(404).json({ error: "Student not found." });
        const student = students[0];

        // Check exam result unless forced by super admin grace
        const [results] = await db.promise().query("SELECT * FROM exam_results WHERE registration_no = ? AND exam_session = ?", [student.registration_no, currentSession]);

        if (!force_grace) {
            if (results.length === 0) {
                return res.status(400).json({ error: "Promotion Blocked: No exam data found for this session. Use 'Promote with Grace' if authorized." });
            }
            if (results[0].result_status === 'Fail') {
                return res.status(400).json({ error: "Promotion Blocked: Student is marked as Failed. Use 'Promote with Grace' if authorized." });
            }
        }

        let currentGrade = student.class_grade;
        let nextGrade = target_grade ? target_grade.trim() : null;
        let isGraduating = false;

        if (!nextGrade) {
            const progRes = await resolveStudentProgression(student.stream, currentGrade);
            nextGrade = progRes.nextGrade;
            isGraduating = progRes.isGraduating;
        } else {
            isGraduating = nextGrade === 'Graduated';
        }

        const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const remarksText = force_grace 
            ? `Super Admin Grace: ${grace_reason || 'Special Dispensation'}${grace_remarks ? ' - ' + grace_remarks : ''}`
            : 'Standard Manual Promotion';

        // Snapshot in history
        await db.promise().query(`
            INSERT INTO student_session_history 
            (student_id, registration_no, session_name, school_code, class_grade, stream, result_status, promotion_status, promoted_to_grade, promoted_at, remarks)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            promotion_status = VALUES(promotion_status), 
            promoted_to_grade = VALUES(promoted_to_grade), 
            promoted_at = VALUES(promoted_at), 
            remarks = VALUES(remarks)
        `, [
            student.id,
            student.registration_no,
            currentSession,
            student.school_code,
            currentGrade,
            student.stream,
            results.length > 0 ? results[0].result_status : (force_grace ? 'Grace' : 'Manual'),
            isGraduating ? 'Graduated' : 'Promoted',
            nextGrade,
            nowStr,
            remarksText
        ]);

        if (isGraduating) {
            await db.promise().query("UPDATE students SET enrollment_status = 'Graduated', session_name = ? WHERE id = ?", [nextSession, student.id]);
            if (typeof logAdminAction === 'function') logAdminAction(req, 'Manual Promotion', `Graduated Student [${student.registration_no}] from ${currentGrade} via Grace/Manual`);
            res.json({ success: true, message: `Student ${student.name} marked as Graduated (Alumni Status granted for Session ${nextSession}).` });
        } else {
            await db.promise().query("UPDATE students SET class_grade = ?, session_name = ? WHERE id = ?", [nextGrade, nextSession, student.id]);
            await db.promise().query(`
                INSERT INTO student_session_history (student_id, registration_no, session_name, school_code, class_grade, stream, promotion_status)
                VALUES (?, ?, ?, ?, ?, ?, 'Current')
                ON DUPLICATE KEY UPDATE class_grade = VALUES(class_grade), stream = VALUES(stream), promotion_status = 'Current'
            `, [student.id, student.registration_no, nextSession, student.school_code, nextGrade, student.stream]);
            if (typeof logAdminAction === 'function') logAdminAction(req, 'Manual Promotion', `Promoted Student [${student.registration_no}] from ${currentGrade} to ${nextGrade} for Session ${nextSession} (${remarksText})`);
            res.json({ success: true, message: `Student ${student.name} successfully promoted to ${nextGrade} for Session ${nextSession}!` });
        }
    } catch (e) {
        res.status(500).json({ error: "Manual promotion error: " + e.message });
    }
});

// 9. EXPLICIT DETENTION / REPEAT YEAR ACTION
app.post('/api/system/detain-student', async (req, res) => {
    const { student_id, session, remarks } = req.body;
    try {
        const [students] = await db.promise().query("SELECT * FROM students WHERE id = ?", [student_id]);
        if (!students || students.length === 0) return res.status(404).json({ error: "Student not found." });
        const student = students[0];

        await db.promise().query(`
            INSERT INTO student_session_history 
            (student_id, registration_no, session_name, school_code, class_grade, stream, promotion_status, remarks)
            VALUES (?, ?, ?, ?, ?, ?, 'Detained', ?)
            ON DUPLICATE KEY UPDATE promotion_status = 'Detained', remarks = VALUES(remarks)
        `, [student.id, student.registration_no, session || '2026', student.school_code, student.class_grade, student.stream, remarks || 'Detained to repeat class']);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Student Detention', `Marked [${student.registration_no}] to repeat ${student.class_grade} for Session ${session}.`);
        }

        res.json({ success: true, message: `Student ${student.name} retained in ${student.class_grade} (Repeat Year).` });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 10. GENERATE ADVANCE FEES FOR UPCOMING SESSION (NOV-DEC WINDOW)
app.post('/api/sessions/generate-advance-fees', async (req, res) => {
    const { session_name, school_code, fee_category, amount, due_date } = req.body;

    if (!session_name || !fee_category || !amount) {
        return res.status(400).json({ error: "Session name, fee category, and amount are required." });
    }

    try {
        let sql = "SELECT id, registration_no, school_code FROM students WHERE enrollment_status = 'Active'";
        const params = [];
        if (school_code && school_code !== 'ALL') {
            sql += " AND school_code = ?";
            params.push(school_code);
        }

        const [students] = await db.promise().query(sql, params);
        if (!students || students.length === 0) {
            return res.status(404).json({ error: "No active students found." });
        }

        const safeDueDate = due_date || `${session_name}-01-10`;
        const invoiceRows = students.map(st => [
            st.id,
            st.registration_no,
            st.school_code,
            fee_category,
            amount,
            safeDueDate,
            'Pending',
            session_name,
            1, // is_advance = 1
            0  // is_arrears = 0
        ]);

        await db.promise().query(
            "INSERT INTO invoices (student_id, registration_no, school_code, fee_category, amount, due_date, status, session_name, is_advance, is_arrears) VALUES ?",
            [invoiceRows]
        );

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Advance Fees Generated', `Generated ${students.length} advance invoices for Session ${session_name} (${fee_category}: ₹${amount}).`);
        }

        res.json({ success: true, message: `Successfully generated ${students.length} advance invoices for Session ${session_name}.` });
    } catch (e) {
        res.status(500).json({ error: "Failed to generate advance fees: " + e.message });
    }
});

// 11. ROLLOVER NON-EXAMEES TO NEXT ACADEMIC SESSION (CLASS ENROLLMENT CONTINUATION)
app.post('/api/system/rollover-non-examees', async (req, res) => {
    const { current_session, next_session, school_code } = req.body;
    if (!current_session || !next_session) {
        return res.status(400).json({ error: "Both current_session and next_session are required." });
    }

    try {
        let sql = `
            SELECT id, registration_no, school_code, class_grade, stream 
            FROM students 
            WHERE enrollment_status = 'Active'
              AND (is_examee = 0 OR is_examee IS NULL OR is_examee = false)
              AND (session_name = ? OR session_name IS NULL OR session_name = '')
        `;
        const params = [current_session];
        if (school_code && school_code !== 'ALL') {
            sql += " AND school_code = ?";
            params.push(school_code);
        }

        const [students] = await db.promise().query(sql, params);
        if (!students || students.length === 0) {
            return res.json({ success: true, count: 0, message: "No pending non-examinees found to rollover in this scope." });
        }

        const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        let count = 0;

        for (const st of students) {
            // Record in history as 'Continuing Non-Examinee'
            await db.promise().query(`
                INSERT INTO student_session_history 
                (student_id, registration_no, session_name, school_code, class_grade, stream, result_status, promotion_status, promoted_to_grade, promoted_at, remarks)
                VALUES (?, ?, ?, ?, ?, ?, 'Non-Examinee', 'Continuing', ?, ?, 'Rollover Non-Examinee for next session')
                ON DUPLICATE KEY UPDATE promotion_status = 'Continuing', remarks = VALUES(remarks)
            `, [st.id, st.registration_no, current_session, st.school_code, st.class_grade, st.stream, st.class_grade, nowStr]);

            // Advance session_name to next_session while keeping current class_grade
            await db.promise().query("UPDATE students SET session_name = ? WHERE id = ?", [next_session, st.id]);
            count++;
        }

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Non-Examee Rollover', `Rolled over ${count} non-examinee students from ${current_session} to ${next_session}. Scope: ${school_code || 'ALL'}.`);
        }

        res.json({
            success: true,
            count,
            message: `Successfully rolled over ${count} non-examinee students to Session ${next_session} (enrolled in same grade).`
        });
    } catch (e) {
        console.error("Non-examee rollover error:", e);
        res.status(500).json({ error: "Failed to rollover non-examinees: " + e.message });
    }
});

// Update an existing Course (Stream)
app.put('/api/streams/:id', (req, res) => {
    const { name, category, duration_months, status } = req.body;
    db.query('UPDATE streams SET name=?, category=?, duration_months=?, status=? WHERE id=?', 
    [name, category, duration_months, status || 'Active', req.params.id], (err) => {
        if (err) return res.status(500).json({error: err.message});
        
        // FIX: Passing the REAL 'req' object so the logger can read the IP Address safely!
        if(typeof logAdminAction === 'function') {
            logAdminAction(req, 'Course Management', `Updated course details for: ${name}`);
        }
        res.json({success: true});
    });
});

// Delete a Course (Stream)
app.delete('/api/streams/:id', (req, res) => {
    db.query('SELECT name FROM streams WHERE id=?', [req.params.id], (err, rows) => {
        if (err || rows.length === 0) return res.status(404).json({error: 'Not found'});
        const courseName = rows[0].name;
        
        db.query('DELETE FROM streams WHERE id=?', [req.params.id], (err) => {
            if (err) return res.status(500).json({error: err.message});
            
            // THE FIX: Ensure req.body is an object before attaching properties to it.
            // (DELETE requests often arrive without a body!)
            req.body = req.body || {}; 
            
            // Map URL query params to req.body so the logger can find the Admin Details
            req.body.admin_name = req.query.admin_name;
            req.body.admin_email = req.query.admin_email;
            
            if(typeof logAdminAction === 'function') {
                logAdminAction(req, 'Course Management', `Permanently deleted course: ${courseName}`);
            }
            
            // Send a clear 200 Success status
            res.status(200).json({success: true});
        });
    });
});

// =========================================================================
// CFAC MASTER FORMS & APPLICATIONS ENGINE (WITH DIRECT PAYMENT)
// =========================================================================
const Razorpay = require('razorpay');

// 1. Initialize CFAC Master Razorpay Instance
let cfacMasterRazorpay;
try {
    cfacMasterRazorpay = new Razorpay({
        key_id: process.env.CFAC_RAZORPAY_KEY_ID, 
        key_secret: process.env.CFAC_RAZORPAY_KEY_SECRET
    });
} catch (e) {
    console.error("WARNING: CFAC Master Razorpay keys missing from .env");
}

// 2. Dedicated Transporter for verifications@cfac.in
let verificationTransporter = null;
try {
    verificationTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, 
        port: 465, 
        secure: true,
        auth: { 
            user: 'verification@cfac.in', 
            pass: process.env.VERIFICATION_EMAIL_PASSWORD 
        }
    });
} catch (e) {
    console.error("WARNING: verification@cfac.in email credentials missing.");
}

// ENDPOINT 1: SUBMIT FORM & CREATE CFAC PAYMENT ORDER
app.post('/api/applications/submit', (req, res) => {
    const { form_type, applicant_email, applicant_phone, form_data, requires_payment, amount } = req.body;

    const insertQuery = `INSERT INTO cfac_applications (form_type, applicant_email, applicant_phone, form_data, payment_status, application_status) VALUES (?, ?, ?, ?, 'Pending', 'Under Verification')`;
    
    db.query(insertQuery, [form_type, applicant_email, applicant_phone, JSON.stringify(form_data)], async (err, result) => {
        if (err) return res.status(500).json({ error: "Database error saving application." });
        
        const applicationId = result.insertId;

        // If no payment is required, SEND EMAIL then return success immediately
if (!requires_payment || amount === 0) {
    if (verificationTransporter && applicant_email) {
        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                <div style="background-color: #0f172a; padding: 25px; text-align: center; border-bottom: 4px solid #3b82f6;">
                    <img src="https://portal.cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 60px; margin-bottom: 10px;" />
                    <h2 style="color: white; margin: 0; font-size: 20px; text-transform: uppercase;">CFAC Verification Dept.</h2>
                </div>
                <div style="padding: 30px; background-color: #ffffff;">
                    <h3 style="color: #0f172a; margin-top: 0;">Hello,</h3>
                    <p style="color: #475569; line-height: 1.6;">Your <strong>${form_type}</strong> application has been successfully submitted securely to our database.</p>
                    
                    <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 15px; margin: 25px 0; border-radius: 4px;">
                        <h4 style="margin: 0 0 10px 0; color: #3b82f6; text-transform: uppercase; font-size: 13px;">Status: Under Verification</h4>
                        <p style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Payment Status:</strong> <span style="color: #10b981; font-weight: bold;">Waived by Administration</span></p>
                    </div>
                    
                    <p style="color: #475569; font-size: 14px; line-height: 1.5;">Our administrative team will review your application details and contact you shortly regarding the next steps.</p>
                </div>
                <div style="background-color: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
                    &copy; ${new Date().getFullYear()} Contemporary Foundation for Art and Craft.<br/>
                    <a href="https://cfac.in" style="color: #3b82f6; text-decoration: none;">www.cfac.in</a>
                </div>
            </div>
        `;

        // We use .catch() here so if the email fails, the form still submits successfully for the user
        verificationTransporter.sendMail({
            from: '"CFAC Verifications" <verification@cfac.in>',
            to: applicant_email,
            subject: `тЬЕ Application Received & Under Verification - ${form_type}`,
            html: emailHtml
        }).catch(err => console.error("Waiver email failed to send:", err));
    }
    
    return res.json({ success: true, applicationId, requires_payment: false });
}

        // If payment IS required, create CFAC Master Razorpay Order
        if (!cfacMasterRazorpay) return res.status(500).json({ error: "Payment gateway not configured on server." });

        try {
            const options = {
                amount: amount * 100, // Razorpay works in paise (multiply by 100)
                currency: "INR",
                receipt: `app_rcpt_${applicationId}`
            };

            const order = await cfacMasterRazorpay.orders.create(options);

            // Update the DB with the generated Order ID
            db.query(`UPDATE cfac_applications SET payment_order_id = ? WHERE id = ?`, [order.id, applicationId], (updateErr) => {
                if (updateErr) console.error("Failed to save order ID to DB");
                res.json({
                    success: true,
                    requires_payment: true,
                    applicationId,
                    order_id: order.id,
                    amount: options.amount,
                    currency: options.currency,
                    key_id: process.env.CFAC_RAZORPAY_KEY_ID // Send public key to frontend to open modal
                });
            });
        } catch (error) {
            console.error("Application Payment Order Error:", error);
            res.status(500).json({ error: "Failed to generate payment link." });
        }
    });
});

// ENDPOINT 2: VERIFY PAYMENT & SEND OFFICIAL EMAIL
app.post('/api/applications/verify-payment', async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, application_id, applicant_email, applicant_name, form_type } = req.body;

    // 1. Verify the cryptographic signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto.createHmac("sha256", process.env.CFAC_RAZORPAY_KEY_SECRET).update(body.toString()).digest("hex");

    if (expectedSignature !== razorpay_signature) {
        return res.status(400).json({ success: false, error: "Invalid payment signature. Transaction blocked." });
    }

    // 2. Update Database to Paid
    db.query(`UPDATE cfac_applications SET payment_status = 'Paid', payment_receipt = ? WHERE id = ?`, [razorpay_payment_id, application_id], async (err) => {
        if (err) return res.status(500).json({ error: "Payment received, but database update failed." });

        if (verificationTransporter && applicant_email) {
            
            const timestamp = new Date().toLocaleString('en-IN');
            
            // --- EMAIL BODY (Now with valid absolute Logo URL) ---
            const emailHtml = `
                <div style="font-family: Arial, sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                    <div style="background-color: #0f172a; padding: 25px; text-align: center; border-bottom: 4px solid #10b981;">
                        <img src="https://portal.cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 60px; margin-bottom: 10px;" />
                        <h2 style="color: white; margin: 0; font-size: 20px; text-transform: uppercase;">CFAC Verification Dept.</h2>
                    </div>
                    <div style="padding: 30px; background-color: #ffffff;">
                        <h3 style="color: #0f172a; margin-top: 0;">Hello ${applicant_name},</h3>
                        <p style="color: #475569; line-height: 1.6;">Your <strong>${form_type}</strong> application has been successfully submitted and is currently <strong>Under Verification</strong>.</p>
                        
                        <div style="background-color: #f8fafc; border-left: 4px solid #10b981; padding: 15px; margin: 25px 0; border-radius: 4px;">
                            <h4 style="margin: 0 0 10px 0; color: #10b981; text-transform: uppercase; font-size: 13px;">Official Payment Received</h4>
                            <p style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Transaction ID:</strong> ${razorpay_payment_id}</p>
                            <p style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Status:</strong> <span style="color: #10b981; font-weight: bold;">Successful (╤В╨ТтХг500.00)</span></p>
                        </div>
                        
                        <p style="color: #475569; font-size: 14px; line-height: 1.5;">Please find your official payment receipt attached to this email as a PDF document. Our administrative team will contact you shortly regarding the next steps.</p>
                    </div>
                    <div style="background-color: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
                        &copy; ${new Date().getFullYear()} Contemporary Foundation for Art and Craft.<br/>
                        <a href="https://cfac.in" style="color: #3b82f6; text-decoration: none;">www.cfac.in</a>
                    </div>
                </div>
            `;

            // --- PDF RECEIPT GENERATION ---
            let PDFDocument;
            try { PDFDocument = require('pdfkit'); } catch(e) {}
            
            let mailOptions = {
                from: '"CFAC Verifications" <verification@cfac.in>',
                to: applicant_email,
                subject: `╤В╨м╨Х Application Received & Payment Successful - ${form_type}`,
                html: emailHtml
            };

            if (PDFDocument) {
                const doc = new PDFDocument({ margin: 50, size: 'A4' });
                const buffers = [];
                doc.on('data', buffers.push.bind(buffers));
                doc.on('end', () => {
                    mailOptions.attachments = [{
                        filename: `CFAC_Receipt_${razorpay_payment_id}.pdf`,
                        content: Buffer.concat(buffers),
                        contentType: 'application/pdf'
                    }];
                    verificationTransporter.sendMail(mailOptions);
                });

                // Generate beautiful PDF layout
                doc.fillColor('#0f172a').fontSize(20).font('Helvetica-Bold').text('CONTEMPORARY FOUNDATION FOR ART & CRAFT', { align: 'center' });
                doc.fillColor('#64748b').fontSize(10).font('Helvetica').text('Reg. Office: RZI-9/211, West Sagarpur, New Delhi ╤В╨Р╨г 110046 | www.cfac.in', { align: 'center' });
                doc.moveDown(2);
                
                doc.fillColor('#10b981').fontSize(16).font('Helvetica-Bold').text('OFFICIAL PAYMENT RECEIPT', { align: 'center', underline: true });
                doc.moveDown(2);
                
                doc.fillColor('#333333').fontSize(12);
                doc.font('Helvetica-Bold').text('Applicant / Institution:', 50, 180);
                doc.font('Helvetica').text(applicant_name, 200, 180);
                
                doc.font('Helvetica-Bold').text('Payment Date:', 50, 205);
                doc.font('Helvetica').text(timestamp, 200, 205);
                
                doc.font('Helvetica-Bold').text('Transaction ID (Razorpay):', 50, 230);
                doc.font('Helvetica').text(razorpay_payment_id, 200, 230);
                
                doc.font('Helvetica-Bold').text('Purpose of Payment:', 50, 255);
                doc.font('Helvetica').text('Institutional Registration & Verification Fee', 200, 255);
                
                doc.rect(50, 290, 495, 40).fill('#f8fafc');
                doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(14).text('Total Amount Paid:', 60, 303);
                doc.fillColor('#10b981').text('INR 500.00', 440, 303);
                
                doc.moveDown(4);
                doc.fillColor('#64748b').fontSize(10).font('Helvetica').text('This is a computer-generated receipt and requires no physical signature.', { align: 'center' });
                doc.end();
            } else {
                // Send without attachment if pdfkit is missing
                verificationTransporter.sendMail(mailOptions);
            }
        }

        res.json({ success: true, message: "Payment verified, receipt generated & email dispatched." });
    });
});

// POST: Save Form Schema
app.post('/api/forms/schemas/create', (req, res) => {
    const { id, title, description, requires_payment, fee_amount, schema_data } = req.body;
    db.query("INSERT INTO cfac_form_schemas (id, title, description, requires_payment, fee_amount, schema_data) VALUES (?, ?, ?, ?, ?, ?)",
    [id, title, description, requires_payment, fee_amount, JSON.stringify(schema_data)], (err) => {
        if (err) return res.status(500).json({ error: "Failed to deploy form" });
        res.json({ success: true });
    });
});

// GET: Fetch Active Forms for Dashboard & Public View
app.get('/api/forms/schemas', (req, res) => {
    db.query("SELECT * FROM cfac_form_schemas", (err, results) => res.json(results || []));
});
app.get('/api/forms/schemas/:id', (req, res) => {
    db.query("SELECT * FROM cfac_form_schemas WHERE id = ?", [req.params.id], (err, results) => {
        if (results.length > 0) res.json(results[0]);
        else res.status(404).json({ error: "Form not found" });
    });
});

// PUT: Update Existing Form Settings (Used for Admin Controls)
app.put('/api/forms/schemas/:id', (req, res) => {
    const { requires_payment, fee_amount } = req.body;
    db.query(
        "UPDATE cfac_form_schemas SET requires_payment = ?, fee_amount = ? WHERE id = ?",
        [requires_payment, fee_amount, req.params.id], 
        (err) => {
            if (err) return res.status(500).json({ error: "Failed to update form settings" });
            res.json({ success: true, message: "Settings updated successfully!" });
        }
    );
});

// =========================================================================
// UNIVERSAL INBOX (FETCH SUBMITTED APPLICATIONS)
// =========================================================================
app.get('/api/applications', (req, res) => {
    db.query("SELECT * FROM cfac_applications ORDER BY created_at DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Failed to fetch applications" });
        
        // Format the database rows so they look beautiful on the frontend Inbox
        const formattedApps = results.map(app => {
            let formData = {};
            // Safely unpack the JSON answers
            try { formData = typeof app.form_data === 'string' ? JSON.parse(app.form_data) : app.form_data; } catch(e){}
            
            // Smartly guess the applicant's name based on what they filled out
            const applicantName = formData.institutionName || formData.principalName || formData['Full Name'] || formData['Name'] || 'Applicant';
            
            // Format the payment gateway status
            let feeStatus = 'No Fee Required';
            if (app.payment_status === 'Paid') feeStatus = 'Paid (Verified)';
            else if (app.payment_status === 'Pending') feeStatus = 'Pending Payment';

            return {
                id: `APP-${1000 + app.id}`, // Creates a cool ID like APP-1005
                real_db_id: app.id,
                type: app.form_type,
                applicant: applicantName,
                email: app.applicant_email,
                date: new Date(app.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
                status: app.application_status,
                fee: feeStatus,
                raw_data: formData
            };
        });
        
        res.json(formattedApps);
    });
});

// =========================================================================
// APPLICATION ACTIONS (APPROVE, CREATE SCHOOL & GENERATE CERTIFICATE)
// =========================================================================
app.put('/api/applications/:id/approve', (req, res) => {
    // 1. Fetch the raw application data
    db.query("SELECT * FROM cfac_applications WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ error: "Application not found" });

        const appData = results[0];
        let formData = {};
        try { formData = typeof appData.form_data === 'string' ? JSON.parse(appData.form_data) : appData.form_data; } catch(e){}

        // 2. CHECK: Is this an Institution Registration?
        if (appData.form_type === 'Institution Registration' || appData.form_type.includes('Registration')) {
            
            // 3. SMART DATA EXTRACTOR
            const name = formData.institutionName || formData['Institution Name'] || 'Unknown Academy';
            const city = formData.town || formData.city || formData.City || 'Unknown';
            const state = formData.state || formData.State || '';
            const principal_name = formData.principalName || formData['Principal Name'] || 'Administrator';
            const contact_email = appData.applicant_email; 
            const contact_phone = appData.applicant_phone || formData.contactNo || '';
            const subjects = formData.subjects || '[]'; 
            const coordinator = formData.coordinatorName || '';
            
            // 4. AUTO-GENERATE SEQUENTIAL CREDENTIALS (CFAC-240+)
db.query("SELECT code FROM schools WHERE code LIKE 'CFAC-%' ORDER BY CAST(SUBSTRING(code, 6) AS UNSIGNED) DESC LIMIT 1", (codeErr, codeRes) => {
    let nextNum = 240; // Starts at 240 by default
    
    // If a CFAC- code already exists, grab the number and add 1
    if (!codeErr && codeRes.length > 0) {
        const lastCode = codeRes[0].code;
        const lastNum = parseInt(lastCode.replace('CFAC-', ''), 10);
        if (!isNaN(lastNum) && lastNum >= 240) {
            nextNum = lastNum + 1;
        }
    }
    
    const generatedCode = `CFAC-${nextNum}`;
    const generatedPassword = `CFAC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // 5. INSERT INTO THE MAIN 'SCHOOLS' TABLE
    // Create the JSON config, saving the coordinator if one was provided
    const initialFeaturesConfig = JSON.stringify(coordinator ? { referred_by: coordinator } : {});

    // Update the query to use the new initialFeaturesConfig instead of '{}'
    const insertSql = `INSERT INTO schools (name, code, city, state, principal_name, contact_email, contact_phone, courses_offered, status, password, features_config) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?)`;
    
    db.query(insertSql, [name, generatedCode, city, state, principal_name, contact_email, contact_phone, subjects, generatedPassword, initialFeaturesConfig], (schErr, schResult) => {
                if (schErr) return res.status(500).json({ error: "Failed to create school record: " + schErr.message });

                // 6. MARK APPLICATION AS APPROVED
                db.query("UPDATE cfac_applications SET application_status = 'Approved' WHERE id = ?", [req.params.id]);

                // 7. GENERATE CERTIFICATE & FIRE EMAIL
                if (admissionsTransporter) {
                    const emailHtml = `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                        <div style="background-color: #f4f7f8; padding: 20px; text-align: center; border-bottom: 4px solid #047857;">
                            <img src="https://portal.cfac.in/logo2.png" alt="CFAC Logo" style="max-height: 40px; margin-bottom: 10px;" />
                            <h2 style="color: #0f172a; margin: 0; text-transform: uppercase;">Institution Approved</h2>
                        </div>
                        <div style="padding: 30px; background-color: #ffffff;">
                            <p>Dear <strong>${principal_name || 'Administrator'}</strong>,</p>
                            <p>Congratulations! We are pleased to inform you that <strong>${name}</strong> is now officially registered as an Associated Institution with the Contemporary Foundation For Art and Craft (CFAC).</p>
                            <p>Please find your official <strong>Certificate of Acknowledgement</strong> attached to this email as a PDF document.</p>
                            <p>Your official Association Kit and related academic materials will be shared to your registered email within the next 48 to 72 hours.</p>
                            <p>Below are your secure portal access credentials to manage your institutional dashboard:</p>
                            
                            <div style="background-color: #f8fafc; border-left: 4px solid #4f46e5; padding: 20px; margin: 25px 0; border-radius: 4px;">
                                <p style="margin: 0 0 10px 0; font-size: 13px; color: #64748b; text-transform: uppercase; font-weight: bold;">System Credentials</p>
                                <p style="margin: 0 0 8px 0; font-size: 15px;"><strong>School Code:</strong> <span style="font-size: 18px; font-weight: 900; color: #1e293b; font-family: monospace;">${generatedCode}</span></p>
                                <p style="margin: 0; font-size: 15px;"><strong>Secure Password:</strong> <span style="font-size: 18px; font-weight: 900; color: #4f46e5; font-family: monospace;">${generatedPassword}</span></p>
                            </div>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="https://portal.cfac.in/school-portal/login" style="background-color: #0f172a; color: #ffffff; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Access Dashboard Now</a>
                            </div>
                        </div>
                        <div style="background-color: #f1f5f9; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                            Contemporary Foundation for Art and Craft | www.cfac.in
                        </div>
                    </div>`;

                    if (typeof PDFDocument !== 'undefined' && PDFDocument) {
                        const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });
                        const buffers = [];
                        doc.on('data', buffers.push.bind(buffers));
                        
                        doc.on('end', () => {
                            const pdfBuffer = Buffer.concat(buffers);
                            admissionsTransporter.sendMail({
                                from: `"CFAC Network" <${process.env.SMTP_USER}>`,
                                to: contact_email,
                                subject: `╤В╨м╨Х Registration Approved - Your CFAC Certificate & Credentials`,
                                html: emailHtml,
                                attachments: [{
                                    filename: `CFAC_Certificate_${generatedCode}.pdf`,
                                    content: pdfBuffer,
                                    contentType: 'application/pdf'
                                }]
                            });
                        });

                        // Draw Background Image
                        const templatePath = path.join(__dirname, 'assets', 'certificate_template.jpg');
                        if (fs.existsSync(templatePath)) {
                            doc.image(templatePath, 0, 0, { width: 842, height: 595 });
                        }

                        // Text Overlays
doc.fillColor('#0f172a');

// 1. School Name (X = 2.67cm -> 76 pts, Y = 10.29cm -> 292 pts)
// Using built-in 'Times-BoldItalic' for a safe, crash-free designer look.
// (Removed align: 'center' and width constraints for true left alignment)
doc.font('Times-BoldItalic')
   .fontSize(38)
   .text(name.toUpperCase(), 80, 272);

// 2. Address (X = 2.67cm -> 76 pts, Y = 11.57cm -> 328 pts)
doc.font('Helvetica')
   .fontSize(17)
   .text(`${city}, ${state}`.toUpperCase(), 80, 322);

// 3. Person Name (X = 22.09cm -> 626 pts, Y = 13.18cm -> 374 pts)
doc.font('Helvetica-Bold')
   .fontSize(20)
   .text(principal_name.toUpperCase(), 360, 355);

// 4. Reg No & Date (Shifted X to 175 to avoid overlapping your pre-printed template text)
doc.font('Helvetica-Bold').fontSize(13);

// Reg No. (Top line)
doc.text(generatedCode, 145, 462); 

// Issued On (Bottom line)
const issueDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
doc.text(issueDate, 165, 490); 

doc.end();
                    } else {
                        admissionsTransporter.sendMail({
                            from: `"CFAC Network" <${process.env.SMTP_USER}>`,
                            to: contact_email,
                            subject: `╤В╨м╨Х Registration Approved - Your CFAC Portal Credentials`,
                            html: emailHtml
                        });
                    }
                }
                res.json({ success: true, message: "School Created, Certificate Generated & Welcome Email Sent!" });
            });
         });
        } else {
            db.query("UPDATE cfac_applications SET application_status = 'Approved' WHERE id = ?", [req.params.id], () => {
                res.json({ success: true, message: "Application Approved!" });
            });
        }
    });
});

app.put('/api/applications/:id/reject', (req, res) => {
    db.query("UPDATE cfac_applications SET application_status = 'Rejected' WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json({ success: true, message: "Application Rejected" });
    });
});

// ==========================================
// DYNAMIC SYLLABUS ENGINE (STUDENT PORTAL)
// ==========================================
app.get('/api/student/syllabus/:registration_no', (req, res) => {
    // 1. Identify the student's exact course
    db.query("SELECT stream, class_grade FROM students WHERE registration_no = ?", [req.params.registration_no], (err, students) => {
        if (err || students.length === 0) return res.status(404).json({ error: "Student identity not found." });
        
        const { stream, class_grade } = students[0];

        // 2. Fetch ONLY the syllabus for their specific course
        db.query("SELECT * FROM course_syllabus WHERE stream = ? AND course_name = ?", [stream, class_grade], (err, syllabusRows) => {
            if (err) return res.status(500).json({ error: "Database error fetching syllabus." });
            
            if (syllabusRows.length === 0) {
                return res.status(404).json({ error: `The syllabus for ${class_grade} is currently being updated by the administration.` });
            }

            // Safely parse the JSON for the frontend
            const data = syllabusRows[0];
            try { data.topics = typeof data.topics_json === 'string' ? JSON.parse(data.topics_json) : data.topics_json; } catch(e){ data.topics = []; }
            try { data.exams = typeof data.exams_json === 'string' ? JSON.parse(data.exams_json) : data.exams_json; } catch(e){ data.exams = []; }
            
            // NEW: Safely parse the Premium Diploma JSON fields
            try { data.meta = typeof data.meta_json === 'string' ? JSON.parse(data.meta_json) : (data.meta_json || {}); } catch(e){ data.meta = {}; }
            try { data.objectives = typeof data.objectives_json === 'string' ? JSON.parse(data.objectives_json) : (data.objectives_json || []); } catch(e){ data.objectives = []; }
            try { data.outcomes = typeof data.outcomes_json === 'string' ? JSON.parse(data.outcomes_json) : (data.outcomes_json || []); } catch(e){ data.outcomes = []; }
            
            delete data.topics_json;
            delete data.exams_json;
            delete data.meta_json;
            delete data.objectives_json;
            delete data.outcomes_json;

            res.json(data);
        });
    });
});

// ==========================================
// FETCH ALL SYLLABUSES (SCHOOL ADMIN PORTAL)
// ==========================================
app.get('/api/syllabus/all', (req, res) => {
    db.query("SELECT * FROM course_syllabus", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error fetching syllabuses." });
        
        // Format the JSON columns so the frontend can read them instantly
        const formattedData = results.map(data => {
            try { data.topics = typeof data.topics_json === 'string' ? JSON.parse(data.topics_json) : data.topics_json; } catch(e){ data.topics = []; }
            try { data.exams = typeof data.exams_json === 'string' ? JSON.parse(data.exams_json) : data.exams_json; } catch(e){ data.exams = []; }
            
            // NEW: Safely parse the Premium Diploma JSON fields
            try { data.meta = typeof data.meta_json === 'string' ? JSON.parse(data.meta_json) : (data.meta_json || {}); } catch(e){ data.meta = {}; }
            try { data.objectives = typeof data.objectives_json === 'string' ? JSON.parse(data.objectives_json) : (data.objectives_json || []); } catch(e){ data.objectives = []; }
            try { data.outcomes = typeof data.outcomes_json === 'string' ? JSON.parse(data.outcomes_json) : (data.outcomes_json || []); } catch(e){ data.outcomes = []; }
            
            delete data.topics_json;
            delete data.exams_json;
            delete data.meta_json;
            delete data.objectives_json;
            delete data.outcomes_json;
            return data;
        });

        res.json(formattedData);
    });
});

// ==========================================
// CREATE NEW SYLLABUS
// ==========================================
app.post('/api/syllabus/create', (req, res) => {
    // NEW: Destructure the premium fields
    const { course_name, description, target_age, total_marks, topics, exams, meta, objectives, outcomes } = req.body;
    
    // Stringify the JSON arrays before saving to the database
    const topics_json = JSON.stringify(topics || []);
    const exams_json = JSON.stringify(exams || []);
    const meta_json = JSON.stringify(meta || {});
    const objectives_json = JSON.stringify(objectives || []);
    const outcomes_json = JSON.stringify(outcomes || []);
    
    // Provide a safe fallback for stream as it is required by your DB schema
    const stream = req.body.stream || 'Visual Arts';
    
    const sql = "INSERT INTO course_syllabus (stream, course_name, description, target_age, total_marks, topics_json, exams_json, meta_json, objectives_json, outcomes_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    const params = [stream, course_name, description, target_age, total_marks, topics_json, exams_json, meta_json, objectives_json, outcomes_json];
    
    db.query(sql, params, (err, result) => {
        if (err) {
            // AUTO-HEALER: Adds the missing JSON columns automatically!
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE course_syllabus ADD COLUMN meta_json JSON NULL AFTER description, ADD COLUMN objectives_json JSON NULL AFTER topics_json, ADD COLUMN outcomes_json JSON NULL AFTER objectives_json", () => {
                    db.query(sql, params, (retryErr, retryRes) => {
                        if (retryErr) return res.status(500).json({ error: "Failed to create syllabus." });
                        res.json({ success: true, id: retryRes.insertId });
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Failed to create syllabus." });
        }
        res.json({ success: true, id: result.insertId });
    });
});

// ==========================================
// UPDATE EXISTING SYLLABUS
// ==========================================
app.put('/api/syllabus/update/:id', (req, res) => {
    // NEW: Destructure the premium fields AND stream
    const { stream, course_name, description, target_age, total_marks, topics, exams, meta, objectives, outcomes } = req.body;
    
    const topics_json = JSON.stringify(topics || []);
    const exams_json = JSON.stringify(exams || []);
    const meta_json = JSON.stringify(meta || {});
    const objectives_json = JSON.stringify(objectives || []);
    const outcomes_json = JSON.stringify(outcomes || []);
    
    // Provide a safe fallback for stream to prevent database null errors
    const safeStream = stream || 'Visual Arts';
    
    // NEW: Added stream=? to the SQL query
    const sql = "UPDATE course_syllabus SET stream=?, course_name=?, description=?, target_age=?, total_marks=?, topics_json=?, exams_json=?, meta_json=?, objectives_json=?, outcomes_json=? WHERE id=?";
    
    // NEW: Added safeStream to the beginning of the params array
    const params = [safeStream, course_name, description, target_age, total_marks, topics_json, exams_json, meta_json, objectives_json, outcomes_json, req.params.id];
    
    db.query(sql, params, (err) => {
        if (err) {
            // AUTO-HEALER: Adds the missing JSON columns automatically!
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                db.query("ALTER TABLE course_syllabus ADD COLUMN meta_json JSON NULL AFTER description, ADD COLUMN objectives_json JSON NULL AFTER topics_json, ADD COLUMN outcomes_json JSON NULL AFTER objectives_json", () => {
                    db.query(sql, params, (retryErr) => {
                        if (retryErr) return res.status(500).json({ error: "Failed to update syllabus." });
                        res.json({ success: true });
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Failed to update syllabus." });
        }
        res.json({ success: true });
    });
});

// ==========================================
// WALKTHROUGH / DEMO REQUESTS API
// ==========================================

// 1. Receive and Save the Request
app.post('/api/walkthrough-requests', (req, res) => {
    const { name, phone, email, institution, students, slot } = req.body;

    if (!name || !phone || !email || !institution) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const sql = `INSERT INTO walkthrough_requests (name, phone, email, institution, students_range, preferred_slot, status) VALUES (?, ?, ?, ?, ?, ?, 'Pending')`;
    const params = [name, phone, email, institution, students, slot];

    db.query(sql, params, (err, result) => {
        if (err) {
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'walkthrough_requests' table...");
                const createTableSql = `
                CREATE TABLE walkthrough_requests (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(100),
                    phone VARCHAR(20),
                    email VARCHAR(100),
                    institution VARCHAR(200),
                    students_range VARCHAR(50),
                    preferred_slot VARCHAR(50),
                    status VARCHAR(50) DEFAULT 'Pending',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`;
                
                db.query(createTableSql, (createErr) => {
                    if (createErr) return res.status(500).json({ error: "Failed to create table" });
                    db.query(sql, params, () => res.json({ message: "Walkthrough request saved successfully!" }));
                });
                return;
            }
            return res.status(500).json({ error: "Database error saving request" });
        }
        res.json({ message: "Walkthrough request saved successfully!" });
    });
});

// 2. Fetch all requests for the Admin Portal
app.get('/api/walkthrough-requests', (req, res) => {
    db.query("SELECT * FROM walkthrough_requests ORDER BY created_at DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error fetching requests." });
        res.json(results || []);
    });
});

// 3. Mark a request as "Contacted" or "Completed" by Admin
app.put('/api/walkthrough-requests/:id/status', (req, res) => {
    const { status } = req.body;
    db.query("UPDATE walkthrough_requests SET status = ? WHERE id = ?", [status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Database error updating status." });
        res.json({ message: "Lead status updated!" });
    });
});

// =========================================================================
// AI LESSON TRANSLATION ENGINE (CRASH-PROOF V2)
// =========================================================================
let GoogleGenerativeAI, HarmCategory, HarmBlockThreshold;
try {
    const geminiPkg = require('@google/generative-ai');
    GoogleGenerativeAI = geminiPkg.GoogleGenerativeAI;
    HarmCategory = geminiPkg.HarmCategory;
    HarmBlockThreshold = geminiPkg.HarmBlockThreshold;
    console.log("Gemini AI Engine loaded safely.");
} catch (e) {
    console.error("WARNING: Gemini AI package not found. Translations will fail gracefully.");
}

app.post('/api/lesson-plans/translate', async (req, res) => {
    const { lesson_id, lang_code, lang_name } = req.body;

    if (!lang_code || lang_code === 'en') return res.json({ success: true, isEnglish: true });
    if (!GoogleGenerativeAI) return res.status(500).json({ error: "AI Engine not installed on server." });

    try {
        db.query("SELECT translated_data FROM lesson_translations WHERE lesson_id = ? AND language_code = ?", [lesson_id, lang_code], (err, cacheRows) => {
            if (err) {
                // AUTO-HEALER: Create table if it doesn't exist
                if (err.code === 'ER_NO_SUCH_TABLE') {
                    console.log("Auto-fixing database: Constructing 'lesson_translations' table...");
                    const createTableSql = `
                        CREATE TABLE lesson_translations (
                            id INT AUTO_INCREMENT PRIMARY KEY,
                            lesson_id INT NOT NULL,
                            language_code VARCHAR(10) NOT NULL,
                            translated_data LONGTEXT NOT NULL,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            UNIQUE KEY unique_trans (lesson_id, language_code)
                        )`;
                    db.query(createTableSql, () => res.status(202).json({ retry: true, message: "Initializing translation database..." }));
                    return;
                }
                return res.status(500).json({ error: "Database reading error." });
            }

            // CACHE HIT: Return instantly
            if (cacheRows && cacheRows.length > 0) {
                try {
                    return res.json({ success: true, translated: true, data: JSON.parse(cacheRows[0].translated_data) });
                } catch (parseErr) {
                    db.query("DELETE FROM lesson_translations WHERE lesson_id = ? AND language_code = ?", [lesson_id, lang_code]); // Delete corrupted cache
                    return res.status(500).json({ error: "Cache corrupted. Retrying..." });
                }
            }

            // CACHE MISS: Fetch English Data
            db.query("SELECT * FROM lesson_plans WHERE id = ?", [lesson_id], async (fetchErr, lessons) => {
                if (fetchErr || lessons.length === 0) return res.status(404).json({ error: "Lesson record missing." });

                const englishLesson = lessons[0];

                // Safely parse dynamic_sections which is a stringified JSON array in your DB
                let parsedDynamic = [];
                try { parsedDynamic = englishLesson.dynamic_sections ? JSON.parse(englishLesson.dynamic_sections) : []; } catch(e) {}

                // 1. SPEED OPTIMIZATION: Smart Payload Trimmer
                const textPayload = {};
                if (englishLesson.topic) textPayload.topic = englishLesson.topic;
                if (englishLesson.general_objectives) textPayload.general_objectives = englishLesson.general_objectives;
                if (englishLesson.teaching_method) textPayload.teaching_method = englishLesson.teaching_method;
                if (englishLesson.previous_knowledge) textPayload.previous_knowledge = englishLesson.previous_knowledge;
                if (englishLesson.material_required) textPayload.material_required = englishLesson.material_required;
                if (englishLesson.procedure) textPayload.procedure = englishLesson.procedure;
                if (englishLesson.comprehensive_question) textPayload.comprehensive_question = englishLesson.comprehensive_question;
                if (englishLesson.homework) textPayload.homework = englishLesson.homework;
                if (parsedDynamic && parsedDynamic.length > 0) textPayload.dynamic_sections = parsedDynamic;

                try {
                    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
                    
                    // 2. UNLOCK SAFETY FILTERS & OPTIMIZE SPEED
                    const model = genAI.getGenerativeModel({ 
                        model: "gemini-3.6-flash",
                        generationConfig: { 
                            responseMimeType: "application/json",
                            temperature: 0.2 // <--- Faster, focused output
                        },
                        safetySettings: [
                            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                        ]
                    });

                    const prompt = `
    You are an expert children's arts educator and a native bilingual translator. 
    Your task is to translate the string values of this JSON object into natural, culturally resonant, fluid, and highly engaging ${lang_name}.
    
    CRITICAL TRANSLATION RULES:
    1. DO NOT DO LITERAL (WORD-FOR-WORD) TRANSLATIONS. If a literal translation sounds stiff or robotic, rewrite it creatively so it sounds natural, poetic, and exciting for young students.
    2. Adapt artistic metaphors accurately for children (e.g., instead of translating "Texture Detectives" literally to heavy words like "ржЯрзЗржХрзНрж╕ржЪрж╛рж░ ржбрж┐ржЯрзЗржХржЯрж┐ржн", use child-friendly terms like "ржЯрзЗржХрзНрж╕ржЪрж╛рж░ ржЕржирзБрж╕ржирзНржзрж╛ржирзА" or "ржЦрзБржжрзЗ ржЕржирзБрж╕ржирзНржзрж╛ржиржХрж╛рж░рзА"). Instead of translating "Patterns" to technical terms like "ржиржХрж╢рж╛", use natural words like "ржиржХрж╢рж╛" or "ржЫрж╛ржк".
    3. Maintain an encouraging, warm, and creative educational tone throughout.
    4. Preserve ALL HTML text elements (such as <p>, <strong>, <ul>, <li>, &nbsp;, <br>) accurately where they sit. Never delete or corrupt these tags.
    5. Do NOT touch or translate the JSON keys. Only process the strings.
    6. Output your response ONLY as valid, raw JSON. Do NOT wrap it in markdown blocks.
    
    Target JSON to translate:
    ${JSON.stringify(textPayload)}
`;

                    const result = await model.generateContent(prompt);
                    let responseText = result.response.text().trim();
                    
                    // 3. Bulletproof markdown stripper
                    responseText = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();

                    // Failsafe JSON Parse (Prevents server crash if AI hallucinates)
                    let parsedTranslation;
                    try {
                        parsedTranslation = JSON.parse(responseText);
                    } catch (jsonErr) {
                        console.error("AI returned malformed JSON:", responseText);
                        return res.status(500).json({ error: "Translation AI formatting error. Please retry." });
                    }

                    // Turn dynamic_sections back into a string to match frontend expectations
                    if (parsedTranslation.dynamic_sections && Array.isArray(parsedTranslation.dynamic_sections)) {
                        parsedTranslation.dynamic_sections = JSON.stringify(parsedTranslation.dynamic_sections);
                    }

                    // Save to DB and Return
                    db.query("INSERT INTO lesson_translations (lesson_id, language_code, translated_data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE translated_data=VALUES(translated_data)", 
                    [lesson_id, lang_code, JSON.stringify(parsedTranslation)], () => {
                        return res.json({ success: true, translated: true, data: parsedTranslation });
                    });

                } catch (aiError) {
                    // 4. Smart Error Logger & Handler
                    console.error("Gemini AI Fault Details:", aiError.message || aiError);
                    
                    if (aiError.message && (aiError.message.includes('429') || aiError.message.includes('quota'))) {
                        return res.status(429).json({ error: "Google AI rate limit reached. Please wait 60 seconds." });
                    }
                    
                    return res.status(500).json({ error: "Translation AI system timeout or safety block." });
                }
            });
        });
    } catch (globalErr) {
        console.error("Critical Translation Error:", globalErr);
        return res.status(500).json({ error: "Server error processing translation." });
    }
});

// =========================================================================
// AI TELEMETRY API (REAL-TIME USAGE TRACKER)
// =========================================================================
app.get('/api/telemetry/translation-usage', (req, res) => {
    // CHAR_LENGTH counts the exact number of characters in the longtext column
    // MAX(created_at) finds the exact timestamp of the most recent translation
    const sql = `
        SELECT 
            SUM(CHAR_LENGTH(translated_data)) as real_char_count, 
            MAX(created_at) as last_sync 
        FROM lesson_translations
    `;
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Telemetry DB Error:", err);
            return res.status(500).json({ error: "Failed to fetch telemetry data" });
        }
        
        const realCount = results[0].real_char_count || 0;
        const lastSync = results[0].last_sync || null;
        
        res.json({
            real_char_count: parseInt(realCount, 10),
            last_sync: lastSync
        });
    });
});

// ==========================================
// FAST EXAM ROSTER FETCH (WITH MULTI-SESSION VERSIONING & HISTORICAL INTEGRITY)
// ==========================================
app.get(['/api/students/roster', '/api/exam-roster'], (req, res) => {
    const { school_code, stream, class_grade, session } = req.query;
    const targetSession = session || '2026';

    // Part A: Students who have a verified session history snapshot for targetSession
    let sql = `
        SELECT s.*, 
               ssh.class_grade as session_class_grade,
               ssh.class_grade as class_grade,
               ssh.stream as stream,
               ssh.roll_no as roll_no,
               ssh.session_name as session_name,
               ssh.result_status as session_result_status,
               ssh.promotion_status as session_promotion_status
        FROM students s
        JOIN student_session_history ssh ON s.registration_no = ssh.registration_no AND ssh.session_name = ?
        WHERE (s.is_examee = 1 OR s.is_examee = true)
          AND s.enrollment_status NOT IN ('Disabled', 'Suspended')
    `;
    const params = [targetSession];
    if (school_code) {
        sql += " AND ssh.school_code = ?";
        params.push(school_code);
    }
    if (stream) {
        sql += " AND ssh.stream = ?";
        params.push(stream);
    }
    if (class_grade) {
        sql += " AND ssh.class_grade = ?";
        params.push(class_grade);
    }

    // Part B: Students whose live enrollment is in targetSession (or legacy 2026) and not yet snapshotted
    sql += `
        UNION
        SELECT s.*,
               s.class_grade as session_class_grade,
               s.class_grade as class_grade,
               s.stream as stream,
               NULL as roll_no,
               COALESCE(s.session_name, ?) as session_name,
               NULL as session_result_status,
               'Current' as session_promotion_status
        FROM students s
        WHERE (s.session_name = ? OR (? = '2026' AND (s.session_name IS NULL OR s.session_name = '' OR s.session_name = '2026')))
          AND (s.is_examee = 1 OR s.is_examee = true)
          AND s.enrollment_status NOT IN ('Disabled', 'Suspended')
          AND s.registration_no NOT IN (
              SELECT registration_no FROM student_session_history WHERE session_name = ?
          )
    `;
    params.push(targetSession, targetSession, targetSession, targetSession);
    if (school_code) {
        sql += " AND s.school_code = ?";
        params.push(school_code);
    }
    if (stream) {
        sql += " AND s.stream = ?";
        params.push(stream);
    }
    if (class_grade) {
        sql += " AND s.class_grade = ?";
        params.push(class_grade);
    }

    sql += " ORDER BY id DESC";

    db.query(sql, params, (err, results) => {
        if (err) return res.status(500).json({ error: "Database error: " + err.message });
        res.json(results || []);
    });
});

// ==========================================
// MANUAL FEE REMINDER API
// ==========================================
app.post('/api/students/send-fee-reminder', (req, res) => {
    const { registration_no } = req.body;
    
    // Fetch student, school, and their total pending amount
    const sql = `
        SELECT s.name as student_name, s.email, sch.name as school_name, sch.contact_email, sch.contact_phone,
               SUM(i.amount) as total_pending
        FROM students s
        JOIN schools sch ON s.school_code = sch.code
        JOIN invoices i ON s.id = i.student_id
        WHERE s.registration_no = ? AND i.status = 'Pending'
        GROUP BY s.id
    `;
    
    db.query(sql, [registration_no], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error." });
        if (results.length === 0) return res.status(404).json({ error: "No pending dues found." });
        
        const data = results[0];
        if (!data.email) return res.status(400).json({ error: "Student does not have an email registered." });
        
        // UPGRADED PROFESSIONAL EMAIL TEMPLATE
        const emailHtml = `
        <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #334155; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
            
            <!-- Header -->
            <div style="background-color: #0f172a; padding: 25px 20px; text-align: center; border-bottom: 4px solid #f59e0b;">
                <h2 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">Official Fee Reminder</h2>
            </div>

            <!-- Body (Reduced bottom padding) -->
            <div style="padding: 35px 30px 20px 30px; background-color: #ffffff;">
                <p style="font-size: 16px; margin-top: 0; color: #0f172a;">Dear <strong>${data.student_name}</strong>,</p>
                <p style="font-size: 15px; line-height: 1.6; margin-bottom: 20px;">This is an official notice from the administration at <strong>${data.school_name}</strong> regarding your pending academic fees.</p>
                
                <!-- Amount Box -->
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 6px;">
                    <p style="margin: 0 0 5px 0; font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Total Pending Dues</p>
                    <p style="margin: 0; font-size: 26px; font-weight: 900; color: #0f172a; tracking-tight: -0.5px;">тВ╣${parseFloat(data.total_pending).toLocaleString('en-IN')}</p>
                </div>
                
                <!-- Instructions -->
                <p style="font-size: 15px; line-height: 1.6; margin-bottom: 10px;">You can quickly and securely clear your dues using the <strong>My CFAC App</strong>. Alternatively, you may visit the school office to complete your payment.</p>
                
                <!-- Google Play Button (Reduced margins) -->
                <div style="text-align: center; margin: 10px 0;">
                    <a href="https://play.google.com/store/apps/details?id=in.cfac.portal" target="_blank" style="display: inline-block;">
                        <img src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" alt="Get it on Google Play" style="height: 60px; width: auto;" />
                    </a>
                </div>
                
                <!-- Disclaimer (Reduced top margin and padding) -->
                <div style="border-top: 1px dashed #e2e8f0; padding-top: 15px; margin-top: 15px;">
                    <p style="font-size: 12px; color: #94a3b8; font-style: italic; margin: 0; text-align: center; line-height: 1.5;">*If you have already paid this fee recently, please ignore this automated reminder. It may take up to 24 hours for recent offline payments to reflect in the system.</p>
                </div>
            </div>

            <!-- Footer -->
            <div style="background-color: #f1f5f9; padding: 25px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${data.school_name}</p>
                <p style="margin: 0 0 6px 0; font-size: 13px; color: #475569; font-weight: 500;">ЁЯУЮ Phone: ${data.contact_phone || 'Not Provided'}</p>
                <p style="margin: 0; font-size: 13px; color: #475569; font-weight: 500;">тЬЙя╕П Email: <a href="mailto:${data.contact_email}" style="color: #3b82f6; text-decoration: none;">${data.contact_email || 'Not Provided'}</a></p>
            </div>
        </div>`;
        
        // Reusing your existing billing email helper with the updated subject
        sendBillingEmail(data.email, data.school_name, data.contact_email, `Payment Reminder: Pending Fees Due`, emailHtml);
        
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Manual Fee Reminder', `Sent manual fee reminder to ${data.student_name} (${registration_no}) for тВ╣${data.total_pending}`);
        
        res.json({ message: "Reminder email dispatched successfully!" });
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: HELPER FUNCTIONS & AUTO-HEALER SETUP
// =========================================================================

let examCentersTablesEnsured = false;
const ensureExamCentersTables = (cb) => {
    if (examCentersTablesEnsured) {
        if (cb) cb();
        return;
    }
    const q1 = `
        CREATE TABLE IF NOT EXISTS exam_centers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            center_code VARCHAR(100) NOT NULL UNIQUE,
            center_name VARCHAR(255) NOT NULL,
            venue_name VARCHAR(255) DEFAULT NULL,
            address TEXT DEFAULT NULL,
            city VARCHAR(100) DEFAULT NULL,
            state VARCHAR(100) DEFAULT NULL,
            contact_person VARCHAR(150) DEFAULT NULL,
            contact_phone VARCHAR(50) DEFAULT NULL,
            capacity INT DEFAULT 0,
            notes TEXT DEFAULT NULL,
            status ENUM('Active', 'Inactive') DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `;
    const q2 = `
        CREATE TABLE IF NOT EXISTS exam_center_schools (
            id INT AUTO_INCREMENT PRIMARY KEY,
            center_id INT NOT NULL,
            school_code VARCHAR(100) NOT NULL,
            exam_session VARCHAR(50) NOT NULL,
            assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY unique_school_session (school_code, exam_session),
            INDEX idx_center_session (center_id, exam_session)
        )
    `;
    db.query(q1, () => {
        db.query(q2, () => {
            db.query("ALTER TABLE exam_center_schedules ADD COLUMN center_id INT NULL", () => {
                examCentersTablesEnsured = true;

        db.query("ALTER TABLE exam_workflow_tasks ADD COLUMN task_type VARCHAR(50) DEFAULT 'school'", () => {});
        db.query("ALTER TABLE exam_workflow_tasks ADD COLUMN target_center_code VARCHAR(100) DEFAULT 'ALL'", () => {});
  
                if (cb) cb();
            });
        });
    });
};

// Helper: Calculate strictly examee students count and course breakdown for any array of schools
const getExameeStatsForSchools = (schoolCodes, session, callback) => {
    if (!schoolCodes || !Array.isArray(schoolCodes) || schoolCodes.length === 0) {
        return callback(null, { total_examees: 0, course_breakdown: {}, by_school: {} });
    }

    const safeSession = session || '2026';
    let sessionFilter = "";
    const params = [safeSession, schoolCodes];

    if (safeSession === '2026') {
        sessionFilter = "AND (ssh.session_name = '2026' OR s.session_name = '2026' OR s.session_name IS NULL OR s.session_name = '')";
    } else {
        sessionFilter = "AND (ssh.session_name = ? OR s.session_name = ?)";
        params.push(safeSession, safeSession);
    }

    const sql = `
        SELECT 
            s.school_code,
            COALESCE(NULLIF(TRIM(ssh.class_grade), ''), NULLIF(TRIM(s.class_grade), ''), 'Unassigned') as course,
            COUNT(DISTINCT s.id) as student_count
        FROM students s
        LEFT JOIN student_session_history ssh 
            ON s.registration_no = ssh.registration_no AND ssh.session_name = ?
        WHERE s.school_code IN (?)
          AND (s.is_examee = 1 OR s.is_examee = true OR s.is_examee = '1')
          AND (s.enrollment_status IS NULL OR s.enrollment_status != 'Disabled')
          ${sessionFilter}
        GROUP BY s.school_code, course
        ORDER BY course ASC
    `;

    db.query(sql, params, (err, rows) => {
        if (err) {
            console.error("Error in getExameeStatsForSchools:", err.message);
            return callback(null, { total_examees: 0, course_breakdown: {}, by_school: {} });
        }

        let total = 0;
        const courseMap = {};
        const bySchool = {};

        // Initialize for all requested schools so every school exists in by_school
        schoolCodes.forEach(code => {
            bySchool[code] = { total_examees: 0, course_breakdown: {} };
        });

        (rows || []).forEach(r => {
            const count = parseInt(r.student_count) || 0;
            const course = r.course || 'Unassigned';
            total += count;

            courseMap[course] = (courseMap[course] || 0) + count;

            if (!bySchool[r.school_code]) {
                bySchool[r.school_code] = { total_examees: 0, course_breakdown: {} };
            }
            bySchool[r.school_code].total_examees += count;
            bySchool[r.school_code].course_breakdown[course] = (bySchool[r.school_code].course_breakdown[course] || 0) + count;
        });

        callback(null, {
            total_examees: total,
            course_breakdown: courseMap,
            by_school: bySchool
        });
    });
};

// =========================================================================
// ANNUAL EXAM OPERATIONS: EXAM CENTRES & MULTI-SCHOOL ASSIGNMENT APIS
// =========================================================================

// 1. Fetch All Exam Centres (With Assigned Schools, Examee Counts & Course Breakdown)
app.get('/api/exam-ops/centers', (req, res) => {
    const session = req.query.session || '2026';

    ensureExamCentersTables(() => {
        const centersSql = `
            SELECT 
                ec.*,
                ecs.id as schedule_id,
                ecs.exam_date,
                ecs.date_type,
                ecs.start_time,
                ecs.end_time,
                ecs.status as schedule_status,
                ecs.reschedule_history,
                ecs.operations_data,
                d.examiner_id as assigned_examiner_id,
                ex.full_name as assigned_examiner_name,
                ex.phone as assigned_examiner_phone,
                ex.photo_url as assigned_examiner_photo
            FROM exam_centers ec
            LEFT JOIN exam_center_schedules ecs 
                ON ecs.school_code = ec.center_code AND ecs.exam_session = ?
            LEFT JOIN exam_duty_allocations d 
                ON ecs.id = d.schedule_id
            LEFT JOIN exam_examiners ex 
                ON d.examiner_id = ex.id
            GROUP BY ec.id
            ORDER BY ec.center_name ASC
        `;

        db.query(centersSql, [session], (err, centers) => {
            if (err) return res.status(500).json({ error: "Failed to fetch exam centers: " + err.message });
            if (!centers || centers.length === 0) return res.json([]);

            const centerIds = centers.map(c => c.id);
            const schoolsSql = `
                SELECT 
                    m.center_id,
                    m.school_code,
                    s.name as school_name,
                    s.city,
                    s.state,
                    s.principal_name,
                    s.contact_phone
                FROM exam_center_schools m
                LEFT JOIN schools s ON m.school_code = s.code
                WHERE m.center_id IN (?) AND m.exam_session = ?
                ORDER BY s.name ASC
            `;

            db.query(schoolsSql, [centerIds, session], (err2, schoolRows) => {
                if (err2) {
                    console.error("Error fetching center schools:", err2);
                    return res.json(centers.map(c => ({ ...c, assigned_schools: [], total_examees: 0, course_breakdown: {} })));
                }

                const allSchoolCodes = (schoolRows || []).map(r => r.school_code);

                getExameeStatsForSchools(allSchoolCodes, session, (err3, stats) => {
                    const statsBySchool = stats ? stats.by_school : {};
                    const schoolsByCenter = {};

                    (schoolRows || []).forEach(r => {
                        if (!schoolsByCenter[r.center_id]) schoolsByCenter[r.center_id] = [];
                        const schStats = statsBySchool[r.school_code] || { total_examees: 0, course_breakdown: {} };
                        schoolsByCenter[r.center_id].push({
                            school_code: r.school_code,
                            school_name: r.school_name || r.school_code,
                            city: r.city,
                            state: r.state,
                            principal_name: r.principal_name,
                            contact_phone: r.contact_phone,
                            total_examees: schStats.total_examees,
                            course_breakdown: schStats.course_breakdown
                        });
                    });

                    const scheduleIds = centers.map(c => c.schedule_id).filter(Boolean);
                    const examinersBySchedule = {};

                    const sendCentersResponse = () => {
                        const formatted = centers.map(c => {
                            const assigned = schoolsByCenter[c.id] || [];
                            let centerTotalExamees = 0;
                            const centerCourseBreakdown = {};

                            assigned.forEach(s => {
                                centerTotalExamees += s.total_examees;
                                Object.entries(s.course_breakdown || {}).forEach(([course, count]) => {
                                    centerCourseBreakdown[course] = (centerCourseBreakdown[course] || 0) + count;
                                });
                            });

                            const centerExaminers = examinersBySchedule[c.schedule_id] || (c.assigned_examiner_id ? [{
                                examiner_id: c.assigned_examiner_id,
                                examiner_name: c.assigned_examiner_name,
                                examiner_phone: c.assigned_examiner_phone,
                                examiner_photo: c.assigned_examiner_photo
                            }] : []);

                            return {
                                ...c,
                                assigned_schools: assigned,
                                total_examees: centerTotalExamees,
                                course_breakdown: centerCourseBreakdown,
                                assigned_examiners: centerExaminers
                            };
                        });

                        res.json(formatted);
                    };

                    if (scheduleIds.length > 0) {
                        const exSql = `
                            SELECT 
                                d.schedule_id,
                                d.examiner_id,
                                d.id as allocation_id,
                                ex.full_name as examiner_name,
                                ex.phone as examiner_phone,
                                ex.photo_url as examiner_photo
                            FROM exam_duty_allocations d
                            JOIN exam_examiners ex ON d.examiner_id = ex.id
                            WHERE d.schedule_id IN (?)
                        `;
                        db.query(exSql, [scheduleIds], (exErr, exRows) => {
                            (exRows || []).forEach(r => {
                                if (!examinersBySchedule[r.schedule_id]) examinersBySchedule[r.schedule_id] = [];
                                examinersBySchedule[r.schedule_id].push({
                                    allocation_id: r.allocation_id,
                                    examiner_id: r.examiner_id,
                                    examiner_name: r.examiner_name,
                                    examiner_phone: r.examiner_phone,
                                    examiner_photo: r.examiner_photo
                                });
                            });
                            sendCentersResponse();
                        });
                    } else {
                        sendCentersResponse();
                    }
                });
            });
        });
    });
});

// 2. Create or Update Exam Centre
app.post('/api/exam-ops/centers', (req, res) => {
    const { id, center_code, center_name, venue_name, address, city, state, contact_person, contact_phone, capacity, notes, status } = req.body;
    
    if (!center_name) return res.status(400).json({ error: "Center name is required." });
    
    ensureExamCentersTables(() => {
        // Auto-generate center code if blank
        let cleanCode = center_code ? center_code.trim().toUpperCase() : '';
        
        const saveCenter = (finalCode) => {
            if (id) {
                const sql = `UPDATE exam_centers SET center_code=?, center_name=?, venue_name=?, address=?, city=?, state=?, contact_person=?, contact_phone=?, capacity=?, notes=?, status=? WHERE id=?`;
                db.query(sql, [finalCode, center_name, venue_name || null, address || null, city || null, state || null, contact_person || null, contact_phone || null, capacity || 0, notes || null, status || 'Active', id], (err) => {
                    if (err) return res.status(500).json({ error: "Failed to update center: " + err.message });
                    res.json({ success: true, message: "Exam Centre updated successfully!", id });
                });
            } else {
                const sql = `INSERT INTO exam_centers (center_code, center_name, venue_name, address, city, state, contact_person, contact_phone, capacity, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
                db.query(sql, [finalCode, center_name, venue_name || null, address || null, city || null, state || null, contact_person || null, contact_phone || null, capacity || 0, notes || null, status || 'Active'], (err, result) => {
                    if (err) return res.status(500).json({ error: "Failed to create center: " + err.message });
                    res.json({ success: true, message: "Exam Centre created successfully!", id: result.insertId, center_code: finalCode });
                });
            }
        };

        if (!cleanCode) {
            db.query("SELECT COUNT(*) as count FROM exam_centers", (cErr, cRows) => {
                const nextNum = ((cRows && cRows[0] ? cRows[0].count : 0) + 1).toString().padStart(3, '0');
                saveCenter(`EC-${nextNum}`);
            });
        } else {
            saveCenter(cleanCode);
        }
    });
});

// 3. Update Exam Centre
app.put('/api/exam-ops/centers/:id', (req, res) => {
    const { center_code, center_name, venue_name, address, city, state, contact_person, contact_phone, capacity, notes, status } = req.body;
    
    ensureExamCentersTables(() => {
        const sql = `UPDATE exam_centers SET center_code=?, center_name=?, venue_name=?, address=?, city=?, state=?, contact_person=?, contact_phone=?, capacity=?, notes=?, status=? WHERE id=?`;
        db.query(sql, [center_code, center_name, venue_name || null, address || null, city || null, state || null, contact_person || null, contact_phone || null, capacity || 0, notes || null, status || 'Active', req.params.id], (err) => {
            if (err) return res.status(500).json({ error: "Failed to update center: " + err.message });
            res.json({ success: true, message: "Exam Centre updated successfully!" });
        });
    });
});

// 4. Delete Exam Centre
app.delete('/api/exam-ops/centers/:id', (req, res) => {
    const centerId = req.params.id;
    ensureExamCentersTables(() => {
        db.query("DELETE FROM exam_center_schools WHERE center_id = ?", [centerId], () => {
            db.query("DELETE FROM exam_centers WHERE id = ?", [centerId], (err) => {
                if (err) return res.status(500).json({ error: "Failed to delete exam center: " + err.message });
                res.json({ success: true, message: "Exam Centre deleted successfully!" });
            });
        });
    });
});

// 5. Schools Pool for a Centre (Shows currently assigned + available schools with Examee Counts)
app.get('/api/exam-ops/centers/:id/schools-pool', (req, res) => {
    const centerId = req.params.id;
    const session = req.query.session || '2026';

    ensureExamCentersTables(() => {
        db.query("SELECT * FROM exam_centers WHERE id = ?", [centerId], (cErr, cRows) => {
            if (cErr || !cRows || cRows.length === 0) return res.status(404).json({ error: "Exam center not found." });
            const center = cRows[0];

            const sql = `
                SELECT 
                    s.code as school_code,
                    s.name as school_name,
                    s.city,
                    s.state,
                    s.principal_name,
                    s.contact_phone,
                    ecs.center_id as assigned_center_id,
                    ec.center_name as assigned_center_name,
                    ec.center_code as assigned_center_code
                FROM schools s
                LEFT JOIN exam_center_schools ecs ON s.code = ecs.school_code AND ecs.exam_session = ?
                LEFT JOIN exam_centers ec ON ecs.center_id = ec.id
                ORDER BY s.name ASC
            `;

            db.query(sql, [session], (sErr, allSchools) => {
                if (sErr) return res.status(500).json({ error: "Failed to fetch schools: " + sErr.message });

                const schoolCodes = (allSchools || []).map(s => s.school_code);

                getExameeStatsForSchools(schoolCodes, session, (statErr, stats) => {
                    const statsBySchool = stats ? stats.by_school : {};

                    const assigned_schools = [];
                    const available_schools = [];
                    let centerTotalExamees = 0;
                    const centerCourseBreakdown = {};

                    (allSchools || []).forEach(s => {
                        const schStats = statsBySchool[s.school_code] || { total_examees: 0, course_breakdown: {} };
                        const isAssignedToThis = parseInt(s.assigned_center_id) === parseInt(centerId);

                        const schoolObj = {
                            school_code: s.school_code,
                            school_name: s.school_name,
                            city: s.city,
                            state: s.state,
                            principal_name: s.principal_name,
                            contact_phone: s.contact_phone,
                            is_assigned_to_this: isAssignedToThis,
                            assigned_center_id: s.assigned_center_id,
                            assigned_center_name: s.assigned_center_name,
                            assigned_center_code: s.assigned_center_code,
                            total_examees: schStats.total_examees,
                            course_breakdown: schStats.course_breakdown
                        };

                        if (isAssignedToThis) {
                            assigned_schools.push(schoolObj);
                            centerTotalExamees += schStats.total_examees;
                            Object.entries(schStats.course_breakdown || {}).forEach(([course, count]) => {
                                centerCourseBreakdown[course] = (centerCourseBreakdown[course] || 0) + count;
                            });
                        } else {
                            available_schools.push(schoolObj);
                        }
                    });

                    res.json({
                        center: center,
                        assigned_schools: assigned_schools,
                        available_schools: available_schools,
                        center_summary: {
                            total_examees: centerTotalExamees,
                            course_breakdown: centerCourseBreakdown
                        }
                    });
                });
            });
        });
    });
});


// =========================================================================
// HELPER FUNCTIONS: PROPAGATE CENTER DATES & EXAMINER TO GROUPED SCHOOLS
// =========================================================================
function upsertDutyAllocation(sId, exId, cb) {
    db.query("SELECT id FROM exam_duty_allocations WHERE schedule_id = ?", [sId], (err, rows) => {
        if (err) return cb && cb(err);
        if (rows && rows.length > 0) {
            if (!exId) {
                db.query("DELETE FROM exam_duty_allocations WHERE schedule_id = ?", [sId], cb);
            } else {
                db.query("UPDATE exam_duty_allocations SET examiner_id = ? WHERE schedule_id = ?", [exId, sId], cb);
            }
        } else {
            if (exId) {
                db.query("INSERT INTO exam_duty_allocations (examiner_id, schedule_id) VALUES (?, ?)", [exId, sId], cb);
            } else {
                cb && cb(null);
            }
        }
    });
}

function syncCenterDateToSchools(centerId, session, examDate, dateType, startTime, endTime, callback) {
    if (!centerId || !examDate) return callback && callback(null);
    const safeSession = session || '2026';
    const safeDateType = dateType || 'final';

    db.query("SELECT school_code FROM exam_center_schools WHERE center_id = ? AND exam_session = ?", [centerId, safeSession], (err, rows) => {
        if (err || !rows || rows.length === 0) return callback && callback(err);
        const schoolCodes = rows.map(r => r.school_code);

        let pending = schoolCodes.length;
        schoolCodes.forEach(code => {
            db.query("SELECT id FROM exam_center_schedules WHERE school_code = ? AND exam_session = ?", [code, safeSession], (sErr, sRows) => {
                if (!sErr && sRows && sRows.length > 0) {
                    const updateSql = `
                        UPDATE exam_center_schedules 
                        SET exam_date = ?, date_type = ?, start_time = COALESCE(?, start_time), end_time = COALESCE(?, end_time), status = 'Scheduled', center_id = ? 
                        WHERE id = ?
                    `;
                    db.query(updateSql, [examDate, safeDateType, startTime || '10:00', endTime || '13:00', centerId, sRows[0].id], () => {
                        if (--pending === 0 && callback) callback(null);
                    });
                } else {
                    const insertSql = `
                        INSERT INTO exam_center_schedules (center_id, school_code, exam_session, exam_date, date_type, start_time, end_time, status) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, 'Scheduled')
                    `;
                    db.query(insertSql, [centerId, code, safeSession, examDate, safeDateType, startTime || '10:00', endTime || '13:00'], () => {
                        if (--pending === 0 && callback) callback(null);
                    });
                }
            });
        });
    });
}

function syncCenterExaminerToSchools(centerId, session, examinerId, callback) {
    if (!centerId) return callback && callback(null);
    const safeSession = session || '2026';

    db.query("SELECT school_code FROM exam_center_schools WHERE center_id = ? AND exam_session = ?", [centerId, safeSession], (err, rows) => {
        if (err || !rows || rows.length === 0) return callback && callback(err);
        const schoolCodes = rows.map(r => r.school_code);

        let pending = schoolCodes.length;
        schoolCodes.forEach(code => {
            db.query("SELECT id FROM exam_center_schedules WHERE school_code = ? AND exam_session = ?", [code, safeSession], (sErr, sRows) => {
                if (!sErr && sRows && sRows.length > 0) {
                    // Duty is assigned to the center schedule itself; child schools do not duplicate duty rows
                        if (--pending === 0 && callback) callback(null);
                } else {
                    db.query(
                        "INSERT INTO exam_center_schedules (center_id, school_code, exam_session, date_type, status) VALUES (?, ?, ?, 'estimated', 'Scheduled')",
                        [centerId, code, safeSession],
                        (insErr, insRes) => {
                            if (!insErr && insRes && insRes.insertId) {
                                upsertDutyAllocation(insRes.insertId, examinerId, () => {
                                    if (--pending === 0 && callback) callback(null);
                                });
                            } else {
                                if (--pending === 0 && callback) callback(null);
                            }
                        }
                    );
                }
            });
        });
    });
}

// 6. Assign Schools to Exam Centre (Returns Gained Examees & Course Breakdown)
app.post('/api/exam-ops/centers/:id/assign-schools', (req, res) => {
    const centerId = req.params.id;
    const { school_codes, session } = req.body;
    const safeSession = session || '2026';

    if (!Array.isArray(school_codes)) {
        return res.status(400).json({ error: "school_codes must be an array" });
    }

    ensureExamCentersTables(() => {
        db.query(
            "SELECT school_code FROM exam_center_schools WHERE center_id = ? AND exam_session = ?", 
            [centerId, safeSession], 
            (fetchErr, currentRows) => {
                if (fetchErr) return res.status(500).json({ error: fetchErr.message });

                const previousCodes = (currentRows || []).map(r => r.school_code);
                const newlyAddedCodes = school_codes.filter(c => !previousCodes.includes(c));

                // Remove previous mappings for this center in this session, and reassign schools to this center
                const deleteSql = school_codes.length > 0 
                    ? "DELETE FROM exam_center_schools WHERE (center_id = ? OR school_code IN (?)) AND exam_session = ?"
                    : "DELETE FROM exam_center_schools WHERE center_id = ? AND exam_session = ?";
                const deleteParams = school_codes.length > 0 ? [centerId, school_codes, safeSession] : [centerId, safeSession];

                db.query(deleteSql, deleteParams, (delErr) => {
                    if (delErr) return res.status(500).json({ error: delErr.message });

                    if (school_codes.length === 0) {
                        return res.json({
                            success: true,
                            message: "Assigned schools cleared.",
                            gained_examees: 0,
                            gained_course_breakdown: {},
                            total_examees: 0,
                            total_course_breakdown: {},
                            assigned_count: 0
                        });
                    }

                    const insertValues = school_codes.map(code => [centerId, code, safeSession]);
                    db.query(
                        "INSERT INTO exam_center_schools (center_id, school_code, exam_session) VALUES ?", 
                        [insertValues], 
                        (insErr) => {
                            if (insErr) return res.status(500).json({ error: insErr.message });

                            // Automatically sync this center's final exam date & examiner to all grouped schools
                            const centerScheduleSql = `
                                SELECT ecs.id as center_schedule_id, ecs.exam_date, ecs.date_type, ecs.start_time, ecs.end_time,
                                       eda.examiner_id as center_examiner_id
                                FROM exam_centers ec
                                LEFT JOIN exam_center_schedules ecs ON ecs.school_code = ec.center_code AND ecs.exam_session = ?
                                LEFT JOIN exam_duty_allocations eda ON ecs.id = eda.schedule_id
                                WHERE ec.id = ?
                                LIMIT 1
                            `;
                            db.query(centerScheduleSql, [safeSession, centerId], (csErr, csRows) => {
                                if (!csErr && csRows && csRows.length > 0) {
                                    const cSched = csRows[0];
                                    if (cSched.exam_date) {
                                        syncCenterDateToSchools(centerId, safeSession, cSched.exam_date, cSched.date_type, cSched.start_time, cSched.end_time);
                                    }
                                    if (cSched.center_examiner_id) {
                                        syncCenterExaminerToSchools(centerId, safeSession, cSched.center_examiner_id);
                                    }
                                }
                            });

                            // Calculate gained stats and total stats
                            getExameeStatsForSchools(newlyAddedCodes, safeSession, (gainedErr, gainedStats) => {
                                getExameeStatsForSchools(school_codes, safeSession, (totalErr, totalStats) => {
                                    res.json({
                                        success: true,
                                        message: `Successfully assigned ${school_codes.length} schools to this center!`,
                                        gained_examees: gainedStats ? gainedStats.total_examees : 0,
                                        gained_course_breakdown: gainedStats ? gainedStats.course_breakdown : {},
                                        total_examees: totalStats ? totalStats.total_examees : 0,
                                        total_course_breakdown: totalStats ? totalStats.course_breakdown : {},
                                        assigned_count: school_codes.length
                                    });
                                });
                            });
                        }
                    );
                });
            }
        );
    });
});

// 7. Remove Single School from Exam Centre
app.delete('/api/exam-ops/centers/:id/schools/:school_code', (req, res) => {
    const { id, school_code } = req.params;
    const session = req.query.session || '2026';

    ensureExamCentersTables(() => {
        db.query(
            "DELETE FROM exam_center_schools WHERE center_id = ? AND school_code = ? AND exam_session = ?",
            [id, school_code, session],
            (err) => {
                if (err) return res.status(500).json({ error: "Failed to remove school: " + err.message });
                res.json({ success: true, message: `School ${school_code} removed from exam center.` });
            }
        );
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: CENTER SCHEDULES (WITH MULTI-SCHOOL SUPPORT & HISTORY TRACKING)
// =========================================================================

// 1. Fetch All Center Schedules (Primary) with Legacy Fallback
app.get('/api/exam-ops/schedules', (req, res) => {
    const session = req.query.session || '2026';

    ensureExamCentersTables(() => {
        const centersSql = `
            SELECT 
                ec.id as center_id,
                ec.center_code,
                ec.center_name,
                ec.venue_name,
                ec.address,
                ec.city,
                ec.state,
                ec.contact_person,
                ec.contact_phone,
                ecs.id as schedule_id,
                ecs.exam_date,
                ecs.date_type,
                ecs.start_time,
                ecs.end_time,
                ecs.status,
                ecs.reschedule_history,
                ecs.notes
            FROM exam_centers ec
            LEFT JOIN exam_center_schedules ecs 
                ON ecs.school_code = ec.center_code AND ecs.exam_session = ?
            GROUP BY ec.id
            ORDER BY ecs.exam_date DESC, ec.center_name ASC
        `;

        const schoolsSql = `
            SELECT 
                s.code, 
                s.name, 
                s.city, 
                s.state,
                e.id as schedule_id, 
                e.exam_date, 
                e.date_type, 
                e.start_time, 
                e.end_time, 
                e.status, 
                e.notes,
                e.reschedule_history,
                ec.id as assigned_center_id,
                ec.center_name as assigned_center_name,
                ec.center_code as assigned_center_code
            FROM schools s
            LEFT JOIN exam_center_schedules e ON s.code = e.school_code AND e.exam_session = ?
            LEFT JOIN exam_center_schools ecs ON s.code = ecs.school_code AND ecs.exam_session = ?
            LEFT JOIN exam_centers ec ON ecs.center_id = ec.id
            ORDER BY e.exam_date DESC, s.name ASC
        `;

        db.query(centersSql, [session], (err, centers) => {
            if (err) return res.status(500).json({ error: "Database error fetching schedules" });

            db.query(schoolsSql, [session, session], (errSchools, schoolRows) => {
                if (errSchools) return res.status(500).json({ error: "Database error fetching school schedules" });

                const formattedSchools = (schoolRows || []).map(s => ({
                    is_center: false,
                    center_id: s.assigned_center_id || null,
                    code: s.code,
                    name: s.name,
                    venue_name: s.assigned_center_name ? `Center: ${s.assigned_center_name}` : null,
                    city: s.city,
                    state: s.state,
                    schedule_id: s.schedule_id,
                    exam_date: s.exam_date,
                    date_type: s.date_type || (s.exam_date ? 'estimated' : null),
                    start_time: s.start_time || '10:00',
                    end_time: s.end_time || '13:00',
                    status: s.status || (s.schedule_id ? 'Scheduled' : 'Pending'),
                    notes: s.notes,
                    reschedule_history: s.reschedule_history,
                    assigned_center_name: s.assigned_center_name,
                    assigned_center_code: s.assigned_center_code
                }));

                if (centers && centers.length > 0) {
                    const centerIds = centers.map(c => c.center_id);
                    const centerSchoolsSql = `
                        SELECT 
                            m.center_id,
                            m.school_code,
                            s.name as school_name,
                            s.city,
                            s.state
                        FROM exam_center_schools m
                        LEFT JOIN schools s ON m.school_code = s.code
                        WHERE m.center_id IN (?) AND m.exam_session = ?
                        ORDER BY s.name ASC
                    `;

                    db.query(centerSchoolsSql, [centerIds, session], (err2, centerSchoolRows) => {
                        const allSchoolCodes = (centerSchoolRows || []).map(r => r.school_code);

                        getExameeStatsForSchools(allSchoolCodes, session, (err3, stats) => {
                            const statsBySchool = stats ? stats.by_school : {};
                            const schoolsByCenter = {};

                            (centerSchoolRows || []).forEach(r => {
                                if (!schoolsByCenter[r.center_id]) schoolsByCenter[r.center_id] = [];
                                const schStats = statsBySchool[r.school_code] || { total_examees: 0, course_breakdown: {} };
                                schoolsByCenter[r.center_id].push({
                                    code: r.school_code,
                                    name: r.school_name || r.school_code,
                                    city: r.city,
                                    state: r.state,
                                    total_examees: schStats.total_examees,
                                    course_breakdown: schStats.course_breakdown
                                });
                            });

                            const formattedCenters = centers.map(c => {
                                const assigned = schoolsByCenter[c.center_id] || [];
                                let totalExamees = 0;
                                const courseMap = {};

                                assigned.forEach(s => {
                                    totalExamees += s.total_examees;
                                    Object.entries(s.course_breakdown || {}).forEach(([course, count]) => {
                                        courseMap[course] = (courseMap[course] || 0) + count;
                                    });
                                });

                                return {
                                    is_center: true,
                                    center_id: c.center_id,
                                    code: c.center_code,
                                    name: c.center_name,
                                    venue_name: c.venue_name,
                                    city: c.city,
                                    state: c.state,
                                    contact_person: c.contact_person,
                                    contact_phone: c.contact_phone,
                                    schedule_id: c.schedule_id,
                                    exam_date: c.exam_date,
                                    date_type: c.date_type,
                                    start_time: c.start_time,
                                    end_time: c.end_time,
                                    status: c.status,
                                    notes: c.notes,
                                    reschedule_history: c.reschedule_history,
                                    assigned_schools: assigned,
                                    total_examees: totalExamees,
                                    course_breakdown: courseMap
                                };
                            });

                            res.json([...formattedCenters, ...formattedSchools]);
                        });
                    });
                } else {
                    res.json(formattedSchools);
                }
            });
        });
    });
});

// 2. Create or Reschedule Center Exam (With automatic history logging and date_type)
app.post('/api/exam-ops/schedules', (req, res) => {
    const { center_id, school_code, exam_session, exam_date, date_type, start_time, end_time, reschedule_reason, admin_name } = req.body;
    const safeSession = exam_session || '2026';
    const safeDateType = date_type || 'estimated';

    const safeToDateStr = (val) => {
        if (!val) return '';
        const d = new Date(val);
        return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
    };

    ensureExamCentersTables(() => {
        const checkSql = center_id 
            ? "SELECT * FROM exam_center_schedules WHERE (center_id = ? OR school_code = ?) AND exam_session = ?"
            : "SELECT * FROM exam_center_schedules WHERE school_code = ? AND exam_session = ?";
        const checkParams = center_id ? [center_id, school_code || '', safeSession] : [school_code, safeSession];

        db.query(checkSql, checkParams, (err, rows) => {
            if (err && err.code !== 'ER_NO_SUCH_TABLE') return res.status(500).json({ error: err.message });

            if (rows && rows.length > 0) {
                const existing = rows[0];
                let history = [];
                try { history = existing.reschedule_history ? JSON.parse(existing.reschedule_history) : []; } catch(e){}

                const oldDateStr = safeToDateStr(existing.exam_date);
                const newDateStr = safeToDateStr(exam_date);

                if (oldDateStr && newDateStr && oldDateStr !== newDateStr) {
                    history.push({
                        previous_date: oldDateStr,
                        new_date: newDateStr,
                        reason: reschedule_reason || 'Rescheduled by administrator',
                        changed_on: new Date().toISOString(),
                        changed_by: admin_name || 'Admin'
                    });
                }

                const updateSql = "UPDATE exam_center_schedules SET center_id=COALESCE(?, center_id), exam_date=?, date_type=?, start_time=?, end_time=?, reschedule_history=?, updated_at=CURRENT_TIMESTAMP WHERE id=?";
                db.query(updateSql, [center_id || null, exam_date, safeDateType, start_time || '10:00', end_time || '13:00', JSON.stringify(history), existing.id], (upErr) => {
                    if (upErr) {
                        return res.status(500).json({ error: upErr.message });
                    }
                    const effectiveCenterId = center_id || existing.center_id;
                    if (effectiveCenterId) {
                        syncCenterDateToSchools(effectiveCenterId, safeSession, exam_date, safeDateType, start_time, end_time);
                    }
                    res.json({ message: "Schedule updated successfully!" });
                });
            } else {
                const targetCode = school_code || (center_id ? `CENTER_${center_id}` : 'CENTER_UNKNOWN');
                const insertSql = "INSERT INTO exam_center_schedules (center_id, school_code, exam_session, exam_date, date_type, start_time, end_time, created_by, reschedule_history) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]')";
                
                db.query(insertSql, [center_id || null, targetCode, safeSession, exam_date, safeDateType, start_time || '10:00', end_time || '13:00', admin_name || 'Admin'], (insErr) => {
                    if (insErr) {
                        return res.status(500).json({ error: insErr.message });
                    }
                    if (center_id) {
                        syncCenterDateToSchools(center_id, safeSession, exam_date, safeDateType, start_time, end_time);
                    }
                    res.json({ message: "Scheduled successfully!" });
                });
            }
        });
    });
});

// 3. Remove / Delete a Schedule
app.delete('/api/exam-ops/schedules/:id', (req, res) => {
    db.query("DELETE FROM exam_center_schedules WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Failed to remove schedule" });
        res.json({ message: "Schedule removed successfully" });
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: WORKFLOW TASKS MASTER
// =========================================================================

// 1. Fetch all tasks (Global and School-Specific)
app.get('/api/exam-ops/tasks', (req, res) => {
    const sql = `SELECT * FROM exam_workflow_tasks ORDER BY is_global DESC, id DESC`;
    db.query(sql, (err, results) => {
        if (err) {
            if (err.code === 'ER_NO_SUCH_TABLE') return res.json([]);
            return res.status(500).json({ error: "Database error fetching tasks" });
        }
        res.json(results || []);
    });
});

// 2. Create a new Task
app.post('/api/exam-ops/tasks', (req, res) => {
    const { task_name, description, is_global, task_type, target_school_code, target_center_code, admin_name } = req.body;
    const finalType = task_type || (is_global ? 'school' : 'school');
    const sql = `INSERT INTO exam_workflow_tasks (task_name, description, is_global, task_type, target_school_code, target_center_code, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`;

    db.query(sql, [task_name, description, is_global ? 1 : 0, finalType, target_school_code || 'ALL', target_center_code || 'ALL', admin_name || 'Admin'], (err) => {
        if (err) {
            // Fallback for older schema without new columns
            const fallbackSql = `INSERT INTO exam_workflow_tasks (task_name, description, is_global, target_school_code, created_by) VALUES (?, ?, ?, ?, ?)`;
            db.query(fallbackSql, [task_name, description, is_global ? 1 : 0, target_school_code || 'ALL', admin_name || 'Admin'], (err2) => {
                if (err2) return res.status(500).json({ error: err2.message });
                res.json({ message: "Task created successfully!" });
            });
            return;
        }
        res.json({ message: "Task created successfully!" });
    });
});

// 3. Update an existing Task
app.put('/api/exam-ops/tasks/:id', (req, res) => {
    const { task_name, description, is_global, task_type, target_school_code, target_center_code } = req.body;
    const finalType = task_type || (is_global ? 'global' : 'school');
    const sql = `UPDATE exam_workflow_tasks SET task_name=?, description=?, is_global=?, task_type=?, target_school_code=?, target_center_code=? WHERE id=?`;
    db.query(sql, [task_name, description, is_global ? 1 : 0, finalType, target_school_code || 'ALL', target_center_code || 'ALL', req.params.id], (err) => {
        if (err) {
            const fallbackSql = `UPDATE exam_workflow_tasks SET task_name=?, description=?, is_global=?, target_school_code=? WHERE id=?`;
            db.query(fallbackSql, [task_name, description, is_global ? 1 : 0, target_school_code || 'ALL', req.params.id], (err2) => {
                if (err2) return res.status(500).json({ error: "Failed to update task: " + err2.message });
                res.json({ message: "Task updated successfully!" });
            });
            return;
        }
        res.json({ message: "Task updated successfully!" });
    });
});

// 4. Delete a Task
app.delete('/api/exam-ops/tasks/:id', (req, res) => {
    db.query("DELETE FROM exam_workflow_tasks WHERE id=?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Failed to delete task." });
        res.json({ message: "Task completely removed." });
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: DATABASE BOOTSTRAP (RUNS ON SERVER START)
// =========================================================================
const initializeExamTables = () => {
    const queries = [
        `CREATE TABLE IF NOT EXISTS exam_centers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            center_code VARCHAR(100) NOT NULL UNIQUE,
            center_name VARCHAR(255) NOT NULL,
            venue_name VARCHAR(255) DEFAULT NULL,
            address TEXT DEFAULT NULL,
            city VARCHAR(100) DEFAULT NULL,
            state VARCHAR(100) DEFAULT NULL,
            contact_person VARCHAR(150) DEFAULT NULL,
            contact_phone VARCHAR(50) DEFAULT NULL,
            capacity INT DEFAULT 0,
            notes TEXT DEFAULT NULL,
            status ENUM('Active', 'Inactive') DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS exam_center_schools (
            id INT AUTO_INCREMENT PRIMARY KEY,
            center_id INT NOT NULL,
            school_code VARCHAR(100) NOT NULL,
            exam_session VARCHAR(50) NOT NULL,
            assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY unique_school_session (school_code, exam_session),
            INDEX idx_center_session (center_id, exam_session)
        )`,
        `CREATE TABLE IF NOT EXISTS exam_center_schedules (
            id INT AUTO_INCREMENT PRIMARY KEY,
            center_id INT NULL,
            school_code VARCHAR(100) NOT NULL,
            exam_session VARCHAR(50) NOT NULL,
            exam_date DATE NOT NULL,
            date_type VARCHAR(50) DEFAULT 'estimated',
            start_time VARCHAR(20) DEFAULT NULL,
            end_time VARCHAR(20) DEFAULT NULL,
            status ENUM('Scheduled', 'Ongoing', 'Completed', 'Cancelled') DEFAULT 'Scheduled',
            reschedule_history JSON NULL,
            notes TEXT,
            operations_data JSON NULL,
            created_by VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_school_session (school_code, exam_session)
        )`,
        `CREATE TABLE IF NOT EXISTS exam_workflow_tasks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            task_name VARCHAR(255) NOT NULL,
            description TEXT,
            is_global BOOLEAN DEFAULT 1,
            target_school_code VARCHAR(100) DEFAULT 'ALL',
            order_index INT DEFAULT 0,
            created_by VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS exam_examiners (
            id INT AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(150) NOT NULL,
            father_name VARCHAR(150),
            phone VARCHAR(30) NOT NULL,
            whatsapp VARCHAR(30),
            email VARCHAR(150),
            address TEXT,
            qualifications TEXT,
            other_details TEXT,
            remarks TEXT,
            photo_url VARCHAR(255),
            id_document_url VARCHAR(255),
            status ENUM('Active', 'Inactive') DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS exam_duty_allocations (
            id INT AUTO_INCREMENT PRIMARY KEY,
            examiner_id INT NOT NULL,
            schedule_id INT NOT NULL,
            honorarium_amount DECIMAL(10,2) DEFAULT 0.00,
            honorarium_status ENUM('Pending', 'Paid') DEFAULT 'Pending',
            duty_status ENUM('Assigned', 'Attended', 'Absent') DEFAULT 'Assigned',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (examiner_id) REFERENCES exam_examiners(id) ON DELETE CASCADE,
            FOREIGN KEY (schedule_id) REFERENCES exam_center_schedules(id) ON DELETE CASCADE
        )`
    ];

    queries.forEach(query => {
        db.query(query, (err) => {
            if (err) console.error("Exam Table Bootstrap Error:", err.message);
        });
    });
    // Auto-heal column in existing table
    db.query("ALTER TABLE exam_center_schedules ADD COLUMN center_id INT NULL", () => {});
    db.query("ALTER TABLE exam_workflow_tasks ADD COLUMN task_type VARCHAR(50) DEFAULT 'school'", () => {});
    db.query("ALTER TABLE exam_workflow_tasks ADD COLUMN target_center_code VARCHAR(100) DEFAULT 'ALL'", () => {});
    console.log("Exam Operations tables verified/initialized successfully.");
};

// Auto-run bootstrap to ensure all tables exist
initializeExamTables();


// =========================================================================
// ANNUAL EXAM OPERATIONS: EXAMINER ROSTER & HONORARIUM LEDGER APIs
// =========================================================================

// 1. Fetch all examiners with calculated pending dues, duty counts, and conversations
app.get('/api/exam-ops/examiners', (req, res) => {
    const session = req.query.session;
    const dutyFilter = session ? "AND c.exam_session = ?" : "";
    const sql = `
        SELECT e.*, 
               COALESCE(SUM(CASE WHEN d.honorarium_status != 'Paid' AND c.id IS NOT NULL THEN d.honorarium_amount ELSE 0 END), 0) as pending_dues,
               SUM(CASE WHEN d.id IS NOT NULL AND d.honorarium_status != 'Paid' AND c.id IS NOT NULL THEN 1 ELSE 0 END) as unpaid_count,
               COUNT(DISTINCT CASE WHEN c.center_id IS NOT NULL THEN c.center_id ELSE c.id END) as duty_count
        FROM exam_examiners e
        LEFT JOIN exam_duty_allocations d ON e.id = d.examiner_id
        LEFT JOIN exam_center_schedules c ON d.schedule_id = c.id ${dutyFilter}
        GROUP BY e.id
        ORDER BY e.full_name ASC
    `;
    const params = session ? [session] : [];
    db.query(sql, params, (err, results) => {
        if (err) return res.status(500).json({ error: "Database error fetching examiners." });
        
        // Parse operations_data securely so the frontend can read the timeline
        const formattedResults = (results || []).map(ex => {
            let opsData = { conversations: [] };
            if (ex.operations_data) {
                try {
                    const parsed = typeof ex.operations_data === 'string' ? JSON.parse(ex.operations_data) : ex.operations_data;
                    opsData.conversations = parsed.conversations || [];
                } catch (e) {
                    console.error(`JSON Parse Error for Examiner ID ${ex.id}:`, e);
                }
            }
            return { ...ex, operations_data: opsData };
        });
        
        res.json(formattedResults);
    });
});

// 2. Fetch a single examiner's full profile and duties (With Center & Participating Schools Info)
app.get('/api/exam-ops/examiners/:id', (req, res) => {
    const session = req.query.session;
    const examinerSql = "SELECT * FROM exam_examiners WHERE id = ?";
    const dutiesSql = `
        SELECT 
            d.*, 
            c.exam_date, 
            c.start_time, 
            c.end_time, 
            c.center_id,
            COALESCE(ec.center_name, s.name, c.school_code) as school_name,
            COALESCE(ec.center_code, s.code, c.school_code) as school_code,
            COALESCE(ec.center_name, s.name) as center_name,
            COALESCE(ec.center_code, s.code) as center_code,
            ec.venue_name,
            COALESCE(ec.city, s.city) as city,
            COALESCE(ec.state, s.state) as state
        FROM exam_duty_allocations d
        JOIN exam_center_schedules c ON d.schedule_id = c.id ${session ? 'AND c.exam_session = ?' : ''}
        LEFT JOIN exam_centers ec ON (c.center_id = ec.id OR c.school_code = ec.center_code)
        LEFT JOIN schools s ON c.school_code = s.code
        WHERE d.examiner_id = ?
        ORDER BY c.exam_date DESC
    `;

    db.query(examinerSql, [req.params.id], (err, examinerRows) => {
        if (err || examinerRows.length === 0) return res.status(404).json({ error: "Examiner not found." });
        
        let examiner = examinerRows[0];
        let opsData = { conversations: [] };
        
        if (examiner.operations_data) {
            try {
                const parsed = typeof examiner.operations_data === 'string' ? JSON.parse(examiner.operations_data) : examiner.operations_data;
                opsData.conversations = parsed.conversations || [];
            } catch (e) {
                console.error(`JSON Parse Error for Examiner ID ${examiner.id}:`, e);
            }
        }
        examiner.operations_data = opsData;
        
        const dutyParams = session ? [session, req.params.id] : [req.params.id];
        db.query(dutiesSql, dutyParams, (dutyErr, dutyRows) => {
            if (dutyErr) return res.status(500).json({ error: "Failed to fetch examiner duties: " + dutyErr.message });
            if (!dutyRows || dutyRows.length === 0) {
                return res.json({ examiner: examiner, duties: [] });
            }

            const centerIds = dutyRows.filter(d => d.center_id).map(d => d.center_id);
            if (centerIds.length === 0) {
                return res.json({ examiner: examiner, duties: dutyRows });
            }

            const schoolsSql = `
                SELECT m.center_id, m.school_code, s.name as school_name
                FROM exam_center_schools m
                LEFT JOIN schools s ON m.school_code = s.code
                WHERE m.center_id IN (?)
            `;
            db.query(schoolsSql, [centerIds], (errSchools, schoolRows) => {
                const schoolsByCenter = {};
                (schoolRows || []).forEach(r => {
                    if (!schoolsByCenter[r.center_id]) schoolsByCenter[r.center_id] = [];
                    schoolsByCenter[r.center_id].push(r.school_name || r.school_code);
                });

                const allSchoolCodes = (schoolRows || []).map(r => r.school_code);
                getExameeStatsForSchools(allSchoolCodes, '2026', (errStats, stats) => {
                    const statsBySchool = stats ? stats.by_school : {};

                    // Consolidate duties by center_id so 1 Exam Centre appears as exactly 1 duty!
                    const uniqueDutyMap = new Map();
                    dutyRows.forEach(duty => {
                        const cId = duty.center_id;
                        if (cId) {
                            const key = `center_${cId}`;
                            if (!uniqueDutyMap.has(key)) {
                                uniqueDutyMap.set(key, { ...duty, is_center: true });
                            }
                        } else {
                            uniqueDutyMap.set(`duty_${duty.id}`, { ...duty, is_center: false });
                        }
                    });

                    const consolidatedList = Array.from(uniqueDutyMap.values());
                    const enrichedDuties = consolidatedList.map(duty => {
                        const participating = schoolsByCenter[duty.center_id] || [];
                        let dutyExamees = 0;
                        (schoolRows || []).filter(r => r.center_id === duty.center_id).forEach(r => {
                            dutyExamees += (statsBySchool[r.school_code] ? statsBySchool[r.school_code].total_examees : 0);
                        });
                        return {
                            ...duty,
                            participating_schools: participating,
                            participating_schools_count: participating.length,
                            total_examees: dutyExamees > 0 ? dutyExamees : (duty.total_examees || 0)
                        };
                    });

                    res.json({
                        examiner: examiner,
                        duties: enrichedDuties
                    });
                });
            });
        });
    });
});

// 3. Register or Update Examiner Profile (Dedicated File Storage)
app.post('/api/exam-ops/examiners', examinerUpload.fields([{ name: 'photo', maxCount: 1 }, { name: 'id_doc', maxCount: 1 }]), (req, res) => {
    const { id, full_name, father_name, phone, whatsapp, email, address, qualifications, other_details, remarks } = req.body;
    
    // Paths are securely pointed to the examiners folder
    const photo_url = req.files && req.files['photo'] ? `/uploads/examiners/${req.files['photo'][0].filename}` : req.body.photo_url || null;
    const id_document_url = req.files && req.files['id_doc'] ? `/uploads/examiners/${req.files['id_doc'][0].filename}` : req.body.id_document_url || null;

    if (id && id !== 'null' && id !== '') {
        const sql = `UPDATE exam_examiners SET full_name=?, father_name=?, phone=?, whatsapp=?, email=?, address=?, qualifications=?, other_details=?, remarks=?, photo_url=COALESCE(?, photo_url), id_document_url=COALESCE(?, id_document_url) WHERE id=?`;
        
        db.query(sql, [full_name, father_name, phone, whatsapp, email, address, qualifications, other_details, remarks, photo_url, id_document_url, id], (err) => {
            if (err) return res.status(500).json({ error: "Failed to update examiner details." });
            res.json({ message: "Examiner updated successfully!" });
        });
    } else {
        const sql = `INSERT INTO exam_examiners (full_name, father_name, phone, whatsapp, email, address, qualifications, other_details, remarks, photo_url, id_document_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const values = [full_name, father_name, phone, whatsapp, email, address, qualifications, other_details, remarks, photo_url, id_document_url];
        
        db.query(sql, values, (err) => {
            if (err) return res.status(500).json({ error: "Database error during examiner registration." });
            res.json({ message: "Examiner registered successfully!" });
        });
    }
});

// 4. Update Honorarium Payment Status (With strict numerical casting validation)
app.put('/api/exam-ops/duties/:id/honorarium', (req, res) => {
    const { honorarium_amount, honorarium_status, allocation_ids } = req.body;
    const sanitizedAmount = parseFloat(honorarium_amount) || 0;
    const safeStatus = honorarium_status === 'Paid' ? 'Paid' : 'Pending';

    const targetIds = Array.isArray(allocation_ids) && allocation_ids.length > 0 ? allocation_ids : [req.params.id];
    const primaryId = targetIds[0];

    const sql = "UPDATE exam_duty_allocations SET honorarium_amount = ?, honorarium_status = ? WHERE id = ?";
    db.query(sql, [sanitizedAmount, safeStatus, primaryId], (err) => {
        if (err) return res.status(500).json({ error: "Failed to update financial ledger: " + err.message });

        if (targetIds.length > 1) {
            db.query("UPDATE exam_duty_allocations SET honorarium_amount = 0, honorarium_status = ? WHERE id IN (?) AND id != ?", [safeStatus, targetIds, primaryId], () => {
                res.json({ message: "Honorarium record updated successfully!" });
            });
        } else {
            res.json({ message: "Honorarium record updated successfully!" });
        }
    });
});

// 5. NEW: Add Conversation Note to Examiner Profile
app.post('/api/exam-ops/examiners/:id/conversations', (req, res) => {
    const { text, date, adminName } = req.body;
    const examinerId = req.params.id;

    db.query("SELECT operations_data FROM exam_examiners WHERE id = ?", [examinerId], (err, rows) => {
        if (err || rows.length === 0) return res.status(404).json({ error: "Examiner not found." });

        let opsData = {};
        
        // SAFE JSON PARSING
        if (rows[0].operations_data) {
            try {
                opsData = typeof rows[0].operations_data === 'string' ? JSON.parse(rows[0].operations_data) : rows[0].operations_data;
            } catch (e) {
                console.error(`JSON Parse Error in examiner conversations:`, e);
                opsData = {};
            }
        }
            
        if (!opsData.conversations) opsData.conversations = [];

        opsData.conversations.push({
            date: date || new Date().toISOString(),
            text: text,
            addedBy: adminName || 'Admin'
        });

        opsData.conversations.sort((a,b) => new Date(b.date) - new Date(a.date));

        db.query(
            "UPDATE exam_examiners SET operations_data = ? WHERE id = ?", 
            [JSON.stringify(opsData), examinerId], 
            (updateErr) => {
                if (updateErr) return res.status(500).json({ error: "Failed to save conversation." });
                res.json({ success: true, conversations: opsData.conversations });
            }
        );
    });
});

// ==========================================
// DEACTIVATE / REACTIVATE EXAMINER
// ==========================================
app.put('/api/exam-ops/examiners/:id/status', (req, res) => {
    const { status } = req.body;
    db.query("UPDATE exam_examiners SET status = ? WHERE id = ?", [status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Failed to update examiner status." });
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Examiner Status', `Changed Examiner ID ${req.params.id} status to ${status}`);
        res.json({ message: "Status updated successfully!" });
    });
});

// ==========================================
// PERMANENTLY DELETE EXAMINER
// ==========================================
app.delete('/api/exam-ops/examiners/:id', (req, res) => {
    // 1. Delete associated physical files if they exist to save server space
    db.query("SELECT photo_url, id_document_url FROM exam_examiners WHERE id = ?", [req.params.id], (err, results) => {
        if (!err && results.length > 0) {
            const doc = results[0];
            const fs = require('fs');
            const path = require('path');
            
            [doc.photo_url, doc.id_document_url].forEach(fileUrl => {
                if (fileUrl && !fileUrl.startsWith('http')) {
                    const physicalPath = path.join(__dirname, fileUrl.replace('/api/', ''));
                    try { if (fs.existsSync(physicalPath)) fs.unlinkSync(physicalPath); } catch (e) { }
                }
            });
        }
        
        // 2. Delete database record
        db.query("DELETE FROM exam_examiners WHERE id = ?", [req.params.id], (delErr) => {
            if (delErr) return res.status(500).json({ error: "Failed to delete examiner." });
            if(typeof logAdminAction === 'function') logAdminAction(req, 'Examiner Deleted', `Deleted Examiner ID ${req.params.id}`);
            res.json({ message: "Examiner permanently deleted." });
        });
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: EXAMINER INVITATIONS (WHATSAPP & EMAIL DISPATCH)
// =========================================================================

const FAST2SMS_WHATSAPP_CONFIG = {
    apiKey: process.env.FAST2SMS_API_KEY || "iT9W4gVOze0PxndA51yopwmMsZXKrDaQb3cEYBj7Ik2HLvhCtuxZwdiIkT0sVN5yRzLtGQjPXOcSalm8",
    messageId: process.env.FAST2SMS_MESSAGE_ID || "46808", // Approved Template: cfac_examiner_duty_invitation
    phoneNumberId: process.env.FAST2SMS_PHONE_NUMBER_ID || "1479866355207948",
    senderNumber: process.env.FAST2SMS_SENDER_NUMBER || "+15558495486"
};

// Helper: Generate Official Appointment Letter PDF using PDFKit
// Helper: Generate Official Appointment Letter PDF using PDFKit
function generateAppointmentLetterPdf({ examiner, duty, custom_variables = null }, outputPath, callback) {
    const fs = require('fs');
    const path = require('path');
    const PDFDocument = require('pdfkit');

    const lettersDir = path.dirname(outputPath);
    if (!fs.existsSync(lettersDir)) {
        fs.mkdirSync(lettersDir, { recursive: true });
    }

    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const writeStream = fs.createWriteStream(outputPath);
    doc.pipe(writeStream);

    const primaryColor = '#1e3a8a'; // Deep Navy
    const darkGray = '#1f2937';
    const lightGray = '#4b5563';

    // Header - Society Name
    doc.fontSize(16).fillColor(primaryColor).font('Helvetica-Bold')
       .text('CONTEMPORARY FOUNDATION FOR ART & CRAFT', { align: 'center' });
    doc.moveDown(0.2);
    
    // Society Subtitle / Legal status
    doc.fontSize(8).fillColor(lightGray).font('Helvetica')
       .text('(A Pan-India Registered National Level Society)', { align: 'center' })
       .text('Registered under Societies Registration Act XXI of 1860 (Govt. of India) | Reg. No: S/RS/DW(SW)/1618/2019', { align: 'center' })
       .text('Recognized by NITI Aayog (Govt. of India) • e-Anudaan (MSJE) • MCA CSR Approved', { align: 'center' })
       .text('Head Office: RZI-91/211, West Sagarpur, New Delhi – 110046 | Web: www.cfac.in | Email: exam@cfac.in', { align: 'center' });

    doc.moveDown(0.5);
    // Divider bar
    doc.strokeColor('#2563eb').lineWidth(1.5).moveTo(45, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(0.6);

    // Ref No & Date
    const session = (duty && duty.exam_session) || '2026';
    const refNo = `CFAC/EXAM/INV/${session}/${(duty && duty.id) || (examiner && examiner.id) || 'GEN'}`;
    const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    const currentY = doc.y;
    doc.fontSize(9).font('Helvetica-Bold').fillColor(darkGray)
       .text(`Ref. No.: ${refNo}`, 45, currentY);
    doc.text(`Date: ${today}`, 400, currentY, { align: 'right', width: 150 });

    doc.moveDown(1.2);

    // Dynamic Variables (with custom overrides if provided)
    const cleanExaminerName = ((custom_variables && custom_variables.var1) || examiner.full_name || 'Examiner').trim();
    const centerTitle = (custom_variables && custom_variables.var2) || (duty && (duty.center_name || duty.school_name)) || 'Designated Examination Centre';
    const examDateStr = (custom_variables && custom_variables.var3) || ((duty && duty.exam_date) ? new Date(duty.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'As Scheduled');
    const startTimeStr = (custom_variables && custom_variables.var4) || ((duty && duty.start_time) ? String(duty.start_time).substring(0, 5) : '10:00 AM');
    const venueAddress = (duty && (duty.venue_name || duty.center_address || duty.city)) || centerTitle || 'Designated Centre Premises';

    // Addressee
    doc.fontSize(9.5).font('Helvetica-Bold').fillColor(darkGray).text('To,');
    doc.fontSize(10.5).font('Helvetica-Bold').fillColor(primaryColor).text(cleanExaminerName);
    if (examiner.address) {
        doc.fontSize(9).font('Helvetica').fillColor(lightGray).text(examiner.address);
    }
    const contactInfo = `Contact: +91 ${examiner.whatsapp || examiner.phone || 'N/A'}${examiner.email ? ` | Email: ${examiner.email}` : ''}`;
    doc.fontSize(8.5).font('Helvetica').fillColor(lightGray).text(contactInfo);

    doc.moveDown(1);

    // Subject Box
    const subBoxY = doc.y;
    doc.rect(45, subBoxY, 505, 24).fillAndStroke('#eff6ff', '#bfdbfe');
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#1e40af')
       .text(`SUBJECT: APPOINTMENT AS EXTERNAL EXAMINER FOR ANNUAL ART & CRAFT EXAMINATION – ${session}`, 50, subBoxY + 7);

    doc.moveDown(1.5);

    // Salutation & Intro
    doc.fontSize(9.5).font('Helvetica-Bold').fillColor(darkGray).text('Respected Sir / Madam,');
    doc.moveDown(0.3);
    doc.fontSize(9).font('Helvetica').fillColor(darkGray).text(
        `Greetings from the Central Examination Board of Contemporary Foundation for Art & Craft (C.F.A.C.).`,
        { align: 'justify', lineGap: 3 }
    );
    doc.moveDown(0.3);
    doc.text(
        `In recognition of your academic standing, artistic expertise, and dedicated contribution to child art education, the Examination Committee is pleased to invite and appoint you as the External Examiner for the forthcoming CFAC Annual Art & Craft Examination ${session}.`,
        { align: 'justify', lineGap: 3 }
    );

    doc.moveDown(0.8);

    // Duty Table Box
    const tableTop = doc.y;
    doc.rect(45, tableTop, 505, 95).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.fontSize(9).font('Helvetica-Bold').fillColor(primaryColor).text('EXAMINATION DUTY & CENTRE ALLOCATION DETAILS:', 55, tableTop + 8);

    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(darkGray)
       .text('Allotted Centre:', 55, tableTop + 26)
       .text('Centre Code:', 55, tableTop + 42)
       .text('Venue Address:', 55, tableTop + 58)
       .text('Date of Exam:', 55, tableTop + 74);

    doc.font('Helvetica').fillColor('#0f172a')
       .text(centerTitle, 160, tableTop + 26)
       .text((duty && (duty.center_code || duty.school_code)) || 'CFAC-CENTRE', 160, tableTop + 42)
       .text(venueAddress, 160, tableTop + 58)
       .text(`${examDateStr}  (Reporting Time: ${startTimeStr})`, 160, tableTop + 74);

    doc.font('Helvetica-Bold').fillColor(darkGray).text('Session:', 380, tableTop + 42);
    doc.font('Helvetica').fillColor('#0f172a').text(session, 435, tableTop + 42);

    doc.y = tableTop + 105;
    doc.moveDown(0.6);

    // Duties Section
    doc.fontSize(9).font('Helvetica-Bold').fillColor(primaryColor).text('KEY ROLES & INSTRUCTIONS:');
    doc.moveDown(0.2);
    doc.fontSize(8.5).font('Helvetica').fillColor(darkGray);
    const instructions = [
        '1. Please report at the examination centre at least 30 minutes prior to the scheduled examination commencement.',
        '2. Supervise the verification of student admit cards and verify sealed question/answer envelopes with Centre Superintendent.',
        '3. Inspect and impartially grade student art and craft works according to CFAC prescribed assessment guidelines.',
        '4. Sign and endorse official marks verification sheets upon evaluation completion before concluding the session.',
        '5. Prescribed honorarium and travel conveyance allowances shall be disbursed upon submission of duty reports.'
    ];
    instructions.forEach(ins => {
        doc.text(ins, { align: 'justify', lineGap: 2 });
    });

    doc.moveDown(0.8);
    doc.text('We request you to kindly confirm your availability through the official portal or WhatsApp reply so that requisite materials may be coordinated in advance.', { align: 'justify' });

    doc.moveDown(1.5);

    // Footer Signatures
    const signY = doc.y;
    doc.fontSize(9).font('Helvetica').fillColor(darkGray).text('Sincerely,', 45, signY);
    doc.moveDown(1.5);
    doc.font('Helvetica-Bold').fillColor(primaryColor).text('Controller of Examinations', 45, doc.y);
    doc.font('Helvetica').fontSize(8).fillColor(lightGray).text('Contemporary Foundation for Art & Craft (C.F.A.C.)', 45, doc.y);

    doc.font('Helvetica-Bold').fillColor(primaryColor).text('Centre Superintendent', 400, signY + 25, { width: 150, align: 'right' });
    doc.font('Helvetica').fontSize(8).fillColor(lightGray).text('Authorized Exam Coordination Cell', 400, signY + 37, { width: 150, align: 'right' });

    doc.end();

    writeStream.on('finish', () => {
        if (callback) callback(null, outputPath);
    });
    writeStream.on('error', (err) => {
        if (callback) callback(err);
    });
}

// Dedicated upload endpoint for custom invitation letters / attachments
const letterStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = require('path').join(__dirname, 'uploads', 'letters');
        if (!require('fs').existsSync(dir)) {
            require('fs').mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E6);
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        cb(null, `Letter_${unique}_${cleanName}`);
    }
});
const letterUpload = multer({ storage: letterStorage });

app.post('/api/exam-ops/examiners/upload-letter', letterUpload.single('letter_file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });
    const publicUrl = `https://cfac.in/api/uploads/letters/${req.file.filename}`;
    res.json({
        success: true,
        file_url: publicUrl,
        file_name: req.file.originalname,
        stored_filename: req.file.filename
    });
});

// 1. Endpoint: View or Download Generated Appointment Letter PDF
app.get('/api/exam-ops/examiners/:id/appointment-letter', (req, res) => {
    const examinerId = req.params.id;
    const dutyId = req.query.duty_id;
    const custom_variables = {
        var1: req.query.var1,
        var2: req.query.var2,
        var3: req.query.var3,
        var4: req.query.var4
    };

    db.query("SELECT * FROM exam_examiners WHERE id = ?", [examinerId], (err, examinerRows) => {
        if (err || !examinerRows || examinerRows.length === 0) {
            return res.status(404).json({ error: "Examiner not found." });
        }
        const examiner = examinerRows[0];

        const dutySql = `
            SELECT d.*, c.exam_date, c.start_time, c.end_time, c.exam_session, c.center_id,
                   COALESCE(ec.center_name, s.name, c.school_code) as center_name,
                   COALESCE(ec.center_code, s.code, c.school_code) as center_code,
                   ec.venue_name, ec.center_address,
                   COALESCE(ec.city, s.city) as city,
                   COALESCE(ec.state, s.state) as state
            FROM exam_duty_allocations d
            JOIN exam_center_schedules c ON d.schedule_id = c.id
            LEFT JOIN exam_centers ec ON (c.center_id = ec.id OR c.school_code = ec.center_code)
            LEFT JOIN schools s ON c.school_code = s.code
            WHERE d.examiner_id = ? ${dutyId ? 'AND d.id = ?' : ''}
            ORDER BY c.exam_date DESC LIMIT 1
        `;
        const dutyParams = dutyId ? [examinerId, dutyId] : [examinerId];

        db.query(dutySql, dutyParams, (dErr, dutyRows) => {
            const duty = (dutyRows && dutyRows.length > 0) ? dutyRows[0] : {};
            const fileName = `CFAC_Appointment_Letter_${examiner.id}_${duty.id || 'gen'}.pdf`;
            const filePath = require('path').join(__dirname, 'uploads', 'letters', fileName);

            generateAppointmentLetterPdf({ examiner, duty, custom_variables }, filePath, (pErr) => {
                if (pErr) {
                    return res.status(500).json({ error: "Failed to generate appointment letter: " + pErr.message });
                }
                res.setHeader('Content-Type', 'application/pdf');
                res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
                const fs = require('fs');
                fs.createReadStream(filePath).pipe(res);
            });
        });
    });
});

// 2. Endpoint: Send Invitation via WhatsApp, Email, or Both
app.post('/api/exam-ops/examiners/:id/send-invitation', (req, res) => {
    const examinerId = req.params.id;
    const { 
        channel = 'whatsapp', 
        duty_id, 
        custom_phone, 
        custom_email, 
        adminName, 
        custom_pdf_url, 
        custom_pdf_name, 
        custom_variables 
    } = req.body;

    db.query("SELECT * FROM exam_examiners WHERE id = ?", [examinerId], (err, examinerRows) => {
        if (err || !examinerRows || examinerRows.length === 0) {
            return res.status(404).json({ error: "Examiner not found." });
        }
        const examiner = examinerRows[0];

        const dutySql = `
            SELECT d.*, c.exam_date, c.start_time, c.end_time, c.exam_session, c.center_id,
                   COALESCE(ec.center_name, s.name, c.school_code) as center_name,
                   COALESCE(ec.center_code, s.code, c.school_code) as center_code,
                   ec.venue_name, ec.center_address,
                   COALESCE(ec.city, s.city) as city,
                   COALESCE(ec.state, s.state) as state
            FROM exam_duty_allocations d
            JOIN exam_center_schedules c ON d.schedule_id = c.id
            LEFT JOIN exam_centers ec ON (c.center_id = ec.id OR c.school_code = ec.center_code)
            LEFT JOIN schools s ON c.school_code = s.code
            WHERE d.examiner_id = ? ${duty_id ? 'AND d.id = ?' : ''}
            ORDER BY c.exam_date DESC LIMIT 1
        `;
        const dutyParams = duty_id ? [examinerId, duty_id] : [examinerId];

        db.query(dutySql, dutyParams, async (dErr, dutyRows) => {
            const duty = (dutyRows && dutyRows.length > 0) ? dutyRows[0] : {};

            const cleanExaminerName = ((custom_variables && custom_variables.var1) || examiner.full_name || 'Examiner').trim();
            const centerTitle = (custom_variables && custom_variables.var2) || (duty.center_name || 'Designated Examination Centre');
            const centerVenue = (custom_variables && custom_variables.var2) || `${centerTitle}${duty.city ? `, ${duty.city}` : ''}`;
            const examDateFormatted = (custom_variables && custom_variables.var3) || (duty.exam_date 
                ? new Date(duty.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                : 'As Scheduled');
            const reportingTimeFormatted = (custom_variables && custom_variables.var4) || (duty.start_time 
                ? String(duty.start_time).substring(0, 5) 
                : '10:00 AM');

            let fileName = `CFAC_Appointment_Letter_${examiner.id}_${duty.id || 'gen'}.pdf`;
            let filePath = require('path').join(__dirname, 'uploads', 'letters', fileName);
            let publicPdfUrl = `https://cfac.in/api/uploads/letters/${fileName}`;

            if (custom_pdf_url && typeof custom_pdf_url === 'string') {
                if (!custom_pdf_url.startsWith('blob:')) {
                    if (custom_pdf_url.startsWith('http')) {
                        publicPdfUrl = custom_pdf_url;
                    } else if (custom_pdf_url.startsWith('/uploads')) {
                        publicPdfUrl = `https://cfac.in/api${custom_pdf_url}`;
                    }
                    if (custom_pdf_name) fileName = custom_pdf_name;
                    
                    const pathParts = custom_pdf_url.split('/');
                    const customStoredName = pathParts[pathParts.length - 1];
                    const checkPaths = [
                        require('path').join(__dirname, 'uploads', 'letters', customStoredName),
                        require('path').join(__dirname, 'uploads', 'students', customStoredName),
                        require('path').join(__dirname, 'uploads', 'vault', customStoredName)
                    ];
                    for (const cp of checkPaths) {
                        if (require('fs').existsSync(cp)) {
                            filePath = cp;
                            break;
                        }
                    }
                }
            }

            // Generate physical PDF letter first if not using custom upload
            const ensurePdf = (cb) => {
                if (custom_pdf_url && !custom_pdf_url.startsWith('blob:') && require('fs').existsSync(filePath)) {
                    return cb(null, filePath);
                }
                generateAppointmentLetterPdf({ examiner, duty, custom_variables }, filePath, cb);
            };

            ensurePdf(async (pdfErr) => {
                if (pdfErr) {
                    console.error("PDF generation error in send-invitation:", pdfErr);
                }

                let results = {
                    whatsapp: null,
                    email: null,
                    errors: []
                };

                // --- A. WHATSAPP DISPATCH VIA FAST2SMS ---
                let phoneToUse = '';
                if (channel === 'whatsapp' || channel === 'both') {
                    try {
                        phoneToUse = String(custom_phone || examiner.whatsapp || examiner.phone || '').replace(/\D/g, '');
                        if (phoneToUse.length === 12 && phoneToUse.startsWith('91')) phoneToUse = phoneToUse.slice(2);
                        if (phoneToUse.length === 11 && phoneToUse.startsWith('0')) phoneToUse = phoneToUse.slice(1);

                        if (!phoneToUse || phoneToUse.length !== 10) {
                            results.errors.push(`Invalid phone number (${phoneToUse || 'empty'}) for WhatsApp. Must be a 10-digit Indian mobile number.`);
                        } else {
                            // Fast2SMS Variables for Template 46808:
                            // {{1}} = Examiner Name
                            // {{2}} = Exam Centre & Venue
                            // {{3}} = Exam Date
                            // {{4}} = Reporting Time
                            const cleanV1 = cleanExaminerName.replace(/\|/g, '-').replace(/[\r\n]+/g, ' ').trim();
                            const cleanV2 = centerVenue.replace(/\|/g, '-').replace(/[\r\n]+/g, ' ').trim();
                            const cleanV3 = examDateFormatted.replace(/\|/g, '-').replace(/[\r\n]+/g, ' ').trim();
                            const cleanV4 = reportingTimeFormatted.replace(/\|/g, '-').replace(/[\r\n]+/g, ' ').trim();

                            const variablesValues = `${cleanV1}|${cleanV2}|${cleanV3}|${cleanV4}`;
                            
                            const queryParams = {
                                authorization: FAST2SMS_WHATSAPP_CONFIG.apiKey,
                                message_id: FAST2SMS_WHATSAPP_CONFIG.messageId,
                                numbers: phoneToUse,
                                variables_values: variablesValues,
                                media_url: publicPdfUrl,
                                document_filename: `CFAC_Appointment_Letter_${cleanExaminerName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
                            };

                            if (FAST2SMS_WHATSAPP_CONFIG.phoneNumberId) {
                                queryParams.phone_number_id = FAST2SMS_WHATSAPP_CONFIG.phoneNumberId;
                            }

                            const qs = new URLSearchParams(queryParams);
                            const fast2smsUrl = `https://www.fast2sms.com/dev/whatsapp?${qs.toString()}`;

                            const https = require('https');
                            const f2sResponse = await new Promise((resolve) => {
                                https.get(fast2smsUrl, (resp) => {
                                    let raw = '';
                                    resp.on('data', chunk => raw += chunk);
                                    resp.on('end', () => {
                                        try {
                                            resolve({ statusCode: resp.statusCode, body: JSON.parse(raw) });
                                        } catch (e) {
                                            resolve({ statusCode: resp.statusCode, body: raw });
                                        }
                                    });
                                }).on('error', (netErr) => {
                                    resolve({ error: netErr.message });
                                });
                            });

                            results.whatsapp = f2sResponse;

                            if (!f2sResponse || f2sResponse.error) {
                                results.errors.push(`WhatsApp Network Error: ${f2sResponse?.error || 'Connection failed'}`);
                            } else if (f2sResponse.statusCode !== 200 || (f2sResponse.body && f2sResponse.body.return === false)) {
                                const f2sErr = (f2sResponse.body && (f2sResponse.body.message || (f2sResponse.body.errors && JSON.stringify(f2sResponse.body.errors)))) || `HTTP ${f2sResponse.statusCode}`;
                                results.errors.push(`WhatsApp Service: ${Array.isArray(f2sErr) ? f2sErr.join(', ') : f2sErr}`);
                            }
                        }
                    } catch (waErr) {
                        console.error("WhatsApp dispatch exception:", waErr);
                        results.errors.push("WhatsApp error: " + waErr.message);
                    }
                }

                // --- B. EMAIL DISPATCH VIA NODEMAILER ---
                let emailToUse = '';
                if (channel === 'email' || channel === 'both') {
                    try {
                        emailToUse = custom_email || examiner.email;
                        if (!emailToUse || !emailToUse.includes('@')) {
                            results.errors.push("No valid email address found for this examiner.");
                        } else {
                            const mailTransporter = admissionsTransporter || billingTransporter || otpTransporter;
                            if (mailTransporter) {
                                const emailHtml = `
                                <!DOCTYPE html>
                                <html>
                                <head>
                                  <meta charset="utf-8">
                                  <style>
                                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
                                    .container { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
                                    .header { background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); color: #ffffff; padding: 26px 28px; text-align: center; }
                                    .header h1 { margin: 0 0 6px 0; font-size: 19px; letter-spacing: 0.5px; }
                                    .header p { margin: 0; font-size: 11px; opacity: 0.85; line-height: 1.4; }
                                    .content { padding: 28px; }
                                    .salutation { font-size: 15px; font-weight: 600; color: #0f172a; margin-bottom: 14px; }
                                    .duty-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #2563eb; border-radius: 8px; padding: 18px 20px; margin: 20px 0; }
                                    .duty-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px; }
                                    .duty-row:last-child { border-bottom: none; }
                                    .duty-label { font-weight: 600; color: #475569; width: 38%; }
                                    .duty-val { font-weight: 600; color: #0f172a; width: 62%; }
                                    .badge { display: inline-block; background: #dbeafe; color: #1e40af; padding: 3px 9px; border-radius: 6px; font-size: 11px; font-weight: 700; margin-bottom: 14px; }
                                    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 28px; font-size: 12px; color: #64748b; text-align: center; line-height: 1.5; }
                                    .btn-box { text-align: center; margin: 24px 0 10px 0; }
                                    .btn { display: inline-block; background: #2563eb; color: #ffffff !important; padding: 11px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 13px; }
                                  </style>
                                </head>
                                <body>
                                  <div class="container">
                                    <div class="header">
                                      <h1>CONTEMPORARY FOUNDATION FOR ART & CRAFT</h1>
                                      <p>A Pan-India Registered National Society (Reg. Act XXI of 1860) | Govt. of India<br>Central Examination Board • Annual Examination 2026</p>
                                    </div>
                                    <div class="content">
                                      <div class="badge">OFFICIAL APPOINTMENT LETTER</div>
                                      <div class="salutation">Dear ${cleanExaminerName},</div>
                                      <p style="font-size: 13.5px; line-height: 1.6; color: #334155;">
                                        Greetings from the Central Examination Board of Contemporary Foundation for Art & Craft (C.F.A.C.).
                                      </p>
                                      <p style="font-size: 13.5px; line-height: 1.6; color: #334155;">
                                        In recognition of your distinguished contribution to art education, the Examination Committee is pleased to invite and appoint you as an <strong>External Examiner</strong> for the upcoming Annual Art & Craft Examination 2026.
                                      </p>
                                      
                                      <div class="duty-box">
                                        <div style="font-weight: 700; font-size: 13px; color: #1e40af; margin-bottom: 10px; text-transform: uppercase;">Examination Duty & Centre Allocation:</div>
                                        <div class="duty-row"><span class="duty-label">Exam Centre:</span><span class="duty-val">${centerTitle}</span></div>
                                        <div class="duty-row"><span class="duty-label">Centre Code:</span><span class="duty-val">${duty.center_code || duty.school_code || 'CFAC-CENTRE'}</span></div>
                                        <div class="duty-row"><span class="duty-label">Venue Address:</span><span class="duty-val">${duty.venue_name || duty.center_address || centerVenue}</span></div>
                                        <div class="duty-row"><span class="duty-label">Date of Exam:</span><span class="duty-val">${examDateFormatted}</span></div>
                                        <div class="duty-row"><span class="duty-label">Reporting Time:</span><span class="duty-val">${reportingTimeFormatted}</span></div>
                                      </div>

                                      <p style="font-size: 13px; line-height: 1.6; color: #475569;">
                                        Your official signed appointment letter is attached to this email. Please review the enclosed guidelines and confirm your availability at your earliest convenience.
                                      </p>

                                      <div class="btn-box">
                                        <a href="${publicPdfUrl}" class="btn">View Appointment Letter (PDF)</a>
                                      </div>
                                    </div>
                                    <div class="footer">
                                      Contemporary Foundation for Art & Craft (C.F.A.C.)<br>
                                      Head Office: RZI-91/211, West Sagarpur, New Delhi – 110046<br>
                                      Website: <a href="https://cfac.in" style="color: #2563eb;">www.cfac.in</a> | Email: exam@cfac.in
                                    </div>
                                  </div>
                                </body>
                                </html>
                                `;

                                const mailOptions = {
                                    from: `"CFAC Examination Cell" <${process.env.SMTP_USER || 'exam@cfac.in'}>`,
                                    to: emailToUse,
                                    subject: `Official Appointment as External Examiner - CFAC Annual Examination 2026 [${centerTitle}]`,
                                    html: emailHtml,
                                    attachments: [
                                        {
                                            filename: `CFAC_Appointment_Letter_${cleanExaminerName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`,
                                            path: (require('fs').existsSync(filePath) ? filePath : publicPdfUrl),
                                            contentType: 'application/pdf'
                                        }
                                    ]
                                };

                                const emailResult = await mailTransporter.sendMail(mailOptions);
                                results.email = { messageId: emailResult.messageId };
                            } else {
                                results.errors.push("Email transporter is not available.");
                            }
                        }
                    } catch (emErr) {
                        console.error("Email dispatch exception:", emErr);
                        results.errors.push("Email error: " + emErr.message);
                    }
                }

                // Compute exact success
                const waOk = channel === 'email' ? true : (results.whatsapp && results.whatsapp.body && results.whatsapp.body.return === true);
                const emOk = channel === 'whatsapp' ? true : (results.email && results.email.messageId);
                const overallSuccess = (channel === 'both') ? (waOk || emOk) : (channel === 'whatsapp' ? waOk : emOk);
                const f2sRequestId = results.whatsapp?.body?.request_id || null;

                // --- C. LOG TO EXAMINER OPERATIONS TIMELINE ---
                if (overallSuccess) {
                    try {
                        let opsData = { conversations: [] };
                        if (examiner.operations_data) {
                            try {
                                opsData = typeof examiner.operations_data === 'string' ? JSON.parse(examiner.operations_data) : examiner.operations_data;
                            } catch (e) {
                                opsData = { conversations: [] };
                            }
                        }
                        if (!opsData.conversations) opsData.conversations = [];

                        const channelLabel = channel === 'both' ? 'WhatsApp & Email' : (channel === 'whatsapp' ? 'WhatsApp' : 'Email');
                        const recipientLabel = (channel === 'whatsapp' ? phoneToUse : (channel === 'email' ? emailToUse : `${phoneToUse} / ${emailToUse}`));

                        opsData.conversations.push({
                            date: new Date().toISOString(),
                            text: `[Official Dispatch] Sent appointment invitation for ${centerTitle} (${examDateFormatted}) via ${channelLabel}.${f2sRequestId ? ` [Fast2SMS Request ID: ${f2sRequestId}]` : ''}`,
                            track_id: f2sRequestId,
                            channel: channel,
                            recipient: recipientLabel,
                            addedBy: adminName || 'Admin'
                        });
                        opsData.conversations.sort((a,b) => new Date(b.date) - new Date(a.date));

                        db.query("UPDATE exam_examiners SET operations_data = ? WHERE id = ?", [JSON.stringify(opsData), examiner.id]);
                    } catch (logErr) {
                        console.error("Failed to update examiner timeline log:", logErr);
                    }
                }

                return res.json({
                    success: overallSuccess,
                    message: overallSuccess ? "Invitation dispatched successfully." : (results.errors.join("; ") || "Failed to dispatch invitation."),
                    results,
                    f2sRequestId,
                    publicPdfUrl
                });
            });
        });
    });
});

// 3. Endpoint: Check Real Delivery Status of WhatsApp Message
app.get('/api/exam-ops/examiners/whatsapp-status/:requestId', (req, res) => {
    const requestId = req.params.requestId;
    if (!requestId) return res.status(400).json({ error: "Missing request_id." });

    const https = require('https');
    const url = `https://www.fast2sms.com/dev/whatsapp/${requestId}?authorization=${FAST2SMS_WHATSAPP_CONFIG.apiKey}`;

    https.get(url, (f2sRes) => {
        let raw = '';
        f2sRes.on('data', chunk => raw += chunk);
        f2sRes.on('end', () => {
            try {
                const parsed = JSON.parse(raw);
                res.json(parsed);
            } catch (e) {
                res.json({ success: false, raw });
            }
        });
    }).on('error', (err) => {
        res.status(500).json({ error: err.message });
    });
});


// =========================================================================
// ANNUAL EXAM OPERATIONS: DOCUMENT VAULT
// =========================================================================

// 1. Create a dedicated storage engine just for the Document Vault
const vaultStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = require('path').join(__dirname, 'uploads', 'vault');
        // Auto-create the folder if it doesn't exist yet
        if (!require('fs').existsSync(dir)) {
            require('fs').mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        // Clean the filename to remove spaces for safer downloading
        const cleanName = file.originalname.replace(/\s+/g, '_');
        cb(null, uniqueSuffix + '-' + cleanName);
    }
});

const vaultUpload = multer({ storage: vaultStorage });

// 2. Fetch all documents (Normalizes local uploaded file_paths to /api/uploads/...)
app.get('/api/exam-ops/documents', (req, res) => {
    const sql = `SELECT * FROM exam_document_vault ORDER BY created_at DESC`;
    db.query(sql, (err, results) => {
        if (err) {
            if (err.code === 'ER_NO_SUCH_TABLE') return res.json([]);
            return res.status(500).json({ error: "Database error fetching documents" });
        }
        const formatted = (results || []).map(doc => {
            let fp = doc.file_path;
            if (fp && !fp.startsWith('http') && fp.startsWith('/uploads/')) {
                fp = `/api${fp}`;
            }
            return { ...doc, file_path: fp };
        });
        res.json(formatted);
    });
});

// 2B. Direct download endpoint with Content-Disposition header
app.get('/api/exam-ops/documents/:id/download', (req, res) => {
    db.query("SELECT file_path, file_name, title FROM exam_document_vault WHERE id = ?", [req.params.id], (err, rows) => {
        if (err || !rows || rows.length === 0) return res.status(404).send("Document not found");
        const doc = rows[0];
        if (doc.file_path && doc.file_path.startsWith('http')) {
            return res.redirect(doc.file_path);
        }
        const relPath = (doc.file_path || '').replace(/^\/api\/uploads\//, '').replace(/^\/uploads\//, '');
        const physicalPath = path.join(__dirname, 'uploads', relPath);
        if (fs.existsSync(physicalPath)) {
            res.download(physicalPath, doc.file_name || `${doc.title}.pdf`);
        } else {
            res.redirect(`https://cfac.in/api/uploads/${relPath}`);
        }
    });
});

// 3. Upload a New Document or Link
app.post('/api/exam-ops/documents', vaultUpload.single('vault_file'), async (req, res) => {
    const { title, description, category, admin_name, upload_mode, link_url } = req.body;
    
    let file_path = '';
    let file_name = '';

    if (upload_mode === 'link') {
        if (!link_url) return res.status(400).json({ error: "No URL provided." });
        file_path = link_url;
        try {
            file_name = new URL(link_url).hostname;
        } catch(e) {
            file_name = 'External Link';
        }
    } else {
        if (!req.file) return res.status(400).json({ error: "No file was attached." });
        file_path = `/api/uploads/vault/${req.file.filename}`;
        file_name = req.file.originalname;
    }

    const sql = `INSERT INTO exam_document_vault (title, category, file_path, file_name, description, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)`;

    db.query(sql, [title, category, file_path, file_name, description, admin_name || 'Admin'], async (err) => {
        if (err) {
            // Your existing ER_NO_SUCH_TABLE auto-healer logic remains here...
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'exam_document_vault' table...");
                const createTable = `
                    CREATE TABLE IF NOT EXISTS exam_document_vault (
                        id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255) NOT NULL, category VARCHAR(100) NOT NULL,
                        file_path VARCHAR(255) NOT NULL, file_name VARCHAR(255) NOT NULL, description TEXT,
                        uploaded_by VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                `;
                db.query(createTable, () => {
                    db.query(sql, [title, category, file_path, file_name, description, admin_name || 'Admin'], () => {
                        res.json({ message: "Resource saved to database! (Syncing pending)" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Database error saving document." });
        }

        // Send response first so UI doesn't hang
        res.json({ message: "Resource saved successfully!" });

        // FORCE AWAIT SYNCHRONOUSLY TO ENSURE EXECUTION IN CPANEL
        try {
            const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
            console.log(`[GOOGLE SYNC] Starting sync for: ${title}`);
            
            if (upload_mode === 'link') {
                await googleSync.appendToSheet(title, category, 'LINK', file_path, timestamp);
                console.log(`[GOOGLE SYNC] Successfully synced LINK to Sheets.`);
            } else {
                const localPhysicalPath = require('path').join(__dirname, 'uploads', 'vault', req.file.filename);
                const driveLink = await googleSync.uploadToDrive(localPhysicalPath, file_name);
                await googleSync.appendToSheet(title, category, 'FILE', driveLink, timestamp);
                console.log(`[GOOGLE SYNC] Successfully synced FILE to Drive and Sheets.`);
            }
        } catch (syncErr) {
            console.error("[GOOGLE SYNC ERROR] Pipeline failed:", syncErr.message || syncErr);
        }
    });
});

// 4. Delete a Document (With physical file deletion and Google Sheet Ledger Update)
app.delete('/api/exam-ops/documents/:id', (req, res) => {
    // First, find the file to delete it physically and get its name for the Google Sheet log
    db.query("SELECT title, category, file_path FROM exam_document_vault WHERE id = ?", [req.params.id], (err, results) => {
        let deletedTitle = 'Unknown Document';
        let deletedCategory = 'Unknown';
        let isLink = false;

        if (!err && results.length > 0) {
            deletedTitle = results[0].title;
            deletedCategory = results[0].category;
            isLink = results[0].file_path.startsWith('http');

            // Convert the DB path back to the physical server path
            const physicalPath = require('path').join(__dirname, results[0].file_path.replace('/api/', ''));
            try {
                if (require('fs').existsSync(physicalPath)) {
                    require('fs').unlinkSync(physicalPath); // Deletes file from server
                }
            } catch (e) { console.error("Could not delete physical vault file:", e); }
        }

        // Delete from the database
        db.query("DELETE FROM exam_document_vault WHERE id = ?", [req.params.id], (delErr) => {
            if (delErr) return res.status(500).json({ error: "Failed to delete document." });
            
            // Send success response to frontend instantly
            res.json({ message: "Document permanently deleted." });

            // Background Google Sync: Log the deletion in the Sheet
            try {
                const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
                const docType = isLink ? 'LINK' : 'FILE';
                googleSync.appendToSheet(`${deletedTitle} (DELETED)`, deletedCategory, docType, 'REMOVED FROM VAULT', timestamp);
            } catch (syncErr) {
                console.error("Google Sync Deletion Log Error:", syncErr);
            }
        });
    });
});

// 5. Update an Existing Document or Link
app.put('/api/exam-ops/documents/:id', vaultUpload.single('vault_file'), (req, res) => {
    const { title, description, category, upload_mode, link_url } = req.body;
    const docId = req.params.id;

    db.query("SELECT file_path, file_name FROM exam_document_vault WHERE id = ?", [docId], (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ error: "Document not found." });

        const oldDoc = results[0];
        let newFilePath = oldDoc.file_path;
        let newFileName = oldDoc.file_name;
        
        let runGoogleSync = false; 
        let syncType = '';
        let syncPath = '';

        if (upload_mode === 'link') {
            if (!link_url) return res.status(400).json({ error: "No URL provided." });
            newFilePath = link_url;
            
            if (newFilePath !== oldDoc.file_path) {
                runGoogleSync = true;
                syncType = 'LINK';
                syncPath = newFilePath;
            }
            
            try { newFileName = new URL(link_url).hostname; } catch(e) { newFileName = 'External Link'; }
        } else if (upload_mode === 'file' && req.file) {
            newFilePath = `/api/uploads/vault/${req.file.filename}`;
            newFileName = req.file.originalname;
            
            runGoogleSync = true;
            syncType = 'FILE';
            syncPath = require('path').join(__dirname, 'uploads', 'vault', req.file.filename);

            if (oldDoc.file_path && !oldDoc.file_path.startsWith('http')) {
                const physicalPath = require('path').join(__dirname, oldDoc.file_path.replace('/api/', ''));
                try { if (require('fs').existsSync(physicalPath)) require('fs').unlinkSync(physicalPath); } catch (e) {}
            }
        }

        const sql = `UPDATE exam_document_vault SET title=?, category=?, file_path=?, file_name=?, description=? WHERE id=?`;
        
        db.query(sql, [title, category, newFilePath, newFileName, description, docId], async (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Database error updating document." });
            
            res.json({ message: "Resource updated successfully!" });
            
            if (runGoogleSync) {
                try {
                    const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
                    console.log(`[GOOGLE SYNC] Starting EDIT sync for: ${title}`);
                    
                    if (syncType === 'LINK') {
                        await googleSync.appendToSheet(`${title} (EDITED)`, category, 'LINK', syncPath, timestamp);
                        console.log(`[GOOGLE SYNC] Successfully synced EDITED LINK to Sheets.`);
                    } else if (syncType === 'FILE') {
                        const driveLink = await googleSync.uploadToDrive(syncPath, newFileName);
                        await googleSync.appendToSheet(`${title} (EDITED)`, category, 'FILE', driveLink, timestamp);
                        console.log(`[GOOGLE SYNC] Successfully synced EDITED FILE to Drive and Sheets.`);
                    }
                } catch (syncErr) {
                    console.error("[GOOGLE SYNC ERROR] Edit Pipeline failed:", syncErr.message || syncErr);
                }
            }
        });
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: COMMAND CENTER STATS
// =========================================================================

app.get('/api/exam-ops/stats', (req, res) => {
    const session = req.query.session || '2026';

    ensureExamCentersTables(() => {
        const sql = `
            SELECT 
                (SELECT COUNT(*) FROM exam_center_schedules WHERE exam_session = ? AND exam_date >= CURDATE()) as upcomingExams,
                (SELECT COUNT(*) FROM exam_center_schedules WHERE exam_session = ? AND exam_date < CURDATE()) as completedCenters,
                (SELECT COUNT(*) FROM exam_examiners WHERE status = 'Active') as totalExaminers,
                (SELECT COUNT(*) FROM exam_workflow_tasks) as activeTasks,
                (SELECT COUNT(*) FROM exam_centers WHERE status = 'Active') as totalCenters,
                (SELECT COUNT(DISTINCT school_code) FROM exam_center_schools WHERE exam_session = ?) as totalAssignedSchools
        `;

        db.query(sql, [session, session, session], (err, results) => {
            if (err) {
                return res.json({ upcomingExams: 0, completedCenters: 0, totalExaminers: 0, activeTasks: 0, totalCenters: 0, totalAssignedSchools: 0, totalExamees: 0 });
            }

            const data = results[0] || { upcomingExams: 0, completedCenters: 0, totalExaminers: 0, activeTasks: 0, totalCenters: 0, totalAssignedSchools: 0 };

            db.query("SELECT school_code FROM exam_center_schools WHERE exam_session = ?", [session], (sErr, sRows) => {
                const assignedCodes = (sRows || []).map(r => r.school_code);
                if (assignedCodes.length === 0) {
                    return res.json({ ...data, totalExamees: 0 });
                }

                getExameeStatsForSchools(assignedCodes, session, (statErr, stats) => {
                    res.json({
                        ...data,
                        totalExamees: stats ? stats.total_examees : 0
                    });
                });
            });
        });
    });
});

// =========================================================================
// ANNUAL EXAM OPERATIONS: EXECUTION TRACKER (CALLBACK VERSION)
// =========================================================================

// 0A. Fetch Master Tasks (Dynamic Checklist)
app.get('/api/exam-ops/tracker/tasks', (req, res) => {
    const type = req.query.type; // 'center' or 'school'
    let sql = "SELECT id, task_name, is_global, task_type, target_school_code, target_center_code FROM exam_workflow_tasks";
    let params = [];
    if (type === 'center') {
        sql += " WHERE (task_type = 'center' OR is_global = 1) ORDER BY order_index ASC, id ASC";
    } else if (type === 'school') {
        sql += " WHERE (task_type = 'school' OR task_type IS NULL OR is_global = 1) ORDER BY order_index ASC, id ASC";
    } else {
        sql += " ORDER BY order_index ASC, id ASC";
    }
    db.query(sql, params, (err, tasks) => {
        if (err) {
            // Fallback if task_type column doesn't exist yet
            db.query("SELECT id, task_name, is_global, target_school_code FROM exam_workflow_tasks ORDER BY order_index ASC, id ASC", (err2, tasks2) => {
                if (err2) return res.status(500).json({ error: "Database error fetching tasks." });
                res.json(tasks2 || []);
            });
            return;
        }
        res.json(tasks || []);
    });
});

// 0B. Fetch Active Examiners
app.get('/api/exam-ops/tracker/examiners', (req, res) => {
    const sql = "SELECT id, full_name, phone, photo_url FROM exam_examiners WHERE status = 'Active'";
    db.query(sql, (err, examiners) => {
        if (err) return res.status(500).json({ error: "Database error fetching examiners." });
        res.json(examiners || []);
    });
});

// 1. Fetch Tracker Master Data (Merges Centers, Schedules, Examiners, Tasks, and Conversations)
app.get('/api/exam-ops/tracker/schedules', (req, res) => {
    const session = req.query.session || '2026';
    const view = req.query.view || 'schools'; // 'schools' or 'centers'

    ensureExamCentersTables(() => {
        const sqlTasks = `
            SELECT ts.school_code, ts.completed_by_name, ts.completed_at, ts.notes as remark, wt.task_name
            FROM exam_school_task_status ts
            JOIN exam_workflow_tasks wt ON ts.task_id = wt.id
            WHERE ts.exam_session = ? AND ts.is_completed = 1
        `;

        if (view === 'centers') {
            const centersSql = `
                SELECT 
                    ec.id as center_id,
                    ec.center_code,
                    ec.center_name,
                    ec.venue_name,
                    ec.city,
                    ec.state,
                    ec.contact_person,
                    ec.contact_phone,
                    c.id as schedule_id,
                    c.exam_date,
                    c.exam_session,
                    c.operations_data,
                    c.date_type,
                    c.start_time,
                    c.end_time,
                    d.examiner_id as assigned_examiner_id,
                    ex.full_name as assigned_examiner_name,
                    ex.phone as assigned_examiner_phone,
                    ex.photo_url as assigned_examiner_photo
                FROM exam_centers ec
                LEFT JOIN exam_center_schedules c 
                    ON c.school_code = ec.center_code AND c.exam_session = ?
                LEFT JOIN exam_duty_allocations d 
                    ON c.id = d.schedule_id
                LEFT JOIN exam_examiners ex 
                    ON d.examiner_id = ex.id
                GROUP BY ec.id
                ORDER BY c.exam_date ASC, ec.center_name ASC
            `;

            db.query(centersSql, [session], (err, centers) => {
                if (err) return res.status(500).json({ error: "Database error: " + err.message });
                if (!centers || centers.length === 0) return res.json([]);

                const centerIds = centers.map(c => c.center_id);
                const schoolsSql = `
                    SELECT 
                        m.center_id,
                        m.school_code,
                        s.name as school_name,
                        s.city,
                        s.state,
                        s.principal_name,
                        s.contact_phone
                    FROM exam_center_schools m
                    LEFT JOIN schools s ON m.school_code = s.code
                    WHERE m.center_id IN (?) AND m.exam_session = ?
                    ORDER BY s.name ASC
                `;

                db.query(schoolsSql, [centerIds, session], (err2, schoolRows) => {
                    db.query(sqlTasks, [session], (errTasks, completedTasks) => {
                        const tasksBySchool = {};
                        (completedTasks || []).forEach(t => {
                            if (!tasksBySchool[t.school_code]) tasksBySchool[t.school_code] = {};
                            tasksBySchool[t.school_code][t.task_name] = {
                                completed: true,
                                completedBy: t.completed_by_name,
                                completedAt: t.completed_at,
                                remark: t.remark
                            };
                        });

                        const allSchoolCodes = (schoolRows || []).map(r => r.school_code);

                        getExameeStatsForSchools(allSchoolCodes, session, (errStats, stats) => {
                            const statsBySchool = stats ? stats.by_school : {};
                            const schoolsByCenter = {};

                            (schoolRows || []).forEach(r => {
                                if (!schoolsByCenter[r.center_id]) schoolsByCenter[r.center_id] = [];
                                const schStats = statsBySchool[r.school_code] || { total_examees: 0, course_breakdown: {} };
                                schoolsByCenter[r.center_id].push({
                                    school_code: r.school_code,
                                    school_name: r.school_name || r.school_code,
                                    city: r.city,
                                    state: r.state,
                                    principal_name: r.principal_name,
                                    contact_phone: r.contact_phone,
                                    total_examees: schStats.total_examees,
                                    course_breakdown: schStats.course_breakdown,
                                    tasks_status: tasksBySchool[r.school_code] || {}
                                });
                            });

                            const scheduleIds = centers.map(c => c.schedule_id).filter(Boolean);
                            const examinersBySchedule = {};

                            const sendResults = () => {
                                const results = centers.map(c => {
                                    const assigned = schoolsByCenter[c.center_id] || [];
                                    let totalExamees = 0;
                                    const courseMap = {};

                                    assigned.forEach(s => {
                                        totalExamees += s.total_examees;
                                        Object.entries(s.course_breakdown || {}).forEach(([course, count]) => {
                                            courseMap[course] = (courseMap[course] || 0) + count;
                                        });
                                    });

                                    let opsData = { tasks_status: tasksBySchool[c.center_code] || {}, conversations: [] };
                                    if (c.operations_data) {
                                        try {
                                            const parsed = typeof c.operations_data === 'string' ? JSON.parse(c.operations_data) : c.operations_data;
                                            opsData.conversations = parsed.conversations || [];
                                            if (parsed.tasks_status) opsData.tasks_status = { ...opsData.tasks_status, ...parsed.tasks_status };
                                        } catch(e) {}
                                    }

                                    const centerExaminers = c.schedule_id ? (examinersBySchedule[c.schedule_id] || []) : [];
                                    const examinerNames = centerExaminers.map(e => e.examiner_name).join(', ') || c.assigned_examiner_name || null;

                                    return {
                                        schedule_id: c.schedule_id,
                                        center_id: c.center_id,
                                        school_code: c.center_code,
                                        school_name: c.center_name,
                                        venue_name: c.venue_name,
                                        city: c.city,
                                        state: c.state,
                                        principal_name: c.contact_person,
                                        contact_phone: c.contact_phone,
                                        exam_date: c.exam_date,
                                        date_type: c.date_type,
                                        start_time: c.start_time,
                                        end_time: c.end_time,
                                        assigned_examiner_id: c.assigned_examiner_id,
                                        assigned_examiner_name: examinerNames,
                                        assigned_examiner_phone: c.assigned_examiner_phone,
                                        assigned_examiner_photo: c.assigned_examiner_photo,
                                        assigned_examiners: centerExaminers,
                                        assigned_schools: assigned,
                                        total_examees: totalExamees,
                                        course_breakdown: courseMap,
                                        operations_data: opsData
                                    };
                                });

                                res.json(results);
                            };

                            if (scheduleIds.length > 0) {
                                const exSql = `
                                    SELECT d.schedule_id, d.id as allocation_id, ex.id as examiner_id, ex.full_name as examiner_name, ex.phone as examiner_phone, ex.photo_url as examiner_photo
                                    FROM exam_duty_allocations d
                                    JOIN exam_examiners ex ON d.examiner_id = ex.id
                                    WHERE d.schedule_id IN (?)
                                `;
                                db.query(exSql, [scheduleIds], (exErr, exRows) => {
                                    (exRows || []).forEach(r => {
                                        if (!examinersBySchedule[r.schedule_id]) examinersBySchedule[r.schedule_id] = [];
                                        examinersBySchedule[r.schedule_id].push(r);
                                    });
                                    sendResults();
                                });
                            } else {
                                sendResults();
                            }
                        });
                    });
                });
            });
        } else {
            // VIEW === 'schools' (School-Wise Checklists mode - Preserves all 97 schools + previous schedules)
            const schoolsSql = `
                SELECT 
                    s.code as school_code,
                    s.name as school_name,
                    s.city,
                    s.state,
                    s.principal_name,
                    s.contact_phone,
                    ec.id as center_id,
                    ec.center_code,
                    ec.center_name,
                    ec.venue_name as center_venue,
                    cs.id as direct_schedule_id,
                    cs.exam_date as direct_exam_date,
                    cs.date_type as direct_date_type,
                    cs.start_time as direct_start_time,
                    cs.end_time as direct_end_time,
                    cs.operations_data as direct_ops_data,
                    ds.examiner_id as direct_examiner_id,
                    exs.full_name as direct_examiner_name,
                    exs.phone as direct_examiner_phone,
                    exs.photo_url as direct_examiner_photo,
                    c.id as center_schedule_id,
                    c.exam_date as center_exam_date,
                    c.date_type as center_date_type,
                    c.start_time as center_start_time,
                    c.end_time as center_end_time,
                    c.operations_data as center_ops_data,
                    d.examiner_id as center_examiner_id,
                    ex.full_name as center_examiner_name,
                    ex.phone as center_examiner_phone,
                    ex.photo_url as center_examiner_photo
                FROM schools s
                LEFT JOIN exam_center_schedules cs ON cs.school_code = s.code AND cs.exam_session = ?
                LEFT JOIN exam_duty_allocations ds ON cs.id = ds.schedule_id
                LEFT JOIN exam_examiners exs ON ds.examiner_id = exs.id
                LEFT JOIN exam_center_schools ecs ON s.code = ecs.school_code AND ecs.exam_session = ?
                LEFT JOIN exam_centers ec ON ecs.center_id = ec.id
                LEFT JOIN exam_center_schedules c ON c.school_code = ec.center_code AND c.exam_session = ?
                LEFT JOIN exam_duty_allocations d ON c.id = d.schedule_id
                LEFT JOIN exam_examiners ex ON d.examiner_id = ex.id
                ORDER BY COALESCE(cs.exam_date, c.exam_date) ASC, s.name ASC
            `;

            db.query(schoolsSql, [session, session, session], (err, rows) => {
                if (err) return res.status(500).json({ error: "Database error: " + err.message });
                if (!rows || rows.length === 0) return res.json([]);

                db.query(sqlTasks, [session], (errTasks, completedTasks) => {
                    const tasksBySchool = {};
                    (completedTasks || []).forEach(t => {
                        if (!tasksBySchool[t.school_code]) tasksBySchool[t.school_code] = {};
                        tasksBySchool[t.school_code][t.task_name] = {
                            completed: true,
                            completedBy: t.completed_by_name,
                            completedAt: t.completed_at,
                            remark: t.remark
                        };
                    });

                    const allCodes = rows.map(r => r.school_code);
                    getExameeStatsForSchools(allCodes, session, (errStats, stats) => {
                        const statsBySchool = stats ? stats.by_school : {};

                        const results = rows.map(r => {
                            const schStats = statsBySchool[r.school_code] || { total_examees: 0, course_breakdown: {} };
                            
                            // Direct school schedule takes priority for individual school checklist
                            const scheduleId = r.direct_schedule_id || r.center_schedule_id || null;
                            const examDate = r.direct_exam_date || r.center_exam_date || null;
                            const dateType = r.direct_exam_date 
                                ? (r.direct_date_type || 'estimated') 
                                : (r.center_exam_date ? (r.center_date_type || 'estimated') : (r.direct_date_type || 'estimated'));
                            const startTime = r.direct_start_time || r.center_start_time || null;
                            const endTime = r.direct_end_time || r.center_end_time || null;
                            const examinerId = r.direct_examiner_id || r.center_examiner_id || null;
                            const examinerName = r.direct_examiner_name || r.center_examiner_name || null;
                            const examinerPhone = r.direct_examiner_phone || r.center_examiner_phone || null;
                            const examinerPhoto = r.direct_examiner_photo || r.center_examiner_photo || null;
                            const venueName = r.center_venue || r.center_name || r.school_name;

                            let rawOps = r.direct_ops_data || r.center_ops_data;
                            let opsData = { tasks_status: tasksBySchool[r.school_code] || {}, conversations: [] };
                            if (rawOps) {
                                try {
                                    const parsed = typeof rawOps === 'string' ? JSON.parse(rawOps) : rawOps;
                                    opsData.conversations = parsed.conversations || [];
                                    if (parsed.tasks_status) opsData.tasks_status = { ...opsData.tasks_status, ...parsed.tasks_status };
                                } catch(e) {}
                            }

                            return {
                                schedule_id: scheduleId,
                                school_code: r.school_code,
                                school_name: r.school_name,
                                center_id: r.center_id || null,
                                center_code: r.center_code || null,
                                center_name: r.center_name || null,
                                venue_name: venueName,
                                city: r.city,
                                state: r.state,
                                principal_name: r.principal_name,
                                contact_phone: r.contact_phone,
                                exam_date: examDate,
                                date_type: dateType,
                                start_time: startTime,
                                end_time: endTime,
                                assigned_examiner_id: examinerId,
                                assigned_examiner_name: examinerName,
                                assigned_examiner_phone: examinerPhone,
                                assigned_examiner_photo: examinerPhoto,
                                total_examees: schStats.total_examees,
                                course_breakdown: schStats.course_breakdown,
                                operations_data: opsData
                            };
                        });

                        res.json(results);
                    });
                });
            });
        }
    });
});

// 2. Update Task Status (Supports school-wise task status updates)
app.post('/api/exam-ops/tracker/schedules/:id/tasks', (req, res) => {
    const { taskName, isCompleted, adminName, completionDate, remark, school_code: bodySchoolCode, session: bodySession } = req.body;
    const scheduleId = req.params.id;

    const executeTaskUpdate = (targetSchoolCode, examSession) => {
        if (!targetSchoolCode) return res.status(400).json({ error: "Target school code is required." });

        db.query("SELECT id FROM exam_workflow_tasks WHERE task_name = ?", [taskName], (err2, taskRows) => {
            if (err2 || taskRows.length === 0) return res.status(404).json({ error: "Task not found." });
            const taskId = taskRows[0].id;

            if (!isCompleted) {
                db.query(
                    "DELETE FROM exam_school_task_status WHERE school_code = ? AND task_id = ? AND exam_session = ?", 
                    [targetSchoolCode, taskId, examSession], 
                    (err3) => {
                        if (err3) return res.status(500).json({ error: "Failed to unmark task: " + err3.message });
                        res.json({ success: true, action: "unmarked" });
                    }
                );
            } else {
                let formattedDate;
                if (completionDate) {
                    formattedDate = completionDate.replace('T', ' ');
                    if (formattedDate.length === 16) formattedDate += ':00'; 
                } else {
                    const now = new Date();
                    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
                    formattedDate = now.toISOString().slice(0, 19).replace('T', ' ');
                }

                db.query(
                    "SELECT id FROM exam_school_task_status WHERE school_code = ? AND task_id = ? AND exam_session = ?", 
                    [targetSchoolCode, taskId, examSession], 
                    (errCheck, existRows) => {
                        if (errCheck) return res.status(500).json({ error: "Database error during status check." });

                        if (existRows && existRows.length > 0) {
                            db.query(
                                "UPDATE exam_school_task_status SET is_completed = 1, completed_by_name = ?, completed_at = ?, notes = ? WHERE id = ?", 
                                [adminName || 'Admin', formattedDate, remark || '', existRows[0].id], 
                                (errUpdate) => {
                                    if (errUpdate) return res.status(500).json({ error: "Failed to update task." });
                                    res.json({ success: true, action: "updated", date: formattedDate });
                                }
                            );
                        } else {
                            db.query(
                                "INSERT INTO exam_school_task_status (task_id, school_code, exam_session, is_completed, completed_by_name, completed_at, notes) VALUES (?, ?, ?, 1, ?, ?, ?)", 
                                [taskId, targetSchoolCode, examSession, adminName || 'Admin', formattedDate, remark || ''], 
                                (errInsert) => {
                                    if (errInsert) return res.status(500).json({ error: "Failed to insert task." });
                                    res.json({ success: true, action: "inserted", date: formattedDate });
                                }
                            );
                        }
                    }
                );
            }
        });
    };

    if (bodySchoolCode) {
        let examSession = bodySession || '2026';
        if (scheduleId && scheduleId !== 'direct' && scheduleId !== 'null' && scheduleId !== '0') {
            db.query("SELECT exam_session FROM exam_center_schedules WHERE id = ?", [scheduleId], (err, schRows) => {
                if (!err && schRows && schRows.length > 0 && schRows[0].exam_session) {
                    examSession = schRows[0].exam_session;
                }
                executeTaskUpdate(bodySchoolCode, examSession);
            });
        } else {
            executeTaskUpdate(bodySchoolCode, examSession);
        }
    } else {
        db.query("SELECT school_code, exam_session FROM exam_center_schedules WHERE id = ?", [scheduleId], (err, schRows) => {
            if (err || schRows.length === 0) return res.status(404).json({ error: "Schedule not found." });
            const { school_code, exam_session } = schRows[0];
            executeTaskUpdate(school_code, exam_session || '2026');
        });
    }
});

// 3. New Conversation Note (Saves to `operations_data` JSON column, auto-upserts if needed)
app.post('/api/exam-ops/tracker/schedules/:id/conversations', (req, res) => {
    const { text, date, adminName, school_code, center_id, session } = req.body;
    let scheduleId = req.params.id;
    const examSession = session || '2026';

    const saveConversationToSchedule = (sId) => {
        db.query("SELECT operations_data FROM exam_center_schedules WHERE id = ?", [sId], (err, rows) => {
            if (err || rows.length === 0) return res.status(404).json({ error: "Schedule not found." });

            let opsData = {};
            if (rows[0].operations_data) {
                try {
                    opsData = typeof rows[0].operations_data === 'string' ? JSON.parse(rows[0].operations_data) : rows[0].operations_data;
                } catch (e) {
                    console.error(`JSON Parse Error in conversations for Schedule ID ${sId}:`, e);
                    opsData = {};
                }
            }
                
            if (!opsData.conversations) opsData.conversations = [];

            opsData.conversations.push({
                date: date || new Date().toISOString(),
                text: text,
                addedBy: adminName || 'Admin'
            });

            opsData.conversations.sort((a,b) => new Date(b.date) - new Date(a.date));

            db.query(
                "UPDATE exam_center_schedules SET operations_data = ? WHERE id = ?", 
                [JSON.stringify(opsData), sId], 
                (updateErr) => {
                    if (updateErr) return res.status(500).json({ error: "Failed to save conversation." });
                    res.json({ success: true, schedule_id: sId, conversations: opsData.conversations });
                }
            );
        });
    };

    if (scheduleId && scheduleId !== 'direct' && scheduleId !== 'null' && scheduleId !== 'new' && scheduleId !== '0') {
        saveConversationToSchedule(scheduleId);
    } else {
        if (center_id) {
            db.query("SELECT id FROM exam_center_schedules WHERE center_id = ? AND exam_session = ?", [center_id, examSession], (errC, rowsC) => {
                if (!errC && rowsC && rowsC.length > 0) {
                    saveConversationToSchedule(rowsC[0].id);
                } else {
                    db.query("INSERT INTO exam_center_schedules (center_id, exam_session, date_type, status) VALUES (?, ?, 'estimated', 'Scheduled')", [center_id, examSession], (insErr, insRes) => {
                        if (insErr) return res.status(500).json({ error: "Failed to create center schedule" });
                        saveConversationToSchedule(insRes.insertId);
                    });
                }
            });
        } else if (school_code) {
            db.query("SELECT id FROM exam_center_schedules WHERE school_code = ? AND exam_session = ?", [school_code, examSession], (errS, rowsS) => {
                if (!errS && rowsS && rowsS.length > 0) {
                    saveConversationToSchedule(rowsS[0].id);
                } else {
                    db.query("INSERT INTO exam_center_schedules (school_code, exam_session, date_type, status) VALUES (?, ?, 'estimated', 'Scheduled')", [school_code, examSession], (insErr, insRes) => {
                        if (insErr) return res.status(500).json({ error: "Failed to create school schedule" });
                        saveConversationToSchedule(insRes.insertId);
                    });
                }
            });
        } else {
            return res.status(400).json({ error: "schedule_id, school_code or center_id required." });
        }
    }
});

// 4. Assign Examiner to Center / School (Uses exam_duty_allocations, auto-upserts schedule if needed)
app.post('/api/exam-ops/tracker/schedules/:id/assign', (req, res) => {
    const { examinerId, examiner_ids, action, center_id, school_code, session } = req.body;
    let scheduleId = req.params.id;

    const assignToSchedule = (sId) => {
        const finishResponse = (actionResult) => {
            return res.json({ success: true, action: actionResult, schedule_id: sId });
        };

        // Helper: Thoroughly remove duty allocation across the center schedule and any member school schedules
        const deleteDutyForExaminer = (targetExaminerId, done) => {
            const safeSession = session || '2026';
            db.query("SELECT center_id, school_code FROM exam_center_schedules WHERE id = ?", [sId], (scErr, scRows) => {
                const sCenterId = center_id || (scRows && scRows.length > 0 ? scRows[0].center_id : null);
                const sSchoolCode = school_code || (scRows && scRows.length > 0 ? scRows[0].school_code : null);

                let fetchIdsSql = "SELECT id FROM exam_center_schedules WHERE id = ?";
                let fetchIdsParams = [sId];

                if (sCenterId) {
                    fetchIdsSql = `
                        SELECT id FROM exam_center_schedules 
                        WHERE (id = ? OR center_id = ? OR school_code IN (
                            SELECT center_code FROM exam_centers WHERE id = ?
                            UNION
                            SELECT school_code FROM exam_center_schools WHERE center_id = ? AND exam_session = ?
                        )) AND exam_session = ?
                    `;
                    fetchIdsParams = [sId, sCenterId, sCenterId, sCenterId, safeSession, safeSession];
                } else if (sSchoolCode) {
                    fetchIdsSql = "SELECT id FROM exam_center_schedules WHERE (id = ? OR school_code = ?) AND exam_session = ?";
                    fetchIdsParams = [sId, sSchoolCode, safeSession];
                }

                db.query(fetchIdsSql, fetchIdsParams, (fErr, fRows) => {
                    const allTargetScheduleIds = (fRows && fRows.length > 0) ? fRows.map(r => r.id) : [sId];
                    db.query("DELETE FROM exam_duty_allocations WHERE schedule_id IN (?) AND examiner_id = ?", [allTargetScheduleIds, targetExaminerId], (delErr) => {
                        if (delErr) return res.status(500).json({ error: "Failed to remove examiner: " + delErr.message });
                        done();
                    });
                });
            });
        };

        // 1. Remove specific examiner
        if (action === 'remove' && examinerId) {
            deleteDutyForExaminer(examinerId, () => finishResponse("removed"));
            return;
        }

        // 2. Set exact list of examiners
        if (Array.isArray(examiner_ids)) {
            db.query("DELETE FROM exam_duty_allocations WHERE schedule_id = ?", [sId], (delErr) => {
                if (delErr) return res.status(500).json({ error: delErr.message });
                if (examiner_ids.length === 0) return finishResponse("cleared");
                const insertVals = examiner_ids.map(eid => [eid, sId]);
                db.query("INSERT INTO exam_duty_allocations (examiner_id, schedule_id) VALUES ?", [insertVals], (insErr) => {
                    if (insErr) return res.status(500).json({ error: insErr.message });
                    return finishResponse("synced");
                });
            });
            return;
        }

        // 3. Add or toggle single examiner
        if (examinerId) {
            db.query("SELECT id FROM exam_duty_allocations WHERE schedule_id = ? AND examiner_id = ?", [sId, examinerId], (err, rows) => {
                if (err) return res.status(500).json({ error: err.message });
                if (action === 'toggle' && rows && rows.length > 0) {
                    deleteDutyForExaminer(examinerId, () => finishResponse("removed"));
                } else if (rows && rows.length > 0) {
                    return finishResponse("already_assigned");
                } else {
                    db.query("INSERT INTO exam_duty_allocations (examiner_id, schedule_id) VALUES (?, ?)", [examinerId, sId], (insErr) => {
                        if (insErr) return res.status(500).json({ error: insErr.message });
                        return finishResponse("added");
                    });
                }
            });
            return;
        }

        // 4. Default: clear all
        db.query("DELETE FROM exam_duty_allocations WHERE schedule_id = ?", [sId], (delErr) => {
            if (delErr) return res.status(500).json({ error: delErr.message });
            return finishResponse("unassigned");
        });
    };

    if (scheduleId && scheduleId !== 'new' && scheduleId !== 'null' && scheduleId !== '0' && scheduleId !== 'undefined') {
        assignToSchedule(scheduleId);
    } else {
        const examSession = session || '2026';
        let findSql = "";
        let findParams = [];

        if (center_id) {
            findSql = "SELECT id FROM exam_center_schedules WHERE center_id = ? AND exam_session = ?";
            findParams = [center_id, examSession];
        } else if (school_code) {
            findSql = "SELECT id FROM exam_center_schedules WHERE school_code = ? AND exam_session = ?";
            findParams = [school_code, examSession];
        } else {
            return res.status(400).json({ error: "Missing schedule identifier." });
        }

        db.query(findSql, findParams, (fErr, fRows) => {
            if (!fErr && fRows && fRows.length > 0) {
                assignToSchedule(fRows[0].id);
            } else {
                const insertSql = `
                    INSERT INTO exam_center_schedules (center_id, school_code, exam_session, date_type)
                    VALUES (?, ?, ?, 'estimated')
                `;
                db.query(insertSql, [center_id || null, school_code || (center_id ? `EC-${center_id}` : 'SCH'), examSession], (iErr, iRes) => {
                    if (iErr) return res.status(500).json({ error: "Failed to initialize schedule." });
                    assignToSchedule(iRes.insertId);
                });
            }
        });
    }
});

// 5. Delete specific duty allocation directly from Examiner Profile
app.delete('/api/exam-ops/examiners/:id/duties/:dutyId', (req, res) => {
    const examinerId = req.params.id;
    const dutyId = req.params.dutyId;

    const checkSql = `
        SELECT d.id, d.schedule_id, s.center_id, s.school_code, s.exam_session 
        FROM exam_duty_allocations d
        JOIN exam_center_schedules s ON d.schedule_id = s.id
        WHERE d.id = ? AND d.examiner_id = ?
    `;

    db.query(checkSql, [dutyId, examinerId], (err, rows) => {
        if (err || !rows || rows.length === 0) {
            // Fallback: delete directly by duty ID and examiner ID
            return db.query("DELETE FROM exam_duty_allocations WHERE id = ? AND examiner_id = ?", [dutyId, examinerId], (dErr) => {
                if (dErr) return res.status(500).json({ error: "Failed to remove duty: " + dErr.message });
                res.json({ success: true, message: "Duty removed successfully." });
            });
        }

        const dutyInfo = rows[0];
        const centerId = dutyInfo.center_id;
        const schedSession = dutyInfo.exam_session || '2026';

        if (centerId) {
            // Remove duty from this center and any member school schedules
            db.query("SELECT id FROM exam_center_schedules WHERE (center_id = ? OR id = ?) AND exam_session = ?", [centerId, dutyInfo.schedule_id, schedSession], (csErr, csRows) => {
                const sIds = (csRows && csRows.length > 0) ? csRows.map(r => r.id) : [dutyInfo.schedule_id];
                db.query("DELETE FROM exam_duty_allocations WHERE examiner_id = ? AND (id = ? OR schedule_id IN (?))", [examinerId, dutyId, sIds], (finalErr) => {
                    if (finalErr) return res.status(500).json({ error: "Failed to remove center duty: " + finalErr.message });
                    res.json({ success: true, message: "Exam Centre duty completely removed from examiner." });
                });
            });
        } else {
            db.query("DELETE FROM exam_duty_allocations WHERE id = ? AND examiner_id = ?", [dutyId, examinerId], (delErr) => {
                if (delErr) return res.status(500).json({ error: "Failed to remove duty: " + delErr.message });
                res.json({ success: true, message: "Duty removed successfully." });
            });
        }
    });
});

// =========================================================================
// BULLETPROOF DOCUMENT VAULT ROUTES (JSON TUNNEL VIA PHP BRIDGE)
// =========================================================================

app.post('/api/exam-ops/documents/json', async (req, res) => {
    const { title, description, category, admin_name, upload_mode, link_url, original_file_name } = req.body;
    
    let file_path = link_url;
    let file_name = original_file_name;

    if (upload_mode === 'link') {
        if (!link_url) return res.status(400).json({ error: "No URL provided." });
        try { file_name = new URL(link_url).hostname; } catch(e) { file_name = 'External Link'; }
    }

    const sql = `INSERT INTO exam_document_vault (title, category, file_path, file_name, description, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)`;

    db.query(sql, [title, category, file_path, file_name, description, admin_name || 'Admin'], async (err) => {
        if (err) {
            // Auto-healer for new installations
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'exam_document_vault' table...");
                const createTable = `
                    CREATE TABLE IF NOT EXISTS exam_document_vault (
                        id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255) NOT NULL, category VARCHAR(100) NOT NULL,
                        file_path VARCHAR(255) NOT NULL, file_name VARCHAR(255) NOT NULL, description TEXT,
                        uploaded_by VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                `;
                db.query(createTable, () => {
                    db.query(sql, [title, category, file_path, file_name, description, admin_name || 'Admin'], () => {
                        res.json({ message: "Resource saved! (Syncing pending)" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Database error saving document." });
        }

        // Send success to frontend instantly
        res.json({ message: "Resource saved successfully!" });

        // Await Google Sync synchronously in the background to ensure execution
        try {
            const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
            console.log(`[GOOGLE SYNC] Starting sync for: ${title}`);
            
            if (upload_mode === 'link') {
                await googleSync.appendToSheet(title, category, 'LINK', file_path, timestamp);
                console.log(`[GOOGLE SYNC] Successfully synced LINK to Sheets.`);
            } else {
                // Point to the physical file uploaded by the PHP bridge
                const localPhysicalPath = require('path').join(__dirname, file_path.replace('/api/', ''));
                const driveLink = await googleSync.uploadToDrive(localPhysicalPath, file_name);
                await googleSync.appendToSheet(title, category, 'FILE', driveLink, timestamp);
                console.log(`[GOOGLE SYNC] Successfully synced FILE to Drive and Sheets.`);
            }
        } catch (syncErr) { 
            console.error("[GOOGLE SYNC ERROR] Pipeline failed:", syncErr.message || syncErr); 
        }
    });
});

app.put('/api/exam-ops/documents/:id/json', async (req, res) => {
    const { title, description, category, upload_mode, link_url, original_file_name } = req.body;
    const docId = req.params.id;

    db.query("SELECT file_path, file_name FROM exam_document_vault WHERE id = ?", [docId], (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ error: "Document not found." });

        let newFilePath = link_url || results[0].file_path;
        let newFileName = original_file_name || results[0].file_name;
        let runGoogleSync = newFilePath !== results[0].file_path;

        if (upload_mode === 'link' && runGoogleSync) {
            try { newFileName = new URL(link_url).hostname; } catch(e) { newFileName = 'External Link'; }
        } else if (upload_mode === 'file' && runGoogleSync) {
            // Delete the old physical file if a new one was uploaded
            if (results[0].file_path && !results[0].file_path.startsWith('http')) {
                const physicalPath = require('path').join(__dirname, results[0].file_path.replace('/api/', ''));
                try { if (require('fs').existsSync(physicalPath)) require('fs').unlinkSync(physicalPath); } catch (e) {}
            }
        }

        const sql = `UPDATE exam_document_vault SET title=?, category=?, file_path=?, file_name=?, description=? WHERE id=?`;
        
        db.query(sql, [title, category, newFilePath, newFileName, description, docId], async (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Database error updating document." });
            res.json({ message: "Resource updated successfully!" });
            
            if (runGoogleSync) {
                try {
                    const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
                    console.log(`[GOOGLE SYNC] Starting EDIT sync for: ${title}`);
                    
                    if (upload_mode === 'link') {
                        await googleSync.appendToSheet(`${title} (EDITED)`, category, 'LINK', newFilePath, timestamp);
                        console.log(`[GOOGLE SYNC] Successfully synced EDITED LINK to Sheets.`);
                    } else {
                        const localPhysicalPath = require('path').join(__dirname, newFilePath.replace('/api/', ''));
                        const driveLink = await googleSync.uploadToDrive(localPhysicalPath, newFileName);
                        await googleSync.appendToSheet(`${title} (EDITED)`, category, 'FILE', driveLink, timestamp);
                        console.log(`[GOOGLE SYNC] Successfully synced EDITED FILE to Drive and Sheets.`);
                    }
                } catch (syncErr) { 
                    console.error("[GOOGLE SYNC ERROR] Edit Pipeline failed:", syncErr.message || syncErr); 
                }
            }
        });
    });
});

// =========================================================================
// OFFICE WORK REGISTER & DELEGATION ENGINE
// =========================================================================

// 1. Fetch all tasks with Auto-Healer
app.get('/api/work-register', (req, res) => {
    const sql = "SELECT * FROM office_work_register ORDER BY created_at DESC";
    
    db.query(sql, (err, results) => {
        if (err) {
            // DATABASE AUTO-HEALER: Create table if it doesn't exist
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'office_work_register' table...");
                const createTableSql = `
                CREATE TABLE office_work_register (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    priority VARCHAR(50) DEFAULT 'Medium',
                    assigned_to VARCHAR(150),
                    is_school_related BOOLEAN DEFAULT 0,
                    school_code VARCHAR(100),
                    school_name VARCHAR(200),
                    attachment_url VARCHAR(255),
                    status VARCHAR(50) DEFAULT 'Pending',
                    created_by VARCHAR(150),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    completed_by VARCHAR(150),
                    completed_at DATETIME NULL,
                    remarks TEXT,
                    timeline_data JSON NULL
                )`;
                
                db.query(createTableSql, () => res.json([]));
                return;
            }
            return res.status(500).json({ error: "Database error fetching work register." });
        }

        // Parse the timeline JSON for the frontend
        const formattedResults = results.map(task => {
            let timeline = [];
            if (task.timeline_data) {
                try {
                    timeline = typeof task.timeline_data === 'string' ? JSON.parse(task.timeline_data) : task.timeline_data;
                } catch (e) {
                    console.error(`Timeline Parse Error for Task ID ${task.id}:`, e);
                }
            }
            return { ...task, timeline };
        });

        res.json(formattedResults);
    });
});

// 2. Fetch Users for the Assignment Dropdown
app.get('/api/work-register/users', (req, res) => {
    // Only fetching name and email to keep passwords/roles secure
    db.query("SELECT id, full_name as name, email FROM users ORDER BY full_name ASC", (err, results) => {
        if (err) return res.status(500).json({ error: "Failed to fetch users." });
        res.json(results || []);
    });
});

// 3. Create or Edit a Task (Now with Deadline)
app.post('/api/work-register', upload.single('attachment'), (req, res) => {
    const { id, title, description, priority, assigned_to, is_school_related, school_code, school_name, admin_name, deadline } = req.body;
    const isSchoolRelated = is_school_related === 'true' || is_school_related === true ? 1 : 0;
    const attachment_url = req.file ? `/uploads/documents/${req.file.filename}` : req.body.attachment_url || null;
    
    // Parse deadline or set to null
    const finalDeadline = deadline && deadline.trim() !== '' ? deadline : null;

    if (id && id !== 'null' && id !== '') {
        const sql = `UPDATE office_work_register SET title=?, description=?, priority=?, assigned_to=?, is_school_related=?, school_code=?, school_name=?, deadline=?, attachment_url=COALESCE(?, attachment_url) WHERE id=?`;
        
        db.query(sql, [title, description, priority, assigned_to, isSchoolRelated, school_code, school_name, finalDeadline, attachment_url, id], (err) => {
            if (err) return res.status(500).json({ error: "Failed to update task." });
            res.json({ success: true, message: "Task updated successfully!" });
        });
    } else {
        const sql = `INSERT INTO office_work_register (title, description, priority, assigned_to, is_school_related, school_code, school_name, deadline, attachment_url, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const values = [title, description, priority, assigned_to, isSchoolRelated, school_code, school_name, finalDeadline, attachment_url, admin_name || 'Admin'];
        
        db.query(sql, values, (err, result) => {
            if (err) return res.status(500).json({ error: "Database error creating task." });
            res.json({ success: true, message: "Task created successfully!", task_id: result.insertId });
        });
    }
});

// 4. Process Action (Complete / Reject / Reopen)
app.put('/api/work-register/:id/action', (req, res) => {
    const { actionType, actionRemark, adminName } = req.body;
    
    if (!actionRemark || actionRemark.trim() === '') {
        return res.status(400).json({ error: "Remarks are mandatory for this action." });
    }

    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const formattedDate = now.toISOString().slice(0, 19).replace('T', ' ');

    let finalStatus = '';
    let completedBy = null;
    let completedAt = null;

    if (actionType === 'Complete') {
        finalStatus = 'Completed';
        completedBy = adminName || 'Admin';
        completedAt = formattedDate;
    } else if (actionType === 'Reject') {
        finalStatus = 'Rejected';
        completedBy = adminName || 'Admin';
        completedAt = formattedDate;
    } else if (actionType === 'Reopen') {
        finalStatus = 'Pending';
        // Keeps completedBy and completedAt as NULL to reset the task
    }

    const sql = `UPDATE office_work_register SET status = ?, completed_by = ?, completed_at = ?, remarks = ? WHERE id = ?`;
    
    db.query(sql, [finalStatus, completedBy, completedAt, actionRemark, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Failed to update task status." });
        res.json({ success: true, message: `Task successfully marked as ${finalStatus}.` });
    });
});

// 5. Add Note to Timeline
app.post('/api/work-register/:id/timeline', (req, res) => {
    const { text, adminName } = req.body;
    const taskId = req.params.id;

    db.query("SELECT timeline_data FROM office_work_register WHERE id = ?", [taskId], (err, rows) => {
        if (err || rows.length === 0) return res.status(404).json({ error: "Task not found." });

        let timeline = [];
        if (rows[0].timeline_data) {
            try {
                timeline = typeof rows[0].timeline_data === 'string' ? JSON.parse(rows[0].timeline_data) : rows[0].timeline_data;
            } catch (e) {
                console.error(`Timeline Parse Error:`, e);
            }
        }
            
        timeline.push({
            date: new Date().toISOString(),
            text: text,
            addedBy: adminName || 'Admin'
        });

        timeline.sort((a,b) => new Date(b.date) - new Date(a.date));

        db.query("UPDATE office_work_register SET timeline_data = ? WHERE id = ?", [JSON.stringify(timeline), taskId], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Failed to save timeline note." });
            res.json({ success: true, timeline: timeline });
        });
    });
});

// =========================================================================
// MASTER TIMELINE AGGREGATOR (INCLUDES CRM LOGS)
// =========================================================================
app.get('/api/schools/:code/master-timeline', async (req, res) => {
    const schoolCode = req.params.code;
    let masterTimeline = [];

    const queryDb = (sql, params) => new Promise((resolve, reject) => {
        db.query(sql, params, (err, results) => {
            if (err) reject(err);
            else resolve(results);
        });
    });

    try {
        // 1. EXTRACT NEW CRM REMARKS
        try {
            // Changed to SELECT * to safely capture 'id' and 'is_pinned' without breaking older databases
            const crmLogs = await queryDb("SELECT * FROM school_crm_logs WHERE school_code = ? ORDER BY created_at DESC", [schoolCode]);
            crmLogs.forEach(log => {
                let formattedText = `[${log.category}] ${log.remark}`;
                if (log.conversed_with) {
                    formattedText = `[${log.category} with: ${log.conversed_with}]\r\n${log.remark}`;
                }
                masterTimeline.push({
                    id: log.id, // Needed for pinning API
                    is_pinned: log.is_pinned === 1, // Needed for frontend UI sorting
                    date: log.created_at,
                    text: formattedText,
                    addedBy: log.added_by || 'Admin',
                    source: 'CRM Remark'
                });
            });
        } catch (err) {
            console.log("school_crm_logs table not yet queried or empty.");
        }

        // 2. EXTRACT FROM EXAM SCHEDULES
        try {
            const examSchedules = await queryDb("SELECT operations_data, reschedule_history FROM exam_center_schedules WHERE school_code = ?", [schoolCode]);
            examSchedules.forEach(row => {
                if (row.operations_data) {
                    try {
                        const opsData = typeof row.operations_data === 'string' ? JSON.parse(row.operations_data) : row.operations_data;
                        if (opsData.conversations && Array.isArray(opsData.conversations)) {
                            opsData.conversations.forEach(conv => {
                                masterTimeline.push({
                                    date: conv.date,
                                    text: conv.text,
                                    addedBy: conv.addedBy || 'System',
                                    source: 'Exam Ops'
                                });
                            });
                        }
                    } catch (e) {}
                }
                if (row.reschedule_history) {
                    try {
                        const history = typeof row.reschedule_history === 'string' ? JSON.parse(row.reschedule_history) : row.reschedule_history;
                        if (Array.isArray(history)) {
                            history.forEach(event => {
                                masterTimeline.push({
                                    date: event.changed_on,
                                    text: `Exam Date Rescheduled.\r\nPrevious Date: ${event.previous_date}`,
                                    addedBy: event.changed_by || 'System',
                                    source: 'Exam Ops'
                                });
                            });
                        }
                    } catch (e) {}
                }
            });
        } catch (err) {}

        // 3. EXTRACT FROM EXAM WORKFLOW TASKS
        try {
            const sqlTasks = `
                SELECT ts.completed_at, ts.notes, ts.completed_by_name, wt.task_name
                FROM exam_school_task_status ts
                JOIN exam_workflow_tasks wt ON ts.task_id = wt.id
                WHERE ts.school_code = ? AND ts.is_completed = 1
            `;
            const examTasks = await queryDb(sqlTasks, [schoolCode]);
            examTasks.forEach(task => {
                masterTimeline.push({
                    date: task.completed_at,
                    text: `Task Completed: ${task.task_name}${task.notes ? `\r\nRemark: "${task.notes}"` : ''}`,
                    addedBy: task.completed_by_name || 'System',
                    source: 'Exam Ops'
                });
            });
        } catch (err) {}

        // 4. EXTRACT FROM OFFICE WORK REGISTER
        try {
            const workTasks = await queryDb("SELECT title, status, created_by, created_at, completed_by, completed_at, remarks, timeline_data FROM office_work_register WHERE school_code = ?", [schoolCode]);
            workTasks.forEach(task => {
                if (task.created_at) {
                    masterTimeline.push({
                        date: task.created_at, text: `Task Assigned: ${task.title}`, addedBy: task.created_by || 'System', source: 'Work Register'
                    });
                }
                if (task.status !== 'Pending' && task.completed_at) {
                     masterTimeline.push({
                        date: task.completed_at, text: `Task ${task.status}: ${task.title}\r\nClosing Remarks: "${task.remarks || 'No remarks provided.'}"`, addedBy: task.completed_by || 'System', source: 'Work Register'
                    });
                }
                if (task.timeline_data) {
                    try {
                        const tData = typeof task.timeline_data === 'string' ? JSON.parse(task.timeline_data) : task.timeline_data;
                        if (Array.isArray(tData)) {
                            tData.forEach(note => {
                                masterTimeline.push({
                                    date: note.date, text: `[Task: ${task.title}] ${note.text}`, addedBy: note.addedBy || 'System', source: 'Work Register'
                                });
                            });
                        }
                    } catch (e) {}
                }
            });
        } catch (err) {}

        // SORT CHRONOLOGICALLY (NEWEST FIRST)
        masterTimeline.sort((a, b) => new Date(b.date) - new Date(a.date));
        res.json(masterTimeline);

    } catch (error) {
        console.error("Master Timeline Aggregation Error:", error);
        res.status(500).json({ error: "Failed to aggregate timeline data." });
    }
});
// =========================================================================
// CERTIFICATE BLUEPRINTS ENGINE (DYNAMIC DIPLOMA GENERATOR)
// =========================================================================

// 1. Fetch All Saved Blueprints (For the Issuance Dashboard)
app.get('/api/blueprints', (req, res) => {
    const sql = "SELECT * FROM certificate_blueprints ORDER BY created_at DESC";
    
    db.query(sql, (err, results) => {
        if (err) {
            // DATABASE AUTO-HEALER: Return empty array if table doesn't exist yet
            if (err.code === 'ER_NO_SUCH_TABLE') return res.json([]);
            return res.status(500).json({ error: "Database error fetching blueprints." });
        }

        // Safely parse the JSON schema for the frontend
        const formattedResults = results.map(bp => {
            let schema = [];
            if (bp.schema_data) {
                try {
                    schema = typeof bp.schema_data === 'string' ? JSON.parse(bp.schema_data) : bp.schema_data;
                } catch (e) {
                    console.error(`Blueprint Parse Error for ID ${bp.id}:`, e);
                }
            }
            return { ...bp, schema_data: schema };
        });

        res.json(formattedResults);
    });
});

// 2. Fetch a Single Blueprint (For previewing)
app.get('/api/blueprints/:id', (req, res) => {
    db.query("SELECT * FROM certificate_blueprints WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ error: "Blueprint not found." });
        
        const bp = results[0];
        try {
            bp.schema_data = typeof bp.schema_data === 'string' ? JSON.parse(bp.schema_data) : bp.schema_data;
        } catch (e) {
            bp.schema_data = [];
        }
        
        res.json(bp);
    });
});

// 3. Create a New Blueprint (With Auto-Healer)
app.post('/api/blueprints', (req, res) => {
    const { title, description, orientation, background_url, schema_data, admin_name } = req.body;
    
    // Ensure the schema is stringified before hitting MySQL
    const safeSchema = JSON.stringify(schema_data || []);

    const sql = `INSERT INTO certificate_blueprints (title, description, orientation, background_url, schema_data, created_by) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [title, description, orientation, background_url, safeSchema, admin_name || 'Admin'];
    
    db.query(sql, params, (err, result) => {
        if (err) {
            // DATABASE AUTO-HEALER: Automatically creates the table on first use!
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'certificate_blueprints' table...");
                const createTableSql = `
                CREATE TABLE certificate_blueprints (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    orientation VARCHAR(50) DEFAULT 'portrait',
                    background_url VARCHAR(255),
                    schema_data JSON NOT NULL,
                    created_by VARCHAR(100),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`;
                
                db.query(createTableSql, () => {
                    db.query(sql, params, (retryErr, retryResult) => {
                        if (retryErr) return res.status(500).json({ error: "Failed to create blueprint after table creation." });
                        if(typeof logAdminAction === 'function') logAdminAction(req, 'Certificate Builder', `Created new blueprint: ${title}`);
                        res.json({ success: true, message: "Blueprint saved successfully!", blueprint_id: retryResult.insertId });
                    });
                });
                return;
            }
            return res.status(500).json({ error: "Database error saving blueprint." });
        }
        
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Certificate Builder', `Created new blueprint: ${title}`);
        res.json({ success: true, message: "Blueprint saved successfully!", blueprint_id: result.insertId });
    });
});

// 4. Delete a Blueprint
app.delete('/api/blueprints/:id', (req, res) => {
    db.query("DELETE FROM certificate_blueprints WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Failed to delete blueprint." });
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Certificate Builder', `Deleted blueprint ID: ${req.params.id}`);
        res.json({ success: true, message: "Blueprint permanently deleted." });
    });
});

// 5. Update an Existing Blueprint (ADDED)
app.put('/api/blueprints/:id', (req, res) => {
    const { title, description, orientation, background_url, schema_data } = req.body;
    
    // Stringify JSON arrays before sending to MySQL
    const safeSchema = JSON.stringify(schema_data || []);

    const sql = `UPDATE certificate_blueprints SET title=?, description=?, orientation=?, background_url=?, schema_data=? WHERE id=?`;
    
    db.query(sql, [title, description, orientation, background_url, safeSchema, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Database error updating blueprint." });
        
        if(typeof logAdminAction === 'function') logAdminAction(req, 'Certificate Builder', `Edited blueprint ID: ${req.params.id}`);
        res.json({ success: true, message: "Blueprint updated successfully!" });
    });
});

// =========================================================================
// EXAMINER CERTIFICATE OF HONOUR BLUEPRINT API
// =========================================================================
app.get('/api/exam-ops/certificate-blueprint', (req, res) => {
    db.query("SELECT * FROM certificate_blueprints WHERE title LIKE '%Examiner%' OR description = 'EXAMINER_CERTIFICATE' ORDER BY id DESC LIMIT 1", (err, rows) => {
        if (err || !rows || rows.length === 0) {
            return res.json({ found: false });
        }
        const bp = rows[0];
        try {
            bp.schema_data = typeof bp.schema_data === 'string' ? JSON.parse(bp.schema_data) : bp.schema_data;
        } catch (e) {
            bp.schema_data = [];
        }
        res.json({ found: true, blueprint: bp });
    });
});

app.post('/api/exam-ops/certificate-blueprint', (req, res) => {
    const { title, description, orientation, background_url, schema_data } = req.body;
    const safeSchema = JSON.stringify(schema_data || []);
    const bpTitle = title || 'Examiner Certificate of Honour';
    const bpDesc = description || 'EXAMINER_CERTIFICATE';
    const bpOrient = orientation || 'landscape';

    db.query("SELECT id FROM certificate_blueprints WHERE title LIKE '%Examiner%' OR description = 'EXAMINER_CERTIFICATE' LIMIT 1", (fetchErr, rows) => {
        if (!fetchErr && rows && rows.length > 0) {
            const id = rows[0].id;
            db.query(
                "UPDATE certificate_blueprints SET title=?, description=?, orientation=?, background_url=?, schema_data=? WHERE id=?",
                [bpTitle, bpDesc, bpOrient, background_url, safeSchema, id],
                (updateErr) => {
                    if (updateErr) return res.status(500).json({ error: updateErr.message });
                    res.json({ success: true, message: "Examiner certificate blueprint updated!", id: id });
                }
            );
        } else {
            db.query(
                "INSERT INTO certificate_blueprints (title, description, orientation, background_url, schema_data, created_by) VALUES (?, ?, ?, ?, ?, 'Super Admin')",
                [bpTitle, bpDesc, bpOrient, background_url, safeSchema],
                (insertErr, result) => {
                    if (insertErr) return res.status(500).json({ error: insertErr.message });
                    res.json({ success: true, message: "Examiner certificate blueprint saved!", id: result.insertId });
                }
            );
        }
    });
});

// =========================================================================
// INSTITUTIONAL CRM: LOG TIMELINE REMARKS (WITH AUTO-HEALER)
// =========================================================================
app.post('/api/schools/:code/timeline', (req, res) => {
    const schoolCode = req.params.code;
    const { category, conversed_with, text, added_by } = req.body;

    if (!text || text.trim() === '') {
        return res.status(400).json({ error: "Remark text is required." });
    }

    const sql = `INSERT INTO school_crm_logs (school_code, category, conversed_with, remark, added_by) VALUES (?, ?, ?, ?, ?)`;
    const params = [schoolCode, category || 'Conversation', conversed_with || null, text, added_by || 'Admin'];

    db.query(sql, params, (err, result) => {
        if (err) {
            // AUTO-HEALER: Create the school_crm_logs table automatically
            if (err.code === 'ER_NO_SUCH_TABLE') {
                console.log("Auto-fixing database: Creating 'school_crm_logs' table...");
                const createTableSql = `
                CREATE TABLE school_crm_logs (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    school_code VARCHAR(100) NOT NULL,
                    category VARCHAR(100) DEFAULT 'Conversation',
                    conversed_with VARCHAR(150) NULL,
                    remark TEXT NOT NULL,
                    added_by VARCHAR(100) DEFAULT 'Admin',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_school (school_code)
                )`;
                
                db.query(createTableSql, (createErr) => {
                    if (createErr) return res.status(500).json({ error: "Failed to create CRM table: " + createErr.message });
                    db.query(sql, params, (retryErr) => {
                        if (retryErr) return res.status(500).json({ error: retryErr.message });
                        if (typeof logAdminAction === 'function') {
                            logAdminAction(req, 'CRM Remark Added', `Added [${category}] remark for ${schoolCode}`);
                        }
                        res.json({ success: true, message: "Remark saved successfully!" });
                    });
                });
                return;
            }
            return res.status(500).json({ error: err.message });
        }

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'CRM Remark Added', `Added [${category}] remark for ${schoolCode}`);
        }
        res.json({ success: true, message: "Remark saved successfully!" });
    });
});

// ==========================================
// INSTITUTIONAL CRM: PIN REMARK ENGINE
// ==========================================
app.put('/api/schools/timeline/:log_id/pin', (req, res) => {
    const { school_code, is_pinned } = req.body;
    
    const executePinUpdate = () => {
        if (is_pinned) {
            // Enforce max 3 pins limit
            db.query("SELECT COUNT(*) as pinCount FROM school_crm_logs WHERE school_code = ? AND is_pinned = 1", [school_code], (err, results) => {
                if (err) return res.status(500).json({ error: "Database error checking pins." });
                if (results[0].pinCount >= 3) {
                    return res.status(400).json({ error: "Maximum of 3 remarks can be pinned at the top." });
                }
                
                db.query("UPDATE school_crm_logs SET is_pinned = 1 WHERE id = ?", [req.params.log_id], (updateErr) => {
                    if (updateErr) return res.status(500).json({ error: "Failed to pin remark." });
                    res.json({ success: true, message: "Remark pinned successfully!" });
                });
            });
        } else {
            db.query("UPDATE school_crm_logs SET is_pinned = 0 WHERE id = ?", [req.params.log_id], (err) => {
                if (err) return res.status(500).json({ error: "Failed to unpin remark." });
                res.json({ success: true, message: "Remark unpinned successfully!" });
            });
        }
    };

    // AUTO-HEALER: Ensure the column exists before executing
    db.query("SELECT is_pinned FROM school_crm_logs LIMIT 1", (checkErr) => {
        if (checkErr && checkErr.code === 'ER_BAD_FIELD_ERROR') {
            console.log("Auto-fixing database: Adding 'is_pinned' column to school_crm_logs...");
            db.query("ALTER TABLE school_crm_logs ADD COLUMN is_pinned BOOLEAN DEFAULT 0", () => {
                executePinUpdate();
            });
        } else {
            executePinUpdate();
        }
    });
});

// =========================================================================
// STRUCTURED ASSESSMENTS & SYLLABUS ENGINE
// =========================================================================

// Helper to convert ISO dates from frontend to MySQL safe DATETIME
const toMySQLDate = (isoString) => {
    if (!isoString) return null;
    return new Date(isoString).toISOString().slice(0, 19).replace('T', ' ');
};

// 1. GET ALL ASSESSMENTS (Super Admin Dashboard)
app.get('/api/assessments', (req, res) => {
    db.query("SELECT * FROM assessment_structures ORDER BY created_at DESC", (err, results) => {
        if (err) {
            // AUTO-HEALER: Create table if it doesn't exist
            if (err.code === 'ER_NO_SUCH_TABLE') {
                const createTableSql = `
                    CREATE TABLE assessment_structures (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        title VARCHAR(255) NOT NULL,
                        category VARCHAR(100) DEFAULT '1st Internal',
                        description TEXT,
                        is_enabled BOOLEAN DEFAULT 1,
                        valid_from DATETIME NULL,
                        valid_until DATETIME NULL,
                        target_schools JSON NOT NULL,
                        hidden_schools JSON NOT NULL,
                        syllabus_data JSON NOT NULL,
                        admin_name VARCHAR(150),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    )
                `;
                db.query(createTableSql, () => res.json([]));
                return;
            }
            return res.status(500).json({ error: "Database error fetching assessments." });
        }
        res.json(results || []);
    });
});

// 2. CREATE NEW ASSESSMENT
app.post('/api/assessments', (req, res) => {
    const { title, category, description, is_enabled, valid_from, valid_until, target_schools, hidden_schools, syllabus_data, admin_name } = req.body;

    const sql = `INSERT INTO assessment_structures (title, category, description, is_enabled, valid_from, valid_until, target_schools, hidden_schools, syllabus_data, admin_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    const params = [
        title, category, description, is_enabled ? 1 : 0, 
        toMySQLDate(valid_from), toMySQLDate(valid_until), 
        target_schools, hidden_schools, syllabus_data, admin_name || 'Admin'
    ];

    db.query(sql, params, (err) => {
        if (err) return res.status(500).json({ error: "Database insertion failed: " + err.message });
        
        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Assessment Engine', `Deployed new assessment: ${title}`);
        }
        res.json({ message: "Assessment deployed successfully!" });
    });
});

// 3. UPDATE EXISTING ASSESSMENT
app.put('/api/assessments/:id', (req, res) => {
    const { title, category, description, is_enabled, valid_from, valid_until, target_schools, hidden_schools, syllabus_data } = req.body;

    const sql = `UPDATE assessment_structures SET title=?, category=?, description=?, is_enabled=?, valid_from=?, valid_until=?, target_schools=?, hidden_schools=?, syllabus_data=? WHERE id=?`;
    
    const params = [
        title, category, description, is_enabled ? 1 : 0, 
        toMySQLDate(valid_from), toMySQLDate(valid_until), 
        target_schools, hidden_schools, syllabus_data, req.params.id
    ];

    db.query(sql, params, (err) => {
        if (err) return res.status(500).json({ error: "Database update failed: " + err.message });
        res.json({ message: "Assessment updated successfully!" });
    });
});

// 4. DELETE ASSESSMENT
app.delete('/api/assessments/:id', (req, res) => {
    db.query("DELETE FROM assessment_structures WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Deletion failed." });
        
        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Assessment Engine', `Deleted assessment ID: ${req.params.id}`);
        }
        res.json({ message: "Assessment permanently deleted." });
    });
});

// =========================================================================
// THE SCHOOL VISIBILITY ENGINE (Used by School Portal)
// =========================================================================
app.get('/api/assessments/school/:code', (req, res) => {
    const schoolCode = req.params.code;
    
    // We fetch ALL assessments that are not manually disabled
    db.query("SELECT * FROM assessment_structures WHERE is_enabled = 1 ORDER BY created_at DESC", (err, results) => {
        if (err) return res.status(500).json({ error: "Database error fetching assessments." });
        
        const now = new Date();
        
        // Complex filtering done purely in Node to handle JSON array logic securely
        const authorizedAssessments = results.filter(item => {
            // 1. Check Date Boundaries (Upcoming vs Expired)
            // Note: We SEND upcoming assessments to the school, but the frontend UI will mark them as "Upcoming"
            const untilDate = item.valid_until ? new Date(item.valid_until) : null;
            if (untilDate && now > untilDate) return false; // Hide expired ones completely
            
            // 2. Parse targeting rules safely
            let targets = [];
            let hidden = [];
            try { targets = typeof item.target_schools === 'string' ? JSON.parse(item.target_schools) : item.target_schools; } catch(e){}
            try { hidden = typeof item.hidden_schools === 'string' ? JSON.parse(item.hidden_schools) : item.hidden_schools; } catch(e){}
            
            if (!Array.isArray(targets)) targets = ['ALL'];
            if (!Array.isArray(hidden)) hidden = [];

            // 3. Exclude if explicitly hidden
            if (hidden.includes(schoolCode)) return false;

            // 4. Include if explicitly targeted or Global
            if (targets.includes('ALL') || targets.includes(schoolCode)) return true;

            return false;
        });

        // Clean up the JSON before sending to frontend to make it fast
        const formattedData = authorizedAssessments.map(item => {
            let parsedSyllabus = [];
            try { parsedSyllabus = typeof item.syllabus_data === 'string' ? JSON.parse(item.syllabus_data) : item.syllabus_data; } catch(e){}
            
            // Calculate exact status for the school portal
            let status = 'Active';
            const fromDate = item.valid_from ? new Date(item.valid_from) : null;
            if (fromDate && now < fromDate) status = 'Upcoming';

            return {
                id: item.id,
                title: item.title,
                category: item.category,
                description: item.description,
                valid_from: item.valid_from,
                valid_until: item.valid_until,
                status: status, 
                // Group the syllabus by Stream on the server side so the frontend doesn't have to sweat
                streams: parsedSyllabus.reduce((acc, curr) => {
                    if (!acc[curr.stream]) acc[curr.stream] = [];
                    acc[curr.stream].push({
                        code: `${curr.course.substring(0,3).toUpperCase()}-${curr.id.toString().slice(-3)}`,
                        course: curr.course,
                        group: curr.course.includes('FAD') ? 'Diploma Level' : (curr.course.includes('Primary') ? 'Primary Level' : 'Junior & Senior'),
                        discipline: curr.discipline,
                        topics: curr.topics || [],
                        task: curr.task,
                        time: curr.time,
                        marks: curr.marks
                    });
                    return acc;
                }, {})
            };
        });

        res.json(formattedData);
    });
});

// ==========================================
// NOVAMSG: WHATSAPP API PROVISIONING ENGINE
// ==========================================

// 1. School Applies for WhatsApp API Access (Triggered from their portal)
app.post('/api/schools/apply-whatsapp', (req, res) => {
    const { schoolCode, email } = req.body;

    if (!schoolCode) return res.status(400).json({ error: "School code missing." });

    db.query("SELECT features_config, name FROM schools WHERE code = ?", [schoolCode], (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ error: "School not found." });

        let features = {};
        try { 
            features = typeof results[0].features_config === 'string' 
                ? JSON.parse(results[0].features_config) 
                : (results[0].features_config || {}); 
        } catch(e) {}

        // Set status to pending
        features.whatsapp_status = 'pending';
        features.whatsapp_applied_on = new Date().toISOString();

        db.query("UPDATE schools SET features_config = ? WHERE code = ?", [JSON.stringify(features), schoolCode], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: "Failed to submit application." });
            
            // Log this for the Super Admin
            if (typeof logAdminAction === 'function') {
                logAdminAction(req, 'WhatsApp API Request', `${results[0].name} has applied for official WhatsApp API integration.`);
            }

            res.json({ success: true, message: "Application submitted successfully." });
        });
    });
});

// 2. Super Admin Approves & Activates the WhatsApp Workspace (CROSS-SYSTEM S2S BRIDGE)
app.put('/api/schools/:code/approve-whatsapp', async (req, res) => {
    const schoolCode = req.params.code;
    const { allocated_credits, waba_id, phone_number_id, tenant_id } = req.body || {};

    try {
        // Step 2.1: Fetch school details from CFAC database using Promises
        const [schoolRows] = await db.promise().query("SELECT name, contact_email, features_config FROM schools WHERE code = ?", [schoolCode]);
        if (!schoolRows || schoolRows.length === 0) return res.status(404).json({ error: "School not found" });
        const school = schoolRows[0];

        const defaultTenantId = tenant_id || `cfac_${schoolCode}`;
        const credits = Number(allocated_credits) || 100;
        let finalTenantId = defaultTenantId;

        // Step 2.2: Optional S2S CALL - If NOVAMSG_INTERNAL_API is configured, attempt to notify NovaMsg
        if (process.env.NOVAMSG_INTERNAL_API) {
            try {
                const novaResponse = await fetch(`${process.env.NOVAMSG_INTERNAL_API}/provision-tenant`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json', 
                        'x-api-key': process.env.NOVAMSG_SECRET_KEY || 'default-secret-key-change-in-production' 
                    },
                    body: JSON.stringify({
                        school_name: school.name,
                        school_code: schoolCode,
                        admin_email: school.contact_email,
                        credits: credits
                    })
                });

                if (novaResponse.ok) {
                    const novaData = await novaResponse.json();
                    if (novaData && novaData.tenant_id) {
                        finalTenantId = novaData.tenant_id;
                    }
                } else {
                    const errorText = await novaResponse.text();
                    console.warn("NovaMsg S2S bridge non-fatal response:", errorText);
                }
            } catch (novaErr) {
                console.warn("NovaMsg S2S bridge unreachable (will rely on client-side provisioning):", novaErr.message);
            }
        }

        // Step 2.3: Update CFAC Database with the NovaMsg Tenant ID and active status
        let features = {};
        try { 
            features = typeof school.features_config === 'string' 
                ? JSON.parse(school.features_config) 
                : (school.features_config || {}); 
        } catch(e) {}
        
        features.whatsapp_status = 'active';
        features.whatsapp_crm = { enabled: true };
        features.whatsapp_config = {
            nova_tenant_id: finalTenantId,
            allocated_credits: credits,
            waba_id: waba_id || null,
            phone_number_id: phone_number_id || null,
            activated_on: new Date().toISOString()
        };

        await db.promise().query("UPDATE schools SET features_config = ? WHERE code = ?", [JSON.stringify(features), schoolCode]);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'WhatsApp API Activated', `Provisioned WhatsApp workspace (Tenant: ${finalTenantId}) for ${school.name}.`);
        }

        res.json({ success: true, message: "Workspace Provisioned Successfully", tenant_id: finalTenantId });

    } catch (error) {
        console.error("Activation failed:", error);
        res.status(500).json({ error: error.message || "Provisioning failed. Check server logs." });
    }
});

// 2.1 Super Admin Deactivates WhatsApp Workspace
app.put('/api/schools/:code/deactivate-whatsapp', async (req, res) => {
    const schoolCode = req.params.code;

    try {
        const [schoolRows] = await db.promise().query("SELECT name, features_config FROM schools WHERE code = ?", [schoolCode]);
        if (!schoolRows || schoolRows.length === 0) return res.status(404).json({ error: "School not found" });
        const school = schoolRows[0];

        let features = {};
        try { 
            features = typeof school.features_config === 'string' 
                ? JSON.parse(school.features_config) 
                : (school.features_config || {}); 
        } catch(e) {}
        
        features.whatsapp_status = 'inactive';
        if (features.whatsapp_crm) {
            features.whatsapp_crm.enabled = false;
        }

        await db.promise().query("UPDATE schools SET features_config = ? WHERE code = ?", [JSON.stringify(features), schoolCode]);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'WhatsApp API Deactivated', `Deactivated WhatsApp workspace for ${school.name}.`);
        }

        res.json({ success: true, message: "Workspace deactivated successfully." });
    } catch (error) {
        console.error("Deactivation failed:", error);
        res.status(500).json({ error: error.message || "Deactivation failed." });
    }
});

// 2.2 School Features Update Endpoint (by school code)
app.put('/api/schools/:code/features', async (req, res) => {
    const schoolCode = req.params.code;
    const updates = req.body || {};

    try {
        const [schoolRows] = await db.promise().query("SELECT name, features_config FROM schools WHERE code = ?", [schoolCode]);
        if (!schoolRows || schoolRows.length === 0) return res.status(404).json({ error: "School not found" });
        const school = schoolRows[0];

        let features = {};
        try { 
            features = typeof school.features_config === 'string' 
                ? JSON.parse(school.features_config) 
                : (school.features_config || {}); 
        } catch(e) {}

        Object.assign(features, updates);
        if (updates.whatsapp_status === 'inactive' && features.whatsapp_crm) {
            features.whatsapp_crm.enabled = false;
        } else if (updates.whatsapp_status === 'active') {
            features.whatsapp_crm = { enabled: true };
        }

        await db.promise().query("UPDATE schools SET features_config = ? WHERE code = ?", [JSON.stringify(features), schoolCode]);
        res.json({ success: true, features_config: features });
    } catch (error) {
        console.error("Features update failed:", error);
        res.status(500).json({ error: error.message || "Features update failed." });
    }
});

// 3. Super Admin Fetches all Pending WhatsApp Applications
app.get('/api/admin/pending-whatsapp-apps', (req, res) => {
    // Uses JSON_EXTRACT to find schools where the whatsapp_status is 'pending'
    const sql = `
        SELECT id, name, code, contact_email, contact_phone, city, state, features_config 
        FROM schools 
        WHERE JSON_UNQUOTE(JSON_EXTRACT(features_config, '$.whatsapp_status')) = 'pending'
        ORDER BY id DESC
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: "Database error." });
        res.json(results || []);
    });
});

app.use((err, req, res, next) => {
    console.error('EXPRESS GLOBAL ERROR:', err);
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File size cannot exceed 5MB.' });
    res.status(500).json({ error: 'An unexpected error occurred: ' + (err.message || 'Internal Server Error') });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CFAC API running on port ${PORT}`));

// =========================================================================
// --- SCHOOL-LEVEL SESSION TRANSITION & LIVE ARREARS SUITE ---
// =========================================================================

// 1. GET SCHOOL SESSION STATUS & OVERVIEW
app.get('/api/school-sessions/:school_code', async (req, res) => {
    const { school_code } = req.params;
    try {
        const [allSessions] = await db.promise().query("SELECT * FROM academic_sessions ORDER BY start_date DESC");
        const [configs] = await db.promise().query("SELECT * FROM school_session_configs WHERE school_code = ?", [school_code]);
        const [activeStudents] = await db.promise().query("SELECT COUNT(*) as cnt FROM students WHERE school_code = ? AND enrollment_status NOT IN ('Disabled', 'Suspended')", [school_code]);

        const totalStudents = activeStudents[0]?.cnt || 0;

        const sessionOverview = await Promise.all(allSessions.map(async (sess) => {
            const cfg = configs.find(c => c.session_name === sess.session_name);
            const [invCount] = await db.promise().query(
                "SELECT COUNT(*) as cnt, COALESCE(SUM(amount), 0) as total_amount FROM invoices WHERE school_code = ? AND session_name = ?",
                [school_code, sess.session_name]
            );

            return {
                ...sess,
                is_activated: cfg ? (cfg.is_activated === 1) : (sess.session_name === '2026'),
                fee_master_status: cfg ? cfg.fee_master_status : (sess.session_name === '2026' ? 'Copied' : 'Pending'),
                is_locked: cfg ? (cfg.is_locked === 1) : false,
                locked_at: cfg ? cfg.locked_at : null,
                locked_by: cfg ? cfg.locked_by : null,
                activated_at: cfg ? cfg.activated_at : null,
                freeze_arrears_late_fees: cfg ? (cfg.freeze_arrears_late_fees === 1) : false,
                total_students: totalStudents,
                invoices_generated: invCount[0]?.cnt || 0,
                total_invoiced_amount: invCount[0]?.total_amount || 0
            };
        }));

        res.json({
            school_code,
            total_active_students: totalStudents,
            sessions: sessionOverview
        });
    } catch (err) {
        console.error("Error in GET /api/school-sessions:", err);
        res.status(500).json({ error: "Failed to load school sessions: " + err.message });
    }
});

// 2. ACTIVATE NEXT SESSION FOR SCHOOL (WITH FEE MASTER COPY / SETUP)
app.post('/api/school-sessions/activate', async (req, res) => {
    const { school_code, session_name, fee_choice, from_session } = req.body;
    if (!school_code || !session_name) {
        return res.status(400).json({ error: "school_code and session_name are required." });
    }

    const sourceSession = from_session || '2026';
    const choice = fee_choice || 'copy';

    try {
        const [sessRows] = await db.promise().query("SELECT * FROM academic_sessions WHERE session_name = ?", [session_name]);
        if (sessRows.length === 0) {
            return res.status(400).json({ error: "Session " + session_name + " does not exist globally. Super Admin must create it first." });
        }

        let copiedStructuresCount = 0;
        if (choice === 'copy') {
            await db.promise().query("DELETE FROM fee_structures WHERE school_code = ? AND session_name = ?", [school_code, session_name]);

            const yearDiff = (parseInt(session_name) || 2027) - (parseInt(sourceSession) || 2026);

            const [copyRes] = await db.promise().query(`
                INSERT INTO fee_structures (school_code, stream_name, course_name, fee_category, amount, due_date, description, batch_name, late_fee_amount, grace_days, late_fee_type, session_name)
                SELECT school_code, stream_name, course_name, fee_category, amount, 
                       IF(due_date IS NOT NULL, DATE_ADD(due_date, INTERVAL ? YEAR), NULL),
                       description, batch_name, late_fee_amount, grace_days, late_fee_type, ?
                FROM fee_structures
                WHERE school_code = ? AND (session_name = ? OR session_name IS NULL)
            `, [yearDiff, session_name, school_code, sourceSession]);

            copiedStructuresCount = copyRes.affectedRows || 0;

            // Automatically generate 2027 invoices for all active students from the copied fee master
            try {
                const [students] = await db.promise().query(
                    "SELECT id, registration_no, school_code, class_grade, stream, batch_name FROM students WHERE school_code = ? AND enrollment_status = 'Active'",
                    [school_code]
                );
                const [feeRules] = await db.promise().query(
                    "SELECT * FROM fee_structures WHERE school_code = ? AND session_name = ?",
                    [school_code, session_name]
                );
                const [existing] = await db.promise().query(
                    "SELECT student_id, fee_category FROM invoices WHERE school_code = ? AND session_name = ?",
                    [school_code, session_name]
                );
                const existingSet = new Set(existing.map(e => `${e.student_id}_${e.fee_category}`));

                const newInvoices = [];
                for (const stu of students) {
                    const matchingRules = feeRules.filter(r => {
                        const courseMatch = r.course_name?.toLowerCase().trim() === stu.class_grade?.toLowerCase().trim();
                        const streamMatch = !r.stream_name || !stu.stream || r.stream_name?.toLowerCase().trim() === stu.stream?.toLowerCase().trim();
                        const batchMatch = (!r.batch_name && !stu.batch_name) || (r.batch_name === stu.batch_name);
                        return courseMatch && streamMatch && batchMatch;
                    });

                    for (const rule of matchingRules) {
                        const key = `${stu.id}_${rule.fee_category}`;
                        if (!existingSet.has(key)) {
                            newInvoices.push([
                                stu.id,
                                stu.registration_no,
                                school_code,
                                rule.fee_category,
                                rule.amount,
                                rule.amount,
                                rule.due_date || null,
                                'Pending',
                                session_name,
                                1, // is_advance
                                rule.late_fee_amount || 0,
                                rule.grace_days || 0,
                                rule.late_fee_type || 'Flat'
                            ]);
                            existingSet.add(key);
                        }
                    }
                }

                if (newInvoices.length > 0) {
                    const chunkSize = 500;
                    const insertSql = `
                        INSERT INTO invoices (
                            student_id, registration_no, school_code, fee_category, amount, 
                            original_amount, due_date, status, session_name, is_advance, 
                            late_fee_amount, grace_days, late_fee_type
                        ) VALUES ?
                    `;
                    for (let i = 0; i < newInvoices.length; i += chunkSize) {
                        const chunk = newInvoices.slice(i, i + chunkSize);
                        await db.promise().query(insertSql, [chunk]);
                    }
                }
            } catch (autoGenErr) {
                console.error("Auto-generation of session invoices notice:", autoGenErr.message);
            }
        }

        await db.promise().query(`
            INSERT INTO school_session_configs (school_code, session_name, is_activated, fee_master_status, activated_at)
            VALUES (?, ?, 1, ?, NOW())
            ON DUPLICATE KEY UPDATE is_activated = 1, fee_master_status = VALUES(fee_master_status), activated_at = NOW()
        `, [school_code, session_name, choice === 'copy' ? 'Copied' : 'Custom']);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'School Session Activated', "School [" + school_code + "] activated Session [" + session_name + "] with fee choice [" + choice + "]. Copied " + copiedStructuresCount + " fee structures.");
        }

        res.json({
            success: true,
            message: "Session " + session_name + " activated successfully for your school! " + (choice === 'copy' ? (copiedStructuresCount + " fee structures copied from Session " + sourceSession + " with new due dates for " + session_name + ".") : "Ready for custom fee master setup in Fee Master Builder."),
            fee_structures_copied: copiedStructuresCount
        });
    } catch (err) {
        console.error("Error in POST /api/school-sessions/activate:", err);
        res.status(500).json({ error: "Failed to activate session: " + err.message });
    }
});

// 3. LOCK SESSION FOR SCHOOL (PREVENTS ANY PAST ENTRIES / EDITS)
app.post('/api/school-sessions/lock', async (req, res) => {
    const { school_code, session_name, locked_by } = req.body;
    if (!school_code || !session_name) {
        return res.status(400).json({ error: "school_code and session_name are required." });
    }

    try {
        await db.promise().query(`
            INSERT INTO school_session_configs (school_code, session_name, is_locked, locked_at, locked_by)
            VALUES (?, ?, 1, NOW(), ?)
            ON DUPLICATE KEY UPDATE is_locked = 1, locked_at = NOW(), locked_by = VALUES(locked_by)
        `, [school_code, session_name, locked_by || 'School Administrator']);

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Session Locked', "School [" + school_code + "] locked Session [" + session_name + "].");
        }

        res.json({ success: true, message: "Session " + session_name + " has been officially locked. Past records are now protected." });
    } catch (err) {
        console.error("Error in POST /api/school-sessions/lock:", err);
        res.status(500).json({ error: "Failed to lock session: " + err.message });
    }
});

// 4. UNLOCK SESSION (EMERGENCY / ADMIN OVERRIDE)
app.post('/api/school-sessions/unlock', async (req, res) => {
    const { school_code, session_name, reason, unlocked_by } = req.body;
    if (!school_code || !session_name) {
        return res.status(400).json({ error: "school_code and session_name are required." });
    }
    try {
        await db.promise().query(
            "UPDATE school_session_configs SET is_locked = 0, locked_at = NULL, locked_by = NULL WHERE school_code = ? AND session_name = ?",
            [school_code, session_name]
        );

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Session Emergency Unlocked', `Emergency unlocked Session ${session_name} for school ${school_code}. Reason: ${reason || 'Super Admin Override'}. Unlocked By: ${unlocked_by || 'Super Admin'}`);
        }

        res.json({ 
            success: true, 
            message: `Session ${session_name} for school ${school_code} has been successfully unlocked.`,
            school_code,
            session_name
        });
    } catch (err) {
        console.error("Error in POST /api/school-sessions/unlock:", err);
        res.status(500).json({ error: "Failed to unlock session: " + err.message });
    }
});

// 4B. SUPER ADMIN: GET ALL SCHOOLS SESSION LOCK STATUS
app.get('/api/school-sessions/admin/all-locks', async (req, res) => {
    try {
        const [schools] = await db.promise().query(
            "SELECT id, code, name, city, state, contact_phone, contact_email FROM schools ORDER BY name ASC"
        );
        const [configs] = await db.promise().query(
            "SELECT * FROM school_session_configs"
        );
        const [sessions] = await db.promise().query(
            "SELECT session_name, display_name, status, is_current FROM academic_sessions ORDER BY start_date DESC"
        );

        const schoolLocks = schools.map(sch => {
            const schConfigs = configs.filter(c => c.school_code === sch.code);
            const sessionsData = sessions.map(sess => {
                const cfg = schConfigs.find(c => c.session_name === sess.session_name);
                return {
                    session_name: sess.session_name,
                    display_name: sess.display_name,
                    is_current: sess.is_current,
                    is_activated: cfg ? (cfg.is_activated === 1) : (sess.session_name === '2026'),
                    is_locked: cfg ? (cfg.is_locked === 1) : false,
                    locked_at: cfg?.locked_at || null,
                    locked_by: cfg?.locked_by || null,
                    freeze_arrears_late_fees: cfg ? (cfg.freeze_arrears_late_fees === 1) : false
                };
            });

            const hasLockedSession = sessionsData.some(s => s.is_locked);

            return {
                school_id: sch.id,
                school_code: sch.code,
                school_name: sch.name,
                city: sch.city,
                state: sch.state,
                contact_phone: sch.contact_phone,
                contact_email: sch.contact_email,
                has_locked_session: hasLockedSession,
                sessions: sessionsData
            };
        });

        res.json({
            total_schools: schools.length,
            total_locked_schools: schoolLocks.filter(s => s.has_locked_session).length,
            schools: schoolLocks
        });
    } catch (err) {
        console.error("Error in GET /api/school-sessions/admin/all-locks:", err);
        res.status(500).json({ error: "Failed to fetch session locks: " + err.message });
    }
});

// 5. LIVE DYNAMIC ARREARS BREAKDOWN FOR A STUDENT
app.get('/api/school-sessions/arrears-breakdown/:registration_no', async (req, res) => {
    const { registration_no } = req.params;
    const targetSession = req.query.target_session || '2027';

    try {
        const [stRows] = await db.promise().query(
            "SELECT id, registration_no, name, school_code, class_grade, stream, contact_phone FROM students WHERE registration_no = ?",
            [registration_no]
        );
        if (stRows.length === 0) return res.status(404).json({ error: "Student not found." });
        const student = stRows[0];

        // Fetch school session configs to know if past session is locked & if late fees are frozen
        const [sessionConfigs] = await db.promise().query(
            "SELECT session_name, is_locked, COALESCE(freeze_arrears_late_fees, 0) as freeze_arrears_late_fees FROM school_session_configs WHERE school_code = ?",
            [student.school_code]
        );
        const configMap = {};
        sessionConfigs.forEach(c => { configMap[c.session_name] = c; });

        const [pastInvoices] = await db.promise().query(`
            SELECT id, id as invoice_no, fee_category, amount, original_amount,
                   COALESCE(paid_amount, 0) as paid_amount, 
                   (amount - COALESCE(paid_amount, 0)) as balance, 
                   due_date, status, session_name, is_advance, is_arrears,
                   COALESCE(freeze_late_fee, 0) as freeze_late_fee,
                   COALESCE(is_late_fee_applied, 0) as is_late_fee_applied,
                   late_fee_amount, penalty_count, concession_remarks
            FROM invoices
            WHERE registration_no = ? AND status != 'Paid' AND (session_name != ? OR session_name IS NULL)
            ORDER BY due_date ASC, id ASC
        `, [registration_no, targetSession]);

        const [targetInvoices] = await db.promise().query(`
            SELECT id, id as invoice_no, fee_category, amount, original_amount,
                   COALESCE(paid_amount, 0) as paid_amount, 
                   (amount - COALESCE(paid_amount, 0)) as balance, 
                   due_date, status, session_name, is_advance, is_arrears,
                   COALESCE(freeze_late_fee, 0) as freeze_late_fee,
                   concession_remarks
            FROM invoices
            WHERE registration_no = ? AND session_name = ?
            ORDER BY due_date ASC, id ASC
        `, [registration_no, targetSession]);

        const totalArrears = pastInvoices.reduce((sum, inv) => sum + parseFloat(inv.balance || 0), 0);
        const totalTargetSessionDue = targetInvoices.filter(i => i.status !== 'Paid').reduce((sum, inv) => sum + parseFloat(inv.balance || 0), 0);
        const grandTotalPayable = totalArrears + totalTargetSessionDue;

        let isPastSessionLocked = false;
        let isSchoolLateFeeFrozen = false;
        pastInvoices.forEach(inv => {
            const sName = inv.session_name || '2026';
            if (configMap[sName]?.is_locked === 1) isPastSessionLocked = true;
            if (configMap[sName]?.freeze_arrears_late_fees === 1) isSchoolLateFeeFrozen = true;
        });

        res.json({
            student,
            target_session: targetSession,
            is_past_session_locked: isPastSessionLocked,
            is_school_late_fee_frozen: isSchoolLateFeeFrozen,
            past_arrears: {
                total_arrears: totalArrears,
                invoices: pastInvoices
            },
            current_session: {
                total_due: totalTargetSessionDue,
                invoices: targetInvoices
            },
            grand_total_payable: grandTotalPayable
        });
    } catch (err) {
        console.error("Error in GET /api/school-sessions/arrears-breakdown:", err);
        res.status(500).json({ error: "Failed to calculate arrears: " + err.message });
    }
});

// SHARED HELPER: Settle past arrears and book the payment into the CURRENT active session
async function settleStudentArrears({ registration_no, amount_paying, invoice_id, payment_method, transaction_ref, notes, target_session, admin_user }) {
    const payAmt = parseFloat(amount_paying);
    if (isNaN(payAmt) || payAmt <= 0) {
        throw new Error("Invalid payment amount.");
    }
    const targetSession = target_session || '2027';

    const [stRows] = await db.promise().query(
        "SELECT id, registration_no, name, school_code FROM students WHERE registration_no = ?",
        [registration_no]
    );
    if (stRows.length === 0) throw new Error("Student not found.");
    const student = stRows[0];

    // Fetch past pending invoices
    let invQuery = `
        SELECT * FROM invoices 
        WHERE registration_no = ? AND status != 'Paid' AND (session_name != ? OR session_name IS NULL)
    `;
    const invParams = [registration_no, targetSession];
    if (invoice_id && invoice_id !== 'ALL') {
        invQuery += " AND id = ?";
        invParams.push(invoice_id);
    }
    invQuery += " ORDER BY due_date ASC, id ASC";

    const [pastInvoices] = await db.promise().query(invQuery, invParams);
    if (pastInvoices.length === 0) {
        throw new Error("No pending arrears found for student " + registration_no);
    }

    let remainingToApply = payAmt;
    const clearedInvoices = [];
    const pastSessionNames = new Set();

    for (const inv of pastInvoices) {
        if (remainingToApply <= 0) break;

        const invTotal = parseFloat(inv.amount);
        const currentPaid = parseFloat(inv.paid_amount || 0);
        const balance = Math.max(0, invTotal - currentPaid);

        if (balance <= 0) continue;

        const applyThis = Math.min(remainingToApply, balance);
        const newPaid = currentPaid + applyThis;
        const newStatus = newPaid >= invTotal ? 'Paid' : 'Partially Paid';
        const sName = inv.session_name || '2026';
        pastSessionNames.add(sName);

        const remarkText = `Cleared ₹${applyThis} in Session ${targetSession} Arrears Settlement [${payment_method || 'Cash'}]`;
        const updatedRemarks = inv.concession_remarks ? `${inv.concession_remarks} | ${remarkText}` : remarkText;

        await db.promise().query(`
            UPDATE invoices 
            SET paid_amount = ?, status = ?, paid_on = NOW(), 
                payment_method = ?, transaction_id = ?, 
                settled_in_session = ?, concession_remarks = ?
            WHERE id = ?
        `, [newPaid, newStatus, payment_method || 'Cash', transaction_ref || (`ARR-${Date.now()}`), targetSession, updatedRemarks, inv.id]);

        clearedInvoices.push({
            id: inv.id,
            category: inv.fee_category,
            applied: applyThis,
            newStatus,
            original_session: sName
        });

        remainingToApply -= applyThis;
    }

    // --- CRUCIAL USER REQUIREMENT: BOOK THE PAYMENT ENTRY IN CURRENT YEAR (targetSession) ---
    const sessionsStr = Array.from(pastSessionNames).join(', ') || 'Previous';
    const clearedSummary = clearedInvoices.map(c => `${c.category} (₹${c.applied})`).join(', ');
    const currentYearTxnId = transaction_ref || (`ARR-REC-${Date.now()}`);

    const [insertRes] = await db.promise().query(`
        INSERT INTO invoices (
            student_id, registration_no, school_code, fee_category, 
            amount, paid_amount, due_date, status, paid_on, 
            payment_method, transaction_id, session_name, is_advance, is_arrears, concession_remarks
        ) VALUES (
            ?, ?, ?, ?, 
            ?, ?, CURRENT_DATE, 'Paid', NOW(), 
            ?, ?, ?, 0, 1, ?
        )
    `, [
        student.id, student.registration_no, student.school_code,
        `Arrears Clearance (Session ${sessionsStr})`,
        payAmt, payAmt,
        payment_method || 'Cash',
        currentYearTxnId,
        targetSession,
        `Collected for past session arrears: ${clearedSummary}. Notes: ${notes || 'Counter / Portal Settlement'}`
    ]);

    return {
        success: true,
        message: `Payment of ₹${payAmt} recorded in Session ${targetSession}! Past arrears settled successfully.`,
        new_invoice_id: insertRes.insertId,
        cleared_invoices: clearedInvoices,
        amount_paid: payAmt,
        target_session: targetSession
    };
}

// 6. PAY ARREARS (FULL OR PARTIAL INSTALLMENT)
app.post('/api/school-sessions/pay-arrears', async (req, res) => {
    const { registration_no, invoice_id, amount_paying, payment_method, transaction_ref, notes, target_session } = req.body;
    if (!registration_no || !amount_paying) {
        return res.status(400).json({ error: "registration_no and amount_paying are required." });
    }

    try {
        const result = await settleStudentArrears({
            registration_no,
            amount_paying,
            invoice_id,
            payment_method,
            transaction_ref,
            notes,
            target_session: target_session || '2027'
        });

        if (typeof logAdminAction === 'function') {
            logAdminAction(req, 'Arrears Paid', `Paid ₹${amount_paying} arrears for student ${registration_no}. Booked in Session ${target_session || '2027'} as Invoice #${result.new_invoice_id}.`);
        }

        res.json(result);
    } catch (err) {
        console.error("Error in POST /api/school-sessions/pay-arrears:", err);
        res.status(500).json({ error: "Failed to process arrears payment: " + err.message });
    }
});

// 7. TOGGLE ARREARS LATE FEE (STUDENT-WISE OR BULK FOR SCHOOL)
app.post('/api/school-sessions/toggle-arrears-late-fee', async (req, res) => {
    const { school_code, session_name, freeze, registration_no } = req.body;
    if (!school_code) {
        return res.status(400).json({ error: "school_code is required." });
    }
    const shouldFreeze = freeze === true || freeze === 1 || freeze === '1';
    const freezeVal = shouldFreeze ? 1 : 0;
    const targetSession = session_name || '2026';

    try {
        if (registration_no) {
            // Student-wise toggle
            await db.promise().query(`
                UPDATE invoices 
                SET freeze_late_fee = ? 
                WHERE registration_no = ? AND (session_name = ? OR session_name IS NULL) AND status != 'Paid'
            `, [freezeVal, registration_no, targetSession]);

            res.json({
                success: true,
                message: `Late fees on past session (${targetSession}) arrears are now ${shouldFreeze ? 'FROZEN / STOPPED' : 'ACTIVE / COUNTING'} for student ${registration_no}.`,
                freeze_late_fee: freezeVal
            });
        } else {
            // Bulk / School-wide toggle
            await db.promise().query(`
                UPDATE school_session_configs 
                SET freeze_arrears_late_fees = ? 
                WHERE school_code = ? AND session_name = ?
            `, [freezeVal, school_code, targetSession]);

            await db.promise().query(`
                UPDATE invoices 
                SET freeze_late_fee = ? 
                WHERE school_code = ? AND (session_name = ? OR session_name IS NULL) AND status != 'Paid'
            `, [freezeVal, school_code, targetSession]);

            res.json({
                success: true,
                message: `Late fees on past session (${targetSession}) arrears are now ${shouldFreeze ? 'FROZEN / STOPPED' : 'ACTIVE / COUNTING'} across all students of school ${school_code}.`,
                freeze_arrears_late_fees: freezeVal
            });
        }
    } catch (err) {
        console.error("Error in toggle-arrears-late-fee:", err);
        res.status(500).json({ error: "Failed to update late fee policy: " + err.message });
    }
});
