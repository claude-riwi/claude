// FLUJO CHATBOT: [1] Abre/cierra panel -> [2] Normaliza pregunta -> [3] Busca coincidencia en bankKnowledge -> [4] Renderiza respuesta en #chatbot-messages.

// ============================================
// BANCO DIGITAL CLAUDE - ASISTENTE VIRTUAL
// ============================================

// Elementos del chatbot
const chatbotToggle = document.getElementById("chatbot-toggle");
const chatbotHeaderButton = document.getElementById("chatbot-header-button");
const chatbotPanel = document.getElementById("chatbot-panel");
const chatbotClose = document.getElementById("chatbot-close");
const chatbotMinimize = document.getElementById("chatbot-minimize");

const chatbotForm = document.getElementById("chatbot-form");
const chatbotInput = document.getElementById("chatbot-input");
const chatbotMessages = document.getElementById("chatbot-messages");
const chatbotSuggestions = document.getElementById("chatbot-suggestions");
const chatbotNewChat = document.getElementById("chatbot-new-chat");

// ============================================
// ABRIR Y CERRAR EL CHATBOT
// ============================================

function openChatbot() {
    chatbotPanel.classList.remove("hidden");
    chatbotPanel.classList.add("flex");

    chatbotPanel.setAttribute("aria-hidden", "false");
    chatbotToggle.setAttribute("aria-expanded", "true");

    chatbotInput.focus();
}

function closeChatbot() {
    chatbotPanel.classList.add("hidden");
    chatbotPanel.classList.remove("flex");

    chatbotPanel.setAttribute("aria-hidden", "true");
    chatbotToggle.setAttribute("aria-expanded", "false");
}

chatbotToggle.addEventListener("click", openChatbot);
chatbotHeaderButton.addEventListener("click", openChatbot);
chatbotClose.addEventListener("click", closeChatbot);
chatbotMinimize.addEventListener("click", closeChatbot);

// ============================================
// NORMALIZAR TEXTO
// ============================================

function normalizeText(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[¿?¡!,.;:]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

// ============================================
// BASE DE CONOCIMIENTOS DEL BANCO
// ============================================

const bankKnowledge = [

    {
        keywords: [
            "crear cuenta",
            "crear una cuenta",
            "registrarme",
            "como me registro",
            "quiero registrarme",
            "hacer registro",
            "registro de usuario"
        ],
        response: `
            <p class="font-semibold text-[#072146]">¡Crear tu cuenta es sencillo!</p>
            <p class="mt-2">Sigue estos pasos:</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>En la pantalla de inicio, pulsa <strong>Crear cuenta</strong>.</li>
                <li>Escribe tu nombre completo.</li>
                <li>Ingresa tu número de documento.</li>
                <li>Selecciona tu fecha de nacimiento.</li>
                <li>Escribe tu correo electrónico y teléfono.</li>
                <li>Crea una contraseña de mínimo 8 caracteres.</li>
                <li>Pulsa <strong>Crear cuenta</strong> para enviar el formulario.</li>
            </ol>
            <p class="mt-2">¡Y listo! Recuerda completar todos los campos obligatorios.</p>
        `
    },

    {
        keywords: [
            "requisitos",
            "requisitos de registro",
            "que necesito para registrarme",
            "datos para registrarme",
            "documentos para registrarme",
            "que datos pide el registro"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Requisitos para registrarte</p>
            <p class="mt-2">El formulario solicita estos seis datos:</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Nombre completo.</li>
                <li>Número de documento.</li>
                <li>Fecha de nacimiento.</li>
                <li>Correo electrónico válido.</li>
                <li>Número de teléfono.</li>
                <li>Contraseña de mínimo 8 caracteres.</li>
            </ol>
            <p class="mt-2">Todos los campos son obligatorios.</p>
        `
    },

    {
        keywords: [
            "iniciar sesion",
            "como inicio sesion",
            "como ingreso",
            "entrar al banco",
            "ingresar al banco",
            "login",
            "acceder a mi cuenta"
        ],
        response: `
            <p class="font-semibold text-[#072146]">¿Cómo iniciar sesión?</p>
            <p class="mt-2">Solo necesitas dos datos:</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>En la pantalla principal, localiza el formulario <strong>Bienvenido</strong>.</li>
                <li>Escribe tu número de documento.</li>
                <li>Escribe tu contraseña.</li>
                <li>Presiona <strong>Iniciar sesión</strong>.</li>
            </ol>
            <p class="mt-2">Si tus datos son correctos, ingresarás a tu cuenta.</p>
        `
    },

    {
        keywords: [
            "datos para iniciar sesion",
            "que necesito para ingresar",
            "que datos necesito para entrar",
            "documento y contraseña",
            "datos de acceso"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Datos para iniciar sesión</p>
            <p class="mt-2">El formulario de inicio de sesión solamente solicita:</p>
            <ul class="mt-2 list-disc space-y-1 pl-5">
                <li>Número de documento.</li>
                <li>Contraseña.</li>
            </ul>
            <p class="mt-2">No necesitas volver a ingresar tu nombre, correo o teléfono.</p>
        `
    },

    {
        keywords: [
            "contrasena minimo",
            "longitud de contrasena",
            "caracteres de contrasena",
            "cuantos caracteres",
            "contrasena de 8",
            "requisito de contrasena"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Requisito de contraseña</p>
            <p class="mt-2">Tu contraseña debe tener como mínimo <strong>8 caracteres</strong>.</p>
            <p class="mt-2">Procura utilizar una contraseña segura y no compartirla con nadie.</p>
            <p class="mt-2">Nunca escribas tu contraseña en este chat.</p>
        `
    },

    {
        keywords: [
            "fecha de nacimiento",
            "fecha nacimiento",
            "para que piden mi fecha",
            "edad para registrarme"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Fecha de nacimiento</p>
            <p class="mt-2">El formulario de registro solicita tu fecha de nacimiento.</p>
            <p class="mt-2">Debes seleccionarla en el campo correspondiente utilizando el calendario.</p>
            <p class="mt-2">No compartas tu fecha completa ni otros datos personales en esta conversación.</p>
        `
    },

    {
        keywords: [
            "correo",
            "correo electronico",
            "email",
            "mi correo",
            "correo para registrarme"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Correo electrónico</p>
            <p class="mt-2">Durante el registro debes ingresar un correo electrónico válido.</p>
            <p class="mt-2">Por ejemplo, el campo muestra el formato:</p>
            <p class="mt-1 font-semibold text-[#004481]">ejemplo@correo.com</p>
            <p class="mt-2">No necesitas escribir tu correo en este chat.</p>
        `
    },

    {
        keywords: [
            "telefono",
            "numero de telefono",
            "celular",
            "numero celular"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Número de teléfono</p>
            <p class="mt-2">El formulario de registro solicita un número de teléfono.</p>
            <p class="mt-2">Escribe el dato en el campo <strong>Teléfono</strong> del formulario.</p>
            <p class="mt-2">No compartas tu número personal en esta conversación.</p>
        `
    },

    {
        keywords: [
            "documento",
            "numero de documento",
            "cedula",
            "identificacion"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Número de documento</p>
            <p class="mt-2">Tu número de documento se solicita tanto durante el registro como al iniciar sesión.</p>
            <p class="mt-2">En el registro debes escribirlo en el campo <strong>Número de documento</strong>.</p>
            <p class="mt-2">En el inicio de sesión lo utilizarás junto con tu contraseña.</p>
            <p class="mt-2">Por seguridad, no escribas tu número completo aquí.</p>
        `
    },

    {
        keywords: [
            "olvide mi contrasena",
            "olvidé mi contraseña",
            "recuperar contraseña",
            "recuperar acceso",
            "no recuerdo mi clave"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Recuperación de contraseña</p>
            <p class="mt-2">Todavía no tengo información confirmada sobre el procedimiento de recuperación de contraseña.</p>
            <p class="mt-2">No compartas tu contraseña actual ni códigos de verificación en este chat.</p>
        `
    },

    {
        keywords: [
            "hola",
            "buenos dias",
            "buenas tardes",
            "buenas noches",
            "hey"
        ],
        response: `
            <p class="font-semibold text-[#072146]">¡Hola! 👋 Soy Claude.</p>
            <p class="mt-2">Tu asistente virtual de Banco Digital Claude.</p>
            <p class="mt-2">Puedo ayudarte con el registro, el inicio de sesión y las funcionalidades del banco.</p>
            <p class="mt-2">¿Qué necesitas saber?</p>
        `
    },

    {
        keywords: [
            "gracias",
            "muchas gracias",
            "te agradezco"
        ],
        response: `
            <p class="font-semibold text-[#072146]">¡Con mucho gusto! 💙</p>
            <p class="mt-2">Estoy aquí para ayudarte con Banco Digital Claude.</p>
        `
    },

    {
        keywords: [
            "consultar saldo",
            "ver mi saldo",
            "cuanto dinero tengo",
            "saldo"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Consultar tu saldo</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Inicia sesión en el banco.</li>
                <li>Entra a la sección <strong>Inicio</strong>.</li>
                <li>Busca el resumen de tus productos bancarios.</li>
                <li>Allí podrás consultar los saldos de tus cuentas.</li>
            </ol>
        `
    },

    {
        keywords: [
            "mis cuentas",
            "consultar cuentas",
            "ver mis cuentas",
            "cuentas bancarias"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Consultar tus cuentas</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Inicia sesión.</li>
                <li>Abre la sección <strong>Cuentas</strong>.</li>
                <li>Revisa los productos registrados.</li>
                <li>Selecciona una cuenta para consultar su detalle.</li>
            </ol>
        `
    },

    {
        keywords: [
            "abrir cuenta bancaria",
            "nueva cuenta",
            "abrir una cuenta de ahorros",
            "cuenta corriente"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Abrir una cuenta bancaria</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Inicia sesión.</li>
                <li>Entra a <strong>Cuentas</strong>.</li>
                <li>Busca el formulario <strong>Abrir una nueva cuenta</strong>.</li>
                <li>Selecciona Cuenta de Ahorros o Cuenta Corriente.</li>
                <li>Pulsa <strong>Abrir cuenta</strong>.</li>
            </ol>
            <p class="mt-2">La nueva cuenta se crea con saldo inicial de cero.</p>
        `
    },

    {
        keywords: [
            "bloquear cuenta",
            "desbloquear cuenta",
            "bloqueo de cuenta",
            "desbloqueo"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Bloquear o desbloquear una cuenta</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Inicia sesión.</li>
                <li>Entra a <strong>Cuentas</strong>.</li>
                <li>Selecciona la cuenta que deseas administrar.</li>
                <li>Pulsa <strong>Bloquear cuenta</strong> o <strong>Desbloquear cuenta</strong>.</li>
                <li>Confirma la operación.</li>
            </ol>
        `
    },

    {
        keywords: [
            "transferencia entre mis cuentas",
            "transferir entre cuentas",
            "transferencia a terceros",
            "transferir dinero",
            "hacer una transferencia",
            "enviar dinero"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Realizar una transferencia</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Inicia sesión.</li>
                <li>Abre <strong>Operaciones</strong>.</li>
                <li>Selecciona el tipo de transferencia.</li>
                <li>Selecciona la cuenta de origen.</li>
                <li>Indica la cuenta de destino y el monto.</li>
                <li>Verifica los datos y confirma.</li>
            </ol>
            <p class="mt-2">Ambas cuentas deben estar activas y debes tener saldo suficiente.</p>
        `
    },

    {
        keywords: [
            "deposito",
            "depositar",
            "ingresar dinero"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Depósitos</p>
            <p class="mt-2">Puedes consultar las opciones disponibles desde la sección <strong>Operaciones</strong>, después de iniciar sesión.</p>
            <p class="mt-2">El asistente no puede realizar depósitos por ti.</p>
        `
    },

    {
        keywords: [
            "retiro",
            "retirar dinero",
            "sacar dinero"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Retiros</p>
            <p class="mt-2">Entra a <strong>Operaciones</strong> después de iniciar sesión y consulta las opciones disponibles.</p>
            <p class="mt-2">El asistente no puede realizar retiros por ti.</p>
        `
    },

    {
        keywords: [
            "historial",
            "movimientos",
            "transacciones",
            "ver movimientos"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Consultar movimientos</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5">
                <li>Inicia sesión.</li>
                <li>Abre la sección <strong>Historial</strong>.</li>
                <li>Consulta los movimientos registrados.</li>
            </ol>
        `
    },

    {
        keywords: [
            "horarios",
            "horario",
            "canales de atencion",
            "servicio al cliente"
        ],
        response: `
            <p class="font-semibold text-[#072146]">Atención al cliente</p>
            <p class="mt-2">Banco Digital Claude es un prototipo académico. No tenemos horarios ni canales telefónicos reales configurados.</p>
            <p class="mt-2">Puedo orientarte sobre el funcionamiento de la plataforma.</p>
        `
    }
];

// ============================================
// PROTECCIÓN DE INFORMACIÓN SENSIBLE
// ============================================

function containsSensitiveInformation(message) {

    const text = normalizeText(message);

    const patterns = [

        // Contraseñas escritas junto con su valor
        /\b(mi contrasena|mi clave|mi password|mi pin)\s*(es|:|-)?\s*\S+/i,

        // Códigos de seguridad con su valor
        /\b(cvv|cvc|otp|token|codigo de seguridad|codigo de verificacion)\s*(es|:|-)?\s*\w+/i,

        // Números de tarjetas
        /\b(?:\d[ -]?){13,19}\b/,

        // Documento o cuenta acompañados del número
        /\b(documento|cedula|cuenta bancaria|numero de cuenta)\s*(es|:|-)?\s*\d{5,20}\b/,

        // Correo electrónico personal
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,

        // Teléfonos de 10 o más dígitos
        /\b(?:\+?\d[\s-]?){10,}\b/
    ];

    return patterns.some(pattern => pattern.test(message));
}

// ============================================
// DETECTAR SOLICITUD DE ATENCIÓN HUMANA
// ============================================

function requestsHumanAttention(message) {
    const phrases = [
        "hablar con una persona",
        "quiero un asesor",
        "necesito un asesor",
        "hablar con un asesor",
        "atencion humana",
        "hablar con alguien",
        "no puedes ayudarme",
        "atencion al cliente",
        "contactar con un asesor"
    ];

    return phrases.some(phrase => message.includes(phrase));
}

// ============================================
// BUSCAR RESPUESTA
// ============================================

function getBotResponse(message) {

    const normalizedMessage = normalizeText(message);

    // Evitar consultas fuera del banco
    const bankKeywords = [
        "banco", "cuenta", "saldo", "transferencia",
        "dinero", "contrasena", "clave", "registro",
        "registrar", "sesion", "ingresar", "documento",
        "deposito", "retiro", "historial", "movimientos",
        "operaciones", "bloquear", "desbloquear",
        "tarjeta", "asesor", "atencion", "servicio",
        "claude", "correo", "telefono", "fecha",
        "edad", "login", "registrarme", "ingresar"
    ];

    const isBankRelated = bankKeywords.some(keyword =>
        normalizedMessage.includes(keyword)
    );

    const isGreeting = /^(hola|buenos dias|buenas tardes|buenas noches|hey)\b/.test(normalizedMessage);

    const isThanks = /^(gracias|muchas gracias|te agradezco)\b/.test(normalizedMessage);

    if (!isBankRelated && !isGreeting && !isThanks) {
        return `
            <p class="font-semibold text-[#072146]">¡Hola! Soy Claude. 💙</p>
            <p class="mt-2">Mi función es ayudarte exclusivamente con Banco Digital Claude.</p>
            <p class="mt-2">Puedo responder preguntas sobre registro, inicio de sesión, cuentas y operaciones bancarias.</p>
        `;
    }

    // Buscar la respuesta más relacionada
    for (const item of bankKnowledge) {

        const found = item.keywords.some(keyword => {
            const normalizedKeyword = normalizeText(keyword);
            return normalizedMessage.includes(normalizedKeyword);
        });

        if (found) {
            return item.response;
        }
    }

    return `
        <p class="font-semibold text-[#072146]">Quiero ayudarte con tu consulta.</p>
        <p class="mt-2">Todavía no tengo una respuesta específica para esa pregunta.</p>
        <p class="mt-2">Puedo orientarte sobre:</p>
        <ul class="mt-2 list-disc space-y-1 pl-5">
            <li>Registro de usuarios.</li>
            <li>Inicio de sesión.</li>
            <li>Requisitos de registro.</li>
            <li>Cuentas bancarias.</li>
            <li>Transferencias y operaciones.</li>
            <li>Historial de movimientos.</li>
        </ul>
        <p class="mt-2">Intenta preguntarme de otra manera.</p>
    `;
}

// ============================================
// MOSTRAR MENSAJES
// ============================================

function addUserMessage(message) {

    const messageElement = document.createElement("div");
    messageElement.className = "flex justify-end";

    const bubble = document.createElement("div");
    bubble.className = "max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-br from-[#315E91] to-[#004481] px-4 py-3 text-sm leading-5 text-white shadow-md";

    // El mensaje del usuario nunca se interpreta como HTML
    bubble.textContent = message;

    messageElement.appendChild(bubble);
    chatbotMessages.appendChild(messageElement);

    scrollToLatestMessage();
}

function addBotMessage(message) {

    const messageElement = document.createElement("div");
    messageElement.className = "flex items-end gap-2";

    const avatar = document.createElement("div");
    avatar.className = "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white bg-gradient-to-br from-[#E9E3FF] to-[#B9DDF4] text-sm shadow-sm";
    avatar.textContent = "🤖";

    const bubble = document.createElement("div");
    bubble.className = "max-w-[85%] rounded-2xl rounded-bl-sm border border-[#E8E4F5] bg-white/90 px-4 py-3 text-sm leading-5 text-gray-600 shadow-sm";

    // Solo se insertan respuestas HTML escritas en esta base de conocimientos
    bubble.innerHTML = message;

    messageElement.appendChild(avatar);
    messageElement.appendChild(bubble);

    chatbotMessages.appendChild(messageElement);

    scrollToLatestMessage();
}

function scrollToLatestMessage() {
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

// ============================================
// INDICADOR DE ESCRITURA
// ============================================

function showTypingIndicator() {

    const indicator = document.createElement("div");

    indicator.id = "chatbot-typing";
    indicator.className = "flex items-center gap-2 pl-10";

    indicator.innerHTML = `
        <div class="rounded-full border border-[#E8E4F5] bg-white px-4 py-3 shadow-sm">
            <span class="flex gap-1">
                <span class="h-2 w-2 animate-bounce rounded-full bg-[#004481]"></span>
                <span class="h-2 w-2 animate-bounce rounded-full bg-[#004481] [animation-delay:150ms]"></span>
                <span class="h-2 w-2 animate-bounce rounded-full bg-[#004481] [animation-delay:300ms]"></span>
            </span>
        </div>
    `;

    chatbotMessages.appendChild(indicator);
    scrollToLatestMessage();

    return indicator;
}


// ============================================
// PROCESAR MENSAJES
// ============================================

function sendMessage(message) {

    const cleanMessage = message.trim();

    if (!cleanMessage) return;

    // Revisar información sensible antes de mostrar el mensaje
    if (containsSensitiveInformation(cleanMessage)) {

        addBotMessage(`
            <p class="font-semibold text-[#072146]">🔒 Protejamos tu información.</p>
            <p class="mt-2">Tu mensaje parece contener información personal o bancaria sensible.</p>
            <p class="mt-2">Por seguridad, no compartas contraseñas, códigos de verificación, números completos de tarjetas, documentos ni datos bancarios privados.</p>
            <p class="mt-2">No necesito esos datos para ayudarte. Escribe nuevamente tu pregunta sin incluir información confidencial.</p>
        `);

        chatbotInput.value = "";
        return;
    }

    addUserMessage(cleanMessage);
    chatbotInput.value = "";

    const typingIndicator = showTypingIndicator();

    setTimeout(() => {

        typingIndicator.remove();

        const normalizedMessage = normalizeText(cleanMessage);

        // Atención al cliente
        if (requestsHumanAttention(normalizedMessage)) {

            addBotMessage(`
                <p class="font-semibold text-[#072146]">
                    ¡Claro! Estamos aquí para ayudarte. 💙
                </p>

                <p class="mt-2">
                    Puedes comunicarte con nuestro equipo de atención al cliente.
                </p>

                <div class="mt-4 rounded-2xl border border-[#004481]/10 bg-[#EAF3FC] p-4">
                    <p class="text-xs font-semibold uppercase tracking-wider text-[#315E91]">
                        Línea de atención al cliente
                    </p>

                    <p class="mt-2 text-2xl font-bold tracking-wider text-[#004481]">
                        000 000 0000
                    </p>

                    <p class="mt-2 text-xs text-gray-500">
                        Número ficticio utilizado únicamente para la demostración del prototipo.
                    </p>
                </div>

                <p class="mt-3 text-sm">
                    Recuerda no compartir contraseñas, códigos de seguridad ni información bancaria confidencial.
                </p>
            `);

        } else {

            // Respuestas de la base de conocimientos del banco
            const response = getBotResponse(cleanMessage);
            addBotMessage(response);
        }

    }, 900);
}

// ============================================
// FORMULARIO DE ENVÍO
// ============================================

chatbotForm.addEventListener("submit", (event) => {

    event.preventDefault();

    sendMessage(chatbotInput.value);
});

// ============================================
// PREGUNTAS RÁPIDAS
// ============================================

chatbotSuggestions.addEventListener("click", (event) => {

    const button = event.target.closest("[data-question]");

    if (!button) return;

    sendMessage(button.dataset.question);
});

// ============================================
// NUEVA CONVERSACIÓN
// ============================================

function resetConversation() {

    chatbotMessages.innerHTML = "";

    addBotMessage(`
        <p class="font-semibold text-[#072146]">¡Hola de nuevo! 👋</p>
        <p class="mt-2">Comencemos una nueva conversación.</p>
        <p class="mt-2">¿En qué puedo ayudarte con Banco Digital Claude?</p>
    `);

    chatbotInput.value = "";
}

chatbotNewChat.addEventListener("click", resetConversation);
