import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(req: NextRequest) {
    try {
        const { messages, userId } = await req.json();

        if (!messages || messages.length === 0) {
            return NextResponse.json({ error: 'No messages provided' }, { status: 400 });
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const history = messages.map((m: any) => `${m.role === 'user' ? 'User' : 'MindGuard AI'}: ${m.content}`).join('\n');

        const prompt = `
            You are a lead clinical supervisor for MindGuard AI, an advanced mental health platform.
            Analyze the following therapy session transcript and provide:
            1. A concise clinical summary of the session (3-4 sentences).
            2. 3-5 concrete, actionable wellness suggestions for the user.
            3. An overall assessment of the session's tone and progress.

            Transcript:
            ${history}

            Respond in JSON format:
            {
                "summary": "...",
                "suggestions": ["...", "..."],
                "assessment": "..."
            }
        `;

        const result = await model.generateContent(prompt);
        const text = result.response.text().replace(/```json|```/g, '').trim();
        const report = JSON.parse(text);

        return NextResponse.json({ success: true, report });
    } catch (error) {
        console.error('Session Summary Error:', error);
        return NextResponse.json({ error: 'Failed to generate summary' }, { status: 500 });
    }
}
