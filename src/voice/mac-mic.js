// macOS asks the user once before any app may use the microphone. Mochi asks
// at the first push-to-talk hold (never at launch), and only on a Mac.
// Returns 'ok' when the recorder may start, or 'denied' when macOS says no.
async function ensureMicAccess({ platform, getStatus, askForAccess }) {
  if (platform !== 'darwin') return 'ok'; // Windows asks through its own privacy settings
  let status;
  try { status = getStatus(); } catch { return 'denied'; }
  if (status === 'granted') return 'ok';
  if (status !== 'not-determined') return 'denied'; // 'denied', 'restricted' (parental or MDM) or unknown
  try { return (await askForAccess()) ? 'ok' : 'denied'; } catch { return 'denied'; }
}

// Which voice-error code the play window shows for a blocked microphone.
const blockedCode = (platform) => (platform === 'darwin' ? 'denied-mac' : 'denied');

module.exports = { ensureMicAccess, blockedCode };
