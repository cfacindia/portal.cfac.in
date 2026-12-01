// app/school-portal/whatsapp/novamsgClient.js

/**
 * Resolves the NovaMsg API Base URL dynamically.
 * Works on both localhost (port 5000) and live production (https://novamsg-api.cfac.in).
 */
export function getNovaMsgApiBase() {
    if (typeof window !== 'undefined') {
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isLocal) {
            return process.env.NEXT_PUBLIC_NOVAMSG_API_URL || 'http://localhost:5000';
        }
    }
    return process.env.NEXT_PUBLIC_NOVAMSG_API_URL || 'https://novamsg-api.cfac.in';
}

/**
 * Resolves the NovaMsg Frontend Web Portal Base URL.
 */
export function getNovaMsgPortalBase() {
    if (typeof window !== 'undefined') {
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isLocal) {
            return process.env.NEXT_PUBLIC_NOVAMSG_URL || 'http://localhost:3000';
        }
    }
    return process.env.NEXT_PUBLIC_NOVAMSG_URL || 'https://novamsg.cfac.in';
}

/**
 * Fetches the school's live WhatsApp Business Gateway and Wallet balance.
 */
export async function getSchoolWhatsAppStatus(schoolCode) {
    if (!schoolCode) return { isConnected: false, balance: 0 };
    const tenantId = `cfac_${schoolCode}`;
    const base = getNovaMsgApiBase();

    try {
        const res = await fetch(`${base}/api/school/overview-stats?tenantId=${encodeURIComponent(tenantId)}&schoolCode=${encodeURIComponent(schoolCode)}`);
        if (!res.ok) {
            return { isConnected: false, balance: 0, error: `Gateway returned HTTP ${res.status}` };
        }
        const json = await res.json();
        if (json.success && json.data) {
            return {
                isConnected: Boolean(json.data.waba?.isConnected),
                phone: json.data.waba?.phoneIdMasked || 'No Number Connected',
                rawPhone: json.data.waba?.rawPhone || '',
                balance: typeof json.data.wallet?.balance === 'number' ? json.data.wallet.balance : 0,
                schoolName: json.data.tenant?.schoolName || '',
                tier: json.data.waba?.tier || 'TIER_2K',
                status: json.data.waba?.status || 'NOT_CONNECTED'
            };
        }
        return { isConnected: false, balance: 0 };
    } catch (e) {
        return { isConnected: false, balance: 0, error: e.message };
    }
}

/**
 * Sends an official pre-approved fee payment reminder via Meta WhatsApp Cloud API.
 * Automatically charges the school's NovaMsg wallet (₹0.40) and logs to Live Inbox and Delivery Reports.
 */
export async function sendOfficialWhatsAppFeeReminder({
    schoolCode,
    schoolName = '',
    student,
    feeBreakdown,
    phone
}) {
    if (!schoolCode) return { success: false, error: 'School code is missing.' };
    const tenantId = `cfac_${schoolCode}`;
    const base = getNovaMsgApiBase();

    // 1. Sanitize recipient mobile number (priority: explicit phone parameter, then overridePhone, then student record)
    const rawPhone = (
        phone ||
        student?.overridePhone ||
        student?.phone ||
        student?.contact_phone || 
        student?.guardian_phone || 
        student?.mobile || 
        student?.contact_number || 
        student?.whatsapp_number || 
        ''
    ).replace(/\D/g, '');

    if (!rawPhone || rawPhone.length < 10) {
        return { success: false, error: 'No valid 10-digit mobile number registered for this student.' };
    }

    const cleanTo = rawPhone.length === 10 ? `+91${rawPhone}` : (rawPhone.startsWith('+') ? rawPhone : `+${rawPhone}`);

    // 2. Prepare Meta template variables
    const parentName = student.guardian_name || student.father_name || student.father || student.mother_name || 'Parent';
    const studentName = student.name || student.student_name || 'Student';
    const totalAmount = feeBreakdown?.totalAmount ? String(Math.round(feeBreakdown.totalAmount)) : '0';

    let dueDateStr = '15th of this month';
    if (feeBreakdown?.nearestDueDate) {
        try {
            dueDateStr = new Date(feeBreakdown.nearestDueDate).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        } catch (e) {}
    }

    // Pre-approved Meta Template: fee_payment_direct_link
    // {{1}} = Parent Name, {{2}} = Student Name, {{3}} = Amount, {{4}} = Due Date, {{5}} = Final Avoid Date
    const templateName = 'fee_payment_direct_link';
    const variables = [
        parentName,
        studentName,
        totalAmount,
        dueDateStr,
        dueDateStr
    ];

    const bodyPreview = `Tuition fee reminder for ${studentName}: Outstanding balance of INR ${totalAmount} is due on ${dueDateStr}.`;
    const contactId = `cnt_${rawPhone.slice(-10)}`;

    try {
        const res = await fetch(`${base}/api/messages/send-template`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tenantId,
                recipientNumber: cleanTo,
                templateName,
                variables,
                bodyPreview,
                contactId,
                studentName,
                parentName
            })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            return {
                success: false,
                error: data.error || `WhatsApp gateway error (HTTP ${res.status})`
            };
        }

        return {
            success: true,
            wamId: data.wamId || data.id,
            recipient: cleanTo,
            amount: totalAmount,
            data
        };
    } catch (err) {
        return {
            success: false,
            error: `Network error reaching WhatsApp Gateway: ${err.message}`
        };
    }
}

/**
 * Sends official academic circular / schedule notice via Meta WhatsApp Cloud API.
 */
export async function sendOfficialWhatsAppNotice({
    schoolCode,
    student,
    type = 'notice', // 'notice' | 'schedule'
    customMessage = '',
    phone
}) {
    if (!schoolCode) return { success: false, error: 'School code is missing.' };
    const tenantId = `cfac_${schoolCode}`;
    const base = getNovaMsgApiBase();

    const rawPhone = (
        phone ||
        student?.overridePhone ||
        student?.phone ||
        student?.contact_phone || 
        student?.guardian_phone || 
        student?.mobile || 
        student?.contact_number || 
        student?.whatsapp_number || 
        ''
    ).replace(/\D/g, '');

    if (!rawPhone || rawPhone.length < 10) {
        return { success: false, error: 'No valid 10-digit mobile number found.' };
    }

    const cleanTo = rawPhone.length === 10 ? `+91${rawPhone}` : (rawPhone.startsWith('+') ? rawPhone : `+${rawPhone}`);
    const parentName = student.guardian_name || student.father_name || 'Parent';
    const studentName = student.name || 'Student';

    let templateName = 'school_circular_notice';
    let variables = [
        parentName,
        customMessage ? customMessage.slice(0, 200) : 'Classes and academic sessions are proceeding as per standard schedule.',
        'Monday'
    ];

    if (type === 'schedule') {
        templateName = 'exam_timetable_notice';
        const course = student.class_grade || student.course || student.stream || 'Annual Assessment';
        variables = [
            parentName,
            course,
            'the upcoming week',
            '10:00 AM',
            'Main Campus Hall'
        ];
    }

    const contactId = `cnt_${rawPhone.slice(-10)}`;

    try {
        const res = await fetch(`${base}/api/messages/send-template`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tenantId,
                recipientNumber: cleanTo,
                templateName,
                variables,
                bodyPreview: customMessage || `Notice for ${studentName}`,
                contactId,
                studentName,
                parentName
            })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            return {
                success: false,
                error: data.error || `WhatsApp gateway error (HTTP ${res.status})`
            };
        }

        return {
            success: true,
            wamId: data.wamId || data.id,
            recipient: cleanTo,
            data
        };
    } catch (err) {
        return {
            success: false,
            error: `Network error connecting to WhatsApp API: ${err.message}`
        };
    }
}
