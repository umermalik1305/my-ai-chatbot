
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

async function testGemini() {
  if (!process.env.GEMINI_API_KEY) {
    console.log('ERROR: Gemini API key is missing from .env');
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    console.log('Connecting to Gemini...');

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: 'Say hello in one short sentence.'
    });

    console.log('\nGemini response:');
    console.log(response.text);
    console.log('\nSUCCESS! Gemini connection is working.');
  } catch (error) {
    console.log('\nGemini connection failed.');
    console.log(error.message);
  }
}

testGemini();
