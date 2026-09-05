/**
 * AppleScript-based iMessage sender for macOS.
 * Sends text messages via Messages.app.
 */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Execute an AppleScript string.
 */
const runAppleScript = async (script) => {
  const { stdout, stderr } = await execFileAsync('osascript', ['-e', script], {
    timeout: 30000,
  });
  if (stderr) {
    console.warn('[iMessage] AppleScript stderr:', stderr);
  }
  return stdout.trim();
};

const escapeAppleScriptString = (value) =>
  value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

/**
 * Send a text message via iMessage.
 */
export const sendTextMessage = async (phone, text) => {
  const escapedText = escapeAppleScriptString(text);
  const escapedPhone = escapeAppleScriptString(phone);

  const script = `
    tell application "Messages"
      set targetService to 1st account whose service type = iMessage
      set targetBuddy to participant "${escapedPhone}" of targetService
      send "${escapedText}" to targetBuddy
    end tell
  `;

  await runAppleScript(script);
  console.log('[iMessage] Text message sent');
};

/**
 * Send a report: summary text first, then the report link.
 * iMessage will generate a link preview for the URL.
 */
export const sendReport = async (phone, summaryText, reportUrl) => {
  // Send text summary first
  await sendTextMessage(phone, summaryText);

  // Small delay to ensure message order
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Send report link (iMessage generates a link preview)
  await sendTextMessage(phone, reportUrl);
};
