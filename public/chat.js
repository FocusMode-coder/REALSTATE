const messages = document.getElementById("chat-messages");
const input = document.getElementById("chat-input");
const sendBtn = document.getElementById("chat-send");
const toggleBtn = document.getElementById("chat-toggle");
const panel = document.getElementById("chat-panel");

if (toggleBtn && panel) {
  toggleBtn.addEventListener("click", () => {
    panel.classList.toggle("open");
  });
}

async function sendMessage() {
  const text = input.value.trim();
  if (!text) return;

  appendMessage("user", text);
  input.value = "";

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });

    const data = await res.json();
    const reply = data.reply || data.error || "I'm here to help.";
    appendMessage("bot", reply);
  } catch (err) {
    appendMessage("bot", "There was a connection problem. Please try again.");
  }
}

function appendMessage(type, text) {
  if (!messages) return;
  const div = document.createElement("div");
  div.className = `msg ${type}`;
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

if (sendBtn) {
  sendBtn.addEventListener("click", sendMessage);
}

if (input) {
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });
}

// 🚀 SISTEMA ANTI-SLEEP DESDE EL CLIENTE
// Solo se ejecuta si detecta que está en producción
function initKeepAliveClient() {
  // Detectar si estamos en Render por el hostname
  if (window.location.hostname.includes('onrender.com')) {
    console.log('🚀 Iniciando keep-alive client para Render...');
    
    // Ping cada 12 minutos desde el cliente
    setInterval(async () => {
      try {
        const response = await fetch('/health');
        if (response.ok) {
          console.log(`🔄 Client keep-alive ping successful - ${new Date().toLocaleTimeString()}`);
        }
      } catch (error) {
        console.log(`❌ Client keep-alive ping failed: ${error.message}`);
      }
    }, 12 * 60 * 1000); // 12 minutos
  }
}

// Iniciar el sistema cuando la página cargue
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(initKeepAliveClient, 30000); // Esperar 30 segundos después de cargar
});