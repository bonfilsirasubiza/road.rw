export function downloadBookingReceipt(booking = {}) {
  const reference = booking.reference || booking.referenceCode || 'TICKET'
  const title = booking.title || booking.name || 'Booking Confirmation'
  const location = booking.location || booking.locationName || booking.venue || 'See booking details'
  const date = booking.date || booking.dateLabel || booking.startsAt || 'Scheduled date'
  const bookedBy = booking.bookedBy || booking.userName || 'ROAD Member'
  const status = booking.status || 'Confirmed'

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Booking Confirmation - ${escapeHtml(reference)}</title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:40px;color:#1e293b;background:#f8fafc}
.ticket{max-width:520px;margin:0 auto;background:#fff;border-radius:16px;border:1px solid #e2e8f0;padding:32px;box-shadow:0 4px 12px rgba(0,0,0,.05)}
.header{text-align:center;border-bottom:2px dashed #e2e8f0;padding-bottom:20px;margin-bottom:20px}
.brand{font-size:22px;font-weight:800;color:#e11d48;margin-bottom:4px}
.status{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#059669;background:#ecfdf5;display:inline-block;padding:4px 12px;border-radius:999px;margin-top:8px}
.ref{background:#f1f5f9;padding:12px;border-radius:12px;text-align:center;margin:18px 0;font-family:monospace;font-weight:700;font-size:16px;letter-spacing:1.5px}
.row{display:flex;justify-content:space-between;gap:12px;margin-bottom:10px;font-size:14px}
.label{color:#64748b;font-weight:500}.value{font-weight:700;text-align:right}
.footer{text-align:center;margin-top:26px;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:14px}
@media print{body{padding:0;background:#fff}.ticket{border:none;box-shadow:none}}
</style>
</head>
<body>
  <div class="ticket">
    <div class="header"><div class="brand">ROAD.rw</div><h2 style="margin:8px 0 0;font-size:20px">${escapeHtml(title)}</h2><div class="status">${escapeHtml(status)}</div></div>
    <div class="ref">REF: ${escapeHtml(reference)}</div>
    <div class="row"><span class="label">Location</span><span class="value">${escapeHtml(location)}</span></div>
    <div class="row"><span class="label">Date &amp; Time</span><span class="value">${escapeHtml(String(date))}</span></div>
    <div class="row"><span class="label">Booked By</span><span class="value">${escapeHtml(bookedBy)}</span></div>
    <div class="footer"><p style="margin:0 0 4px">Please present this receipt or reference code upon arrival.</p><p style="margin:0">© ROAD Platform</p></div>
  </div>
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`

  const w = window.open('', '_blank', 'noopener,noreferrer,width=720,height=900')
  if (!w) return false
  w.document.open()
  w.document.write(html)
  w.document.close()
  return true
}

function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

export default downloadBookingReceipt
