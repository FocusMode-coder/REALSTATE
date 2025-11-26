require("dotenv").config();
const express = require("express");
const path = require("path");
const nodemailer = require("nodemailer");
const https = require('https');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3000;

// 🚀 SISTEMA ANTI-SLEEP CORREGIDO PARA RENDER
const RENDER_URL = process.env.RENDER_URL || `http://localhost:${PORT}`;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Función anti-sleep mejorada usando módulos nativos de Node.js
function keepAlive() {
  const pingInterval = IS_PRODUCTION ? 8 * 60 * 1000 : 2 * 60 * 1000; // 8 min en prod, 2 min en dev
  
  console.log(`🚀 INICIANDO SISTEMA ANTI-SLEEP...`);
  console.log(`🔧 Modo: ${IS_PRODUCTION ? 'PRODUCCIÓN' : 'DESARROLLO'}`);
  console.log(`🎯 URL objetivo: ${RENDER_URL}`);
  console.log(`⏰ Intervalo de ping: ${pingInterval / 60000} minutos`);
  
  setInterval(() => {
    const startTime = Date.now();
    const url = new URL(`${RENDER_URL}/health`);
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: '/health',
      method: 'GET',
      timeout: 25000
    };

    const client = url.protocol === 'https:' ? https : http;
    
    const req = client.request(options, (res) => {
      const responseTime = Date.now() - startTime;
      console.log(`✅ Keep-alive ping exitoso: ${res.statusCode} (${responseTime}ms) - ${new Date().toLocaleTimeString()}`);
    });

    req.on('error', (error) => {
      console.log(`❌ Keep-alive ping falló: ${error.message} - ${new Date().toLocaleTimeString()}`);
    });

    req.on('timeout', () => {
      console.log(`⏰ Keep-alive ping timeout - ${new Date().toLocaleTimeString()}`);
      req.destroy();
    });

    req.end();
  }, pingInterval);
}

// Iniciar el sistema anti-sleep inmediatamente después de que el servidor esté listo
setTimeout(() => {
  keepAlive();
}, 30 * 1000); // 30 segundos después del inicio

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: false, // true for 465, false for other ports like 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Verificar la configuración SMTP al iniciar
transporter.verify(function(error, success) {
  if (error) {
    console.log('❌ Error en configuración SMTP:', error);
  } else {
    console.log('✅ Servidor SMTP listo para enviar emails');
  }
});

// Simple rule-based reply generator (no external APIs)
function getTemplateReply(message) {
  const text = (message || "").toLowerCase();

  // 1) Buyer intent
  if (text.includes("comprar") || text.includes("buy")) {
    return (
      "¡Genial que estés pensando en comprar casa! 🏡\n\n" +
      "To help you properly I need a few quick details:\n" +
      "1) City or area where you are looking.\n" +
      "2) Approximate budget range (e.g. 400k–700k).\n" +
      "3) Type of property: house, condo or multi-family.\n" +
      "4) If you already have a loan pre-approval or are planning to pay cash.\n\n" +
      "Send these answers in one message and I'll prepare 2–3 concrete options for you."
    );
  }

  // 2) Seller intent
  if (text.includes("vender") || text.includes("sell") || text.includes("listing")) {
    return (
      "Perfect, I can help you sell your property 📈\n\n" +
      "To give you a realistic estimate I need:\n" +
      "1) Approximate address (or at least city and neighborhood).\n" +
      "2) Property type (house, condo, multi-family, land).\n" +
      "3) Current condition: remodeled, original, or needs work.\n" +
      "4) Any deadline you have to sell.\n\n" +
      "With that info I can outline a strategy and a suggested price range."
    );
  }

  // 3) Rental intent
  if (text.includes("alquilar") || text.includes("rent") || text.includes("renta")) {
    return (
      "Let's find you a good rental 🏙️\n\n" +
      "Please tell me:\n" +
      "1) City / area where you want to live.\n" +
      "2) Monthly budget.\n" +
      "3) Move-in date.\n" +
      "4) Number of bedrooms you need.\n\n" +
      "With that I can send you options that match your situation."
    );
  }

  // 4) Financing / loans
  if (
    text.includes("credito") ||
    text.includes("crédito") ||
    text.includes("loan") ||
    text.includes("financi") ||
    text.includes("preaprob")
  ) {
    return (
      "Financing is a key step 💳\n\n" +
      "Recommended order:\n" +
      "1) Decide a comfortable monthly payment range.\n" +
      "2) Talk to a loan officer for pre-approval.\n" +
      "3) With your approval range, we look for properties that actually make sense.\n\n" +
      "If you want, tell me:\n" +
      "• City where you want to buy.\n" +
      "• Approximate budget.\n" +
      "And I'll help you figure out the type of property that fits you best."
    );
  }

  // 5) Default reply (first contact / generic)
  return (
    "Hi, I'm Luciano's assistant for Real Estate 👋\n\n" +
    "To help you properly, please send in ONE message:\n" +
      "1) Are you looking to BUY, SELL or RENT?\n" +
      "2) City / area you are interested in.\n" +
      "3) Approximate budget.\n" +
      "4) Any deadline you have (move-in, sale, etc.).\n\n" +
      "With that info I can guide you and Luciano will follow up with you personally."
  );
}

// Función reusable para enviar emails
async function sendEmail({name, phone, address, message}) {
  console.log('🔄 Intentando enviar email...');
  console.log('📧 Configuración:', {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    user: process.env.EMAIL_USER,
    to: process.env.EMAIL_TO
  });

  const emailContent = `
🏡 NUEVO CONTACTO - REAL ESTATE LEADS

Nombre: ${name}
Teléfono: ${phone}
Dirección de la propiedad: ${address}
Mensaje: ${message}

Recibido el: ${new Date().toLocaleString('es-ES', { timeZone: 'America/Los_Angeles' })}
  `;

  try {
    console.log('📨 Enviando email a:', process.env.EMAIL_TO);
    
    const result = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_TO,
      subject: `🏡 Nuevo Lead: ${name} - ${address}`,
      text: emailContent,
      html: emailContent.replace(/\n/g, '<br>')
    });
    
    console.log('✅ EMAIL ENVIADO EXITOSAMENTE!');
    console.log('📍 Message ID:', result.messageId);
    return true;
    
  } catch (error) {
    console.error('❌ ERROR ENVIANDO EMAIL:');
    console.error('Mensaje de error:', error.message);
    console.error('Código de error:', error.code);
    console.error('Error completo:', error);
    return false;
  }
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// View engine setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Routes for pages
app.get("/", (req, res) => {
  res.render("index");
});

app.get("/thanks", (req, res) => {
  res.render("thanks");
});

// Lead form submission handler
app.post("/lead", async (req, res) => {
  try {
    const { name, phone, email, address, reason } = req.body;

    // Validate required fields
    if (!name || !phone || !address) {
      return res.status(400).send('Missing required fields: name, phone, and address are required.');
    }

    // Prepare lead data
    const leadData = {
      name: name.trim(),
      phone: phone.trim(),
      email: email ? email.trim() : '',
      address: address.trim(),
      reason: reason ? reason.trim() : ''
    };

    // Send email notification
    await sendEmail({
      name: leadData.name,
      phone: leadData.phone,
      address: leadData.address,
      message: leadData.reason
    });

    // Redirect to thank you page
    res.redirect('/thanks');

  } catch (error) {
    console.error('Lead submission error:', error);
    res.status(500).send('There was an error processing your submission. Please try again.');
  }
});

// Ruta POST /contact que devuelve JSON
app.post("/contact", async (req, res) => {
  try {
    const { name, phone, address, message } = req.body;

    // Validar campos requeridos
    if (!name || !phone || !address) {
      return res.status(400).json({ 
        success: false, 
        error: 'Faltan campos requeridos: name, phone y address son obligatorios.' 
      });
    }

    // Enviar email usando la función sendEmail
    const emailSent = await sendEmail({
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      message: message ? message.trim() : 'Sin mensaje adicional'
    });

    if (emailSent) {
      res.json({ success: true });
    } else {
      res.json({ success: false });
    }

  } catch (error) {
    console.error('Contact submission error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Test route para verificar email
app.get("/test-email", async (req, res) => {
  console.log('🧪 PROBANDO CONFIGURACIÓN DE EMAIL...');
  
  try {
    const testResult = await sendEmail({
      name: "Test User",
      phone: "555-1234",
      address: "123 Test Street, Los Angeles",
      message: "Este es un email de prueba para verificar la configuración"
    });
    
    if (testResult) {
      res.json({ success: true, message: "Email de prueba enviado exitosamente!" });
    } else {
      res.json({ success: false, message: "Error enviando email de prueba" });
    }
  } catch (error) {
    console.error('Error en test de email:', error);
    res.json({ success: false, message: "Error: " + error.message });
  }
});

// Health check endpoint mejorado para evitar sleep mode
app.get('/health', (req, res) => {
  const healthData = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  };
  
  console.log(`💚 Health check - ${new Date().toLocaleTimeString()}`);
  res.status(200).json(healthData);
});

// Endpoint adicional para wake-up externo
app.get('/wake-up', (req, res) => {
  console.log(`⏰ Wake-up ping recibido - ${new Date().toLocaleTimeString()}`);
  res.status(200).json({ 
    message: 'Server is awake!', 
    timestamp: new Date().toISOString() 
  });
});

// 🧪 TEST: Endpoint para verificar el sistema anti-sleep
app.get('/test-keep-alive', (req, res) => {
  const keepAliveStatus = {
    enabled: ENABLE_KEEP_ALIVE,
    mode: IS_PRODUCTION ? 'PRODUCCIÓN' : 'DESARROLLO',
    target_url: RENDER_URL,
    ping_interval: IS_PRODUCTION ? '10 minutos' : '2 minutos',
    server_uptime: `${Math.floor(process.uptime() / 60)} minutos`,
    next_ping: 'En progreso...',
    test_timestamp: new Date().toISOString()
  };
  
  console.log('🧪 Test keep-alive solicitado:', keepAliveStatus);
  
  res.json({
    message: '🚀 Sistema Anti-Sleep Status',
    status: keepAliveStatus,
    instructions: {
      local_test: 'Visita /health para simular un ping',
      production_ready: ENABLE_KEEP_ALIVE && RENDER_URL !== `http://localhost:${PORT}`
    }
  });
});

// Chat route with template-based responses
app.post("/api/chat", (req, res) => {
  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const reply = getTemplateReply(message);
    return res.json({ reply });
  } catch (error) {
    console.error("Chat assistant error:", error);
    return res
      .status(500)
      .json({ error: "There was an internal error in the assistant. Please try again later." });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});