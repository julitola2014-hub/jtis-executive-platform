/**
 * Web3Forms Email Dispatch Service for Julitola Management System
 * Official Access Key: 20107076-572e-41f0-b94a-8bf0a83ffb4a
 * Dispatches real-time email notifications to the administrator whenever
 * any form is filled and submitted across the entire application.
 */

export const WEB3FORMS_ACCESS_KEY = '20107076-572e-41f0-b94a-8bf0a83ffb4a';
export const ADMIN_NOTIFICATION_EMAIL = 'julitola2014@gmail.com';

export interface Web3FormSubmissionData {
  formType: 
    | 'Student Enrollment'
    | 'Parent Complaint'
    | 'Operational Issue'
    | 'HOD Daily Report'
    | 'Incident Log'
    | 'Continuous Improvement'
    | 'School Achievement'
    | 'Fleet Route / Maintenance'
    | 'Finance & Tuition'
    | 'HOD Expense Voucher'
    | 'General Contact & Direct Message';
  subject: string;
  name: string;
  email: string;
  message: string;
  priority?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  details?: Record<string, any>;
}

export interface Web3FormResult {
  success: boolean;
  message: string;
}

/**
 * Dispatches an email notification via Web3Forms API.
 * Uses client-side fetch with FormData, and includes a DOM form fallback.
 */
export async function sendWeb3FormNotification(
  data: Web3FormSubmissionData
): Promise<Web3FormResult> {
  const timestamp = new Date().toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'medium',
  });

  // Format detailed key-value metadata into clean email readable blocks
  let detailsText = '';
  if (data.details && Object.keys(data.details).length > 0) {
    detailsText = '\n\n--------------------------------------------\nSUBMISSION DETAILS & METRICS:\n--------------------------------------------\n' +
      Object.entries(data.details)
        .filter(([_, val]) => val !== undefined && val !== null && val !== '')
        .map(([key, val]) => `• ${key}: ${typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val)}`)
        .join('\n');
  }

  const composedMessage = `Form Type: ${data.formType}
Submitted By: ${data.name || 'Julitola Management System'}
Contact Email: ${data.email || ADMIN_NOTIFICATION_EMAIL}
Priority Level: ${data.priority || 'NORMAL'}
Timestamp: ${timestamp}

--------------------------------------------
MESSAGE & SUMMARY:
--------------------------------------------
${data.message}${detailsText}

--------------------------------------------
Julitola International Schools Operations Management
Automated notification powered by Web3Forms`;

  const payload = {
    access_key: WEB3FORMS_ACCESS_KEY,
    name: data.name || 'Julitola Operations',
    email: data.email || ADMIN_NOTIFICATION_EMAIL,
    subject: `[Julitola ${data.formType}] ${data.subject}`,
    message: composedMessage,
    from_name: `Julitola Management (${data.formType})`,
  };

  // Rule 1, 2, 3: Direct database persistence link via /api/form-submission
  try {
    fetch('/api/form-submission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        formType: data.formType,
        subject: data.subject,
        submittedBy: data.name,
        contactEmail: data.email,
        message: data.message,
        priority: data.priority,
        details: data.details,
      }),
    }).catch((apiErr) => console.warn('[FormSubmission Sync Notice]:', apiErr));
  } catch (syncErr) {
    // Non-blocking
  }

  try {
    // 1. Primary method: Fetch API with JSON (Official Web3Forms recommendation)
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await response.json().catch(() => null);

    if (response.ok && json && json.success !== false) {
      console.log(`[Web3Forms Success] Email sent for ${data.formType}:`, json);
      return {
        success: true,
        message: json.message || 'Email notification successfully delivered to your inbox!',
      };
    } else {
      console.warn(`[Web3Forms API warning] Response not OK, attempting fallback:`, json);
      // Fall through to fallback
    }
  } catch (err) {
    console.warn(`[Web3Forms fetch error] Attempting DOM form submission fallback:`, err);
  }

  // 2. Fallback method: Dynamic DOM Form Submission via hidden iframe
  try {
    const iframeName = `web3forms_iframe_${Date.now()}`;
    const iframe = document.createElement('iframe');
    iframe.name = iframeName;
    iframe.style.display = 'none';
    document.body.appendChild(iframe);

    const form = document.createElement('form');
    form.action = 'https://api.web3forms.com/submit';
    form.method = 'POST';
    form.target = iframeName;
    form.style.display = 'none';

    const addInput = (name: string, value: string) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    };

    addInput('access_key', WEB3FORMS_ACCESS_KEY);
    addInput('name', payload.name);
    addInput('email', payload.email);
    addInput('subject', payload.subject);
    addInput('message', payload.message);
    addInput('from_name', payload.from_name);

    document.body.appendChild(form);
    form.submit();

    // Clean up DOM after dispatch
    setTimeout(() => {
      try {
        document.body.removeChild(form);
        document.body.removeChild(iframe);
      } catch (_) {}
    }, 4000);

    return {
      success: true,
      message: 'Email dispatched via Web3Forms direct form protocol!',
    };
  } catch (domErr: any) {
    console.error(`[Web3Forms All Methods Failed]:`, domErr);
    return {
      success: false,
      message: domErr?.message || 'Unable to dispatch email notification.',
    };
  }
}
