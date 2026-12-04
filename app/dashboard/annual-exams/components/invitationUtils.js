/**
 * Shared formatting and URL helpers for Examiner Invitation & Appointment Letter modals.
 */

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getOrdinalSuffix(day) {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}

export function formatOrdinalShortDate(rawInput) {
  if (!rawInput) return 'As Scheduled';
  const str = String(rawInput).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let day, monthIdx, year;
  if (isoMatch) {
    year = Number(isoMatch[1]);
    monthIdx = Number(isoMatch[2]) - 1;
    day = Number(isoMatch[3]);
  } else {
    const parsed = new Date(str);
    if (isNaN(parsed.getTime())) return str;
    day = parsed.getDate();
    monthIdx = parsed.getMonth();
    year = parsed.getFullYear();
  }
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return str;
  return `${day}${getOrdinalSuffix(day)} ${SHORT_MONTHS[monthIdx]}, ${year}`;
}

function parseTimeMinutes(rawTime) {
  if (!rawTime) return null;
  const match = String(rawTime).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const ampm = match[3] ? match[3].toUpperCase() : null;
  if (mins < 0 || mins > 59 || hours > 23) return null;
  if (ampm) {
    if (hours === 12) hours = ampm === 'AM' ? 0 : 12;
    else if (ampm === 'PM' && hours < 12) hours += 12;
  }
  return hours * 60 + mins;
}

export function formatTime12h(rawTime) {
  if (!rawTime) return '10:00 AM';
  const str = String(rawTime).trim();
  const match = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return str;
  let hours = Number(match[1]);
  const mins = String(match[2]).padStart(2, '0');
  let period = match[3] ? match[3].toUpperCase() : null;
  if (!period) {
    period = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
  } else if (hours === 0) {
    hours = 12;
  }
  return `${String(hours).padStart(2, '0')}:${mins} ${period}`;
}

export function calculateExamHoursDisplay(startTime, endTime) {
  const startMins = parseTimeMinutes(startTime);
  const endMins = parseTimeMinutes(endTime);
  if (startMins !== null && endMins !== null && endMins > startMins) {
    const diff = endMins - startMins;
    const hrs = Math.floor(diff / 60);
    const remMins = diff % 60;
    const parts = [];
    if (hrs > 0) parts.push(`${hrs} ${hrs === 1 ? 'Hour' : 'Hours'}`);
    if (remMins > 0) parts.push(`${remMins} Mins`);
    return `${parts.join(' ')} (${formatTime12h(startTime)} – ${formatTime12h(endTime)})`;
  }
  return 'As Per Schedule';
}

function appendDistinctLocation(baseText, addition) {
  const base = String(baseText || '').trim();
  const extra = String(addition || '').trim();
  if (!extra) return base;
  if (!base) return extra;
  if (base.toLowerCase().includes(extra.toLowerCase())) return base;
  return `${base}, ${extra}`;
}

function formatPhoneDisplay(rawPhone) {
  if (!rawPhone) return '';
  let digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return String(rawPhone).trim();
}

export function deriveDutyInvitationFields(duty) {
  if (!duty) {
    return {
      var2_centre: 'CFAC Designated Centre',
      var3_date: 'As Scheduled',
      var4_time: '10:00 AM',
      pdf_venue: 'Designated Examination Centre Premises',
      pdf_hours: 'As Per Schedule',
      pdf_coordinator: 'CFAC Exam Coordination Cell (011 6926 9860)'
    };
  }

  const cName = duty.center_name || duty.school_name || 'Designated Centre';
  const centreText = appendDistinctLocation(cName, duty.city);
  const dateText = duty.exam_date ? formatOrdinalShortDate(duty.exam_date) : 'As Scheduled';
  const timeText = duty.start_time ? formatTime12h(duty.start_time) : '10:00 AM';

  let venueText = '';
  if (duty.venue_name) {
    venueText = appendDistinctLocation(duty.venue_name, duty.center_address);
  } else if (duty.center_address) {
    venueText = appendDistinctLocation(duty.center_address, duty.city);
  } else {
    venueText = centreText;
  }

  const hoursText = calculateExamHoursDisplay(duty.start_time || '10:00', duty.end_time);

  const coordName = String(duty.contact_person || duty.principal_name || '').trim();
  const coordPhone = formatPhoneDisplay(duty.contact_phone || duty.school_contact_phone);
  let coordText = 'CFAC Exam Coordination Cell (011 6926 9860)';
  if (coordName && coordPhone) coordText = `${coordName} (${coordPhone})`;
  else if (coordName) coordText = coordName;
  else if (coordPhone) coordText = `Centre Coordinator (${coordPhone})`;

  return {
    var2_centre: centreText,
    var3_date: dateText,
    var4_time: timeText,
    pdf_venue: venueText,
    pdf_hours: hoursText,
    pdf_coordinator: coordText
  };
}

export function buildCustomVariablesPayload(modalState) {
  return {
    var1: modalState.var1_name || '',
    var2: modalState.var2_centre || '',
    var3: modalState.var3_date || '',
    var4: modalState.var4_time || '',
    venue: modalState.pdf_venue || '',
    exam_hours: modalState.pdf_hours || '',
    coordinator: modalState.pdf_coordinator || ''
  };
}

export function buildAppointmentLetterPreviewUrl(examinerId, modalState, apiBase = 'https://cfac.in/api') {
  const cleanBase = apiBase.replace(/\/+$/, '');
  const params = new URLSearchParams({
    duty_id: modalState.selectedDutyId || '',
    var1: modalState.var1_name || '',
    var2: modalState.var2_centre || '',
    var3: modalState.var3_date || '',
    var4: modalState.var4_time || '',
    venue: modalState.pdf_venue || '',
    exam_hours: modalState.pdf_hours || '',
    coordinator: modalState.pdf_coordinator || ''
  });
  return `${cleanBase}/exam-ops/examiners/${examinerId}/appointment-letter?${params.toString()}`;
}
