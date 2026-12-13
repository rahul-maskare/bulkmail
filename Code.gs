/**
 * Intelligent Individual Bulk Email Sender - Backend
 * Paste into Code.gs at script.google.com
 */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Bulk Mail Studio')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Remaining Gmail sends for today (100 consumer / 1500 Workspace). */
function getRemainingQuota() {
  return MailApp.getRemainingDailyQuota();
}

/** Sender's own address, shown in the UI. */
function getSenderInfo() {
  return { email: Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() };
}

/**
 * payload = { to, cc, bcc, subject, htmlBody, senderName, attachments:[{name,mimeType,data}] }
 * Returns { success:true, timestamp } or { success:false, error }
 */
function sendIndividualEmail(payload) {
  try {
    if (!payload || !payload.to) throw new Error('Missing "To" address.');
    if (!payload.subject) throw new Error('Missing subject.');
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Daily Gmail quota exhausted.');

    var blobs = (payload.attachments || []).map(function (a) {
      return Utilities.newBlob(Utilities.base64Decode(a.data), a.mimeType || 'application/octet-stream', a.name);
    });

    var plain = String(payload.htmlBody || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/\n{3,}/g, '\n\n').trim();

    var opts = { htmlBody: payload.htmlBody, name: payload.senderName || '' };
    if (payload.cc) opts.cc = payload.cc;
    if (payload.bcc) opts.bcc = payload.bcc;
    if (blobs.length) opts.attachments = blobs;

    GmailApp.sendEmail(payload.to, payload.subject, plain, opts);
    return { success: true, timestamp: new Date().toISOString() };
  } catch (err) {
    return { success: false, error: String(err && err.message ? err.message : err) };
  }
}
