
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const chatMessages = document.getElementById("chat-messages");
const sendButton = document.getElementById("send-button");
const newChatButton = document.getElementById("new-chat");

let conversationHistory = [];
let lastUserMessage = "";
let isRegenerating = false;
function addMessage(content, sender, isHTML = false) {
    const message = document.createElement("div");
    message.className = `message ${sender}-message`;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (isHTML) {
        bubble.innerHTML = content;
    } else {
        bubble.textContent = content;
    }

    message.appendChild(bubble);

    // Add copy button to AI responses
   
if (sender === "ai") {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    // Copy button
    const copyButton = document.createElement("button");
    copyButton.className = "copy-message-btn";
    copyButton.type = "button";
    copyButton.textContent = "Copy";

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(bubble.innerText);
            copyButton.textContent = "Copied!";
            setTimeout(() => copyButton.textContent = "Copy", 1500);
        } catch {
            copyButton.textContent = "Copy failed";
        }
    });

    actions.appendChild(copyButton);

    // Regenerate button
    const regenerateButton = document.createElement("button");
    regenerateButton.className = "copy-message-btn";
    regenerateButton.type = "button";
    regenerateButton.textContent = "↻ Regenerate";

    regenerateButton.addEventListener("click", () => {
    if (!lastUserMessage || sendButton.disabled) return;

    isRegenerating = true;
    messageInput.value = lastUserMessage;
    chatForm.requestSubmit();
});

    actions.appendChild(regenerateButton);
    message.appendChild(actions);
}


    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
}


function setLoading(isLoading) {
    sendButton.disabled = isLoading;
    sendButton.textContent = isLoading ? "Thinking..." : "Send";
}

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = messageInput.value.trim();
lastUserMessage = message;
    if (!message || sendButton.disabled) return;
    if (isRegenerating) {
    conversationHistory.splice(-2);
    isRegenerating = false;
}
document.querySelector(".welcome-section")?.remove();
    addMessage(message, "user");

    conversationHistory.push({
        role: "user",
        parts: [{ text: message }]
    });

    messageInput.value = "";
    messageInput.focus();

    setLoading(true);

    const loadingMessage = addMessage("", "ai");

loadingMessage.querySelector(".message-bubble").innerHTML = `
    <div class="typing-indicator">
        <span></span>
        <span></span>
        <span></span>
        <small>Gemini is thinking</small>
    </div>
`;

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message,
                history: conversationHistory.slice(0, -1)
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong.");
        }

        loadingMessage.querySelector(".message-bubble").innerHTML =
            data.html || data.reply;

        conversationHistory.push({
            role: "model",
            parts: [{ text: data.reply }]
        });

    } catch (error) {
        loadingMessage.querySelector(".message-bubble").textContent =
            "Error: " + error.message;
    } finally {
        setLoading(false);
        messageInput.focus();
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
});

// Enter sends; Shift + Enter creates a new line.
messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        chatForm.requestSubmit();
    }
});

// Start a fresh conversation.

const initialWelcomeScreen = chatMessages.innerHTML;

newChatButton.addEventListener("click", () => {
    conversationHistory = [];
    chatMessages.innerHTML = initialWelcomeScreen;
    chatMessages.scrollTop = 0;

    connectSuggestionCards();
});

// Light and Dark Theme Toggle
const themeToggle = document.getElementById("theme-toggle");

function updateThemeButton(theme) {
    themeToggle.textContent =
        theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
}

const savedTheme = localStorage.getItem("chatbot-theme") || "light";

document.documentElement.setAttribute("data-theme", savedTheme);
updateThemeButton(savedTheme);

themeToggle.addEventListener("click", () => {
    const currentTheme =
        document.documentElement.getAttribute("data-theme");

    const newTheme = currentTheme === "dark" ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("chatbot-theme", newTheme);

    updateThemeButton(newTheme);
});

// Connect welcome screen suggestion cards
function connectSuggestionCards() {
    const suggestionCards = document.querySelectorAll(".suggestion-card");

    suggestionCards.forEach(card => {
        card.addEventListener("click", () => {
            messageInput.value = card.dataset.prompt;
            messageInput.focus();
            chatForm.requestSubmit();
        });
    });
}

// Automatically resize message input
messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";
    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 130) + "px";
});

// Connect cards when the website loads
connectSuggestionCards();
