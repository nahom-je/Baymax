require('dotenv').config({ path: '.env.local' });
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const input = require('input'); // npm install input
const { NewMessage } = require('telegram/events');

const apiId = parseInt(process.env.TELEGRAM_API_ID);
const apiHash = process.env.TELEGRAM_API_HASH;
// The string session saves your login (so you don't have to log in every time)
const stringSession = new StringSession(process.env.TELEGRAM_SESSION || ""); 

// Your Baymax Bot Username
const BAYMAX_BOT_USERNAME = "@BayMaxMyPSbot";

// Array of chat IDs or usernames you want to auto-forward TO Baymax.
// E.g., ['@some_friend', '-1001234567890']
const ALLOWED_CHATS = process.env.TELEGRAM_ALLOWED_CHATS 
  ? process.env.TELEGRAM_ALLOWED_CHATS.split(',') 
  : [];

(async () => {
  console.log("Loading Baymax Auto-Forwarder...");
  
  if (!apiId || !apiHash) {
    console.error("❌ TELEGRAM_API_ID or TELEGRAM_API_HASH is missing in .env.local!");
    console.log("Please visit https://my.telegram.org to get them.");
    process.exit(1);
  }

  const client = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: 5,
  });

  await client.start({
    phoneNumber: async () => await input.text("Please enter your personal phone number (e.g. +251...): "),
    password: async () => await input.text("Please enter your Telegram 2FA password (if you have one): "),
    phoneCode: async () => await input.text("Please enter the code you received on Telegram: "),
    onError: (err) => console.log(err),
  });

  console.log("✅ Successfully logged into your personal Telegram account.");
  
  // Save this string in .env.local so you don't have to login again
  const sessionString = client.session.save();
  console.log("\n⚠️ IMPORTANT: Add the following line to your .env.local file to stay logged in:");
  console.log(`TELEGRAM_SESSION="${sessionString}"\n`);
  
  if (ALLOWED_CHATS.length === 0) {
    console.log("⚠️ No ALLOWED_CHATS defined. The forwarder is running, but won't forward anything yet.");
    console.log("To forward messages, add an environment variable like:");
    console.log("TELEGRAM_ALLOWED_CHATS=@mybestfriend,@wifes_username,-100123456789");
  } else {
    console.log(`📡 Listening for messages from: ${ALLOWED_CHATS.join(', ')}`);
  }

  // Event Listener for New Messages
  client.addEventHandler(async (event) => {
    const message = event.message;
    const chat = await message.getChat();
    
    // Check if the chat matches our allowed list
    const chatIdStr = chat.id.toString();
    const chatUsername = chat.username ? `@${chat.username}` : "";
    
    const isAllowed = ALLOWED_CHATS.includes(chatIdStr) || ALLOWED_CHATS.includes(chatUsername);
    
    if (isAllowed && !message.out) {
      console.log(`📩 New message from ${chatUsername || chat.title || chatIdStr}: forwarding to Baymax...`);
      
      try {
        // Forward the message to the Baymax Bot
        await client.forwardMessages(BAYMAX_BOT_USERNAME, {
          messages: message.id,
          fromPeer: chat.id
        });
        console.log("✅ Forwarded successfully.");
      } catch (err) {
        console.error("❌ Failed to forward message:", err.message);
      }
    }
  }, new NewMessage({}));

})();
