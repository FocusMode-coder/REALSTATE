/**
 * Telegram Bot Messaging Module
 * Sends messages to a Telegram chat using the Bot API
 */

const TELEGRAM_BOT_TOKEN = "8418779641:AAGkKqYQyOkm2KPkMxRqUJHxSMYHdCKgHmU";
const TELEGRAM_CHAT_ID = 7613460488;
const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

/**
 * Sends a message to the configured Telegram chat
 * @param {string} text - The message text to send
 * @returns {Promise<boolean>} - Returns true if successful, false if failed
 */
async function sendTelegramMessage(text) {
  if (!text || typeof text !== 'string') {
    console.error('Telegram Error: Message text is required and must be a string');
    return false;
  }

  try {
    const response = await fetch(TELEGRAM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: text,
        parse_mode: 'HTML'
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Telegram API Error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData
      });
      return false;
    }

    const result = await response.json();
    console.log('Telegram message sent successfully:', result.result.message_id);
    return true;

  } catch (error) {
    console.error('Telegram Network Error:', {
      message: error.message,
      name: error.name,
      stack: error.stack
    });
    return false;
  }
}

// Example usage - uncomment to test
// sendTelegramMessage("FocusMode test message ✔️");

module.exports = {
  sendTelegramMessage
};