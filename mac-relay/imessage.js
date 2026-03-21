/**
 * AppleScript-based iMessage sender for macOS.
 * Sends text messages and file attachments via Messages.app.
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

/**
 * Send a text message via iMessage.
 */
export const sendTextMessage = async (phone, text) => {
  // Escape double quotes and backslashes in the message text
  const escapedText = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const escapedPhone = phone.replace(/"/g, '');

  const script = `
    tell application "Messages"
      set targetService to 1st account whose service type = iMessage
      set targetBuddy to participant "${escapedPhone}" of targetService
      send "${escapedText}" to targetBuddy
    end tell
  `;

  await runAppleScript(script);
  console.log(`[iMessage] Text message sent to ${phone}`);
};

/**
 * Send a file attachment via iMessage.
 */
export const sendFileMessage = async (phone, filePath) => {
  const escapedPhone = phone.replace(/"/g, '');
  // Escape any special characters in the file path
  const escapedPath = filePath.replace(/"/g, '\\"');

  const script = `
    tell application "Messages"
      set targetService to 1st account whose service type = iMessage
      set targetBuddy to participant "${escapedPhone}" of targetService
      send (POSIX file "${escapedPath}") to targetBuddy
    end tell
  `;

  await runAppleScript(script);
  console.log(`[iMessage] File sent to ${phone}: ${filePath}`);
};

/**
 * Send a report: text summary first, then PDF file attachment.
 */
export const sendReport = async (phone, summaryText, pdfFilePath) => {
  // Send text summary first
  await sendTextMessage(phone, summaryText);

  // Small delay to ensure message order
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Send PDF attachment
  await sendFileMessage(phone, pdfFilePath);
};
