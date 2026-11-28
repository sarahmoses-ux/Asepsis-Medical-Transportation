// A provider integration consumes only this allowlisted envelope after approval.
export function notificationEnvelope(event,reference,audience) {
  if (!['acknowledgment','confirmation','reminder','admin-inbox'].includes(event)) throw new Error('Unknown event')
  if (!['passenger','staff'].includes(audience)) throw new Error('Unknown audience')
  return {event,reference,audience}
}
