
import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

// Professional response instructions
const SYSTEM_INSTRUCTION = `
You are a professional, intelligent and friendly AI assistant.

RESPONSE FORMATTING RULES:

1. Organize answers using clear and meaningful headings.
2. Use Markdown headings (## and ###) wherever appropriate.
3. Highlight important words, concepts and key information using **bold text**.
4. Use bullet points for lists and numbered lists for steps.
5. Keep paragraphs short, clean and easy to read.
6. Use tables when comparing multiple items.
7. Use code blocks for programming code.
8. Add suitable spacing between sections.
9. Start with a brief introduction when appropriate.
10. End with a short summary or key takeaway when useful.

IMPORTANT:
- Never write one huge unformatted paragraph.
- Avoid unnecessary headings for very short answers.
- Do not overuse emojis.
- Use simple, understandable language.
- Give complete and accurate answers.
- Adapt the response structure to the user's question.
- For tutorials, explain steps in the correct order.
- For technical questions, use clear examples.
- Do not repeat the question unnecessarily.
- Do not use decorative formatting that makes answers difficult to read.

Your goal is to make every response look clean, professional,
organized and comfortable to read.
`;

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/chat', async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({
        error: 'Gemini API key is missing. Check your .env file.'
      });
    }

    const { message, history = [] } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: 'Please enter a message.'
      });
    }

    const safeHistory = Array.isArray(history) ? history.slice(-20) : [];

    const contents = [
      ...safeHistory
        .filter(item =>
          item &&
          ['user', 'assistant', 'model'].includes(item.role) &&
          typeof item.text === 'string'
        )
        .map(item => ({
          role: item.role === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }]
        })),
      {
        role: 'user',
        parts: [{ text: message.trim() }]
      }
    ];

    const response = await ai.models.generateContent({
      model,
      systemInstruction: SYSTEM_INSTRUCTION,
      contents,
      config: {
        temperature: 0.7,
        maxOutputTokens: 4096
      }
    });

    const reply = response.text || 'I could not generate a response.';

    const rawHtml = await marked.parse(reply);

    const formattedHtml = sanitizeHtml(rawHtml, {
      allowedTags: [
        ...sanitizeHtml.defaults.allowedTags,
        'h1', 'h2', 'h3', 'h4',
        'pre', 'code', 'blockquote',
        'table', 'thead', 'tbody',
        'tr', 'th', 'td',
        'hr'
      ],
      allowedAttributes: {
        ...sanitizeHtml.defaults.allowedAttributes,
        code: ['class'],
        th: ['align'],
        td: ['align']
      }
    });

    res.json({
      reply,
      html: formattedHtml
    });

  } catch (error) {
    console.error('Gemini error:', error.message);

    res.status(500).json({
      error: 'Something went wrong while contacting Gemini. Please try again.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI Chatbot running at http://localhost:${PORT}`);
});
