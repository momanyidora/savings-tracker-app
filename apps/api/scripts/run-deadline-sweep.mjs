const apiUrl = process.env.SAVEMATE_API_URL?.replace(/\/$/, '');
const secret = process.env.CRON_SECRET;
if (!apiUrl || !secret) throw new Error('SAVEMATE_API_URL and CRON_SECRET are required');

const response = await fetch(`${apiUrl}/api/v1/cron/deadline-sweep`, {
  method: 'POST',
  headers: { 'X-Cron-Secret': secret },
});
if (!response.ok) throw new Error(`Deadline sweep failed (${response.status}): ${await response.text()}`);
console.log('Deadline sweep complete');
