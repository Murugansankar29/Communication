// Gemini service wrapper for dynamic generation and evaluation
// Frontend-only implementation using Google Generative Language API
// IMPORTANT: For production, move calls to a secure backend/edge function.

export type TestType = 'speaking' | 'writing';

export interface EvaluationCriteria {
  name: string;
  score: number;
  feedback: string;
}

export interface TestResult {
  overallScore: number;
  criteria: EvaluationCriteria[];
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  motivation: string;
}

const MODEL = 'gemini-2.0-flash';
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const HARDCODED_API_KEY = 'AIzaSyBZDiZP-0zndVPQsVhMdbK8NwO5XxCsr10';

export const gemini = {
  getApiKey(): string {
    return HARDCODED_API_KEY;
  },
  ensureKey() {
    return HARDCODED_API_KEY;
  },
};

async function generateContent(prompt: string, model: string = MODEL): Promise<string> {
  const key = gemini.ensureKey();
  const res = await fetch(`${BASE_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}` , {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        { role: 'user', parts: [{ text: prompt }] }
      ]
    })
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Gemini error ${res.status}: ${text}`);
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts;
  const textOut = Array.isArray(parts)
    ? parts.map((p: any) => p?.text ?? '').join(' ').trim()
    : '';
  if (!textOut) throw new Error('Empty response from Gemini');
  return textOut;
}

export async function generateSpeakingTopicWithGemini(round: { id: number; title: string; description?: string; }): Promise<string> {
  const base = `You are generating dynamic, non-repeating prompts for an engineering students' English Speaking Test. Keep it concise, specific, and professional.`;
  let instruction = '';
  switch (round.id) {
    case 2:
      instruction = `Create 3 open-ended conversational questions about the student's interests, motivation, and experiences. No numbering needed; use bullet dashes. 40-60 words total.`;
      break;
    case 3:
      instruction = `Provide ONE concise presentation topic suitable for engineering students (e.g., teamwork, leadership, tech & education). 8-12 words, no extra text.`;
      break;
    case 4:
      instruction = `Write ONE realistic workplace scenario (2-3 sentences) requiring analysis and communication. Keep under 50 words.`;
      break;
    case 5:
      instruction = `Give ONE extempore topic/keyword that is thought-provoking but simple. 1 short phrase only.`;
      break;
    default:
      return '';
  }
  const prompt = `${base}\nRound: ${round.title}\n${instruction}`;
  const text = await generateContent(prompt);
  return text.trim();
}

export async function generateWritingPromptWithGemini(task: { title: string; description?: string; wordCount?: string; }): Promise<string> {
  const prompt = `Generate a single, specific writing prompt for an engineering students' English Writing Test.\nTask: ${task.title}\nGuidance: ${task.description ?? ''}\nTarget length: ${task.wordCount ?? ''}.\nOutput: Only the prompt text, 1-2 sentences, no preface, no quotes.`;
  const text = await generateContent(prompt);
  return text.trim();
}

export async function evaluateWithGemini(testType: TestType, responses: string[]): Promise<TestResult> {
  const criteria = testType === 'speaking'
    ? ['Fluency', 'Pronunciation', 'Clarity', 'Vocabulary', 'Confidence', 'Relevance']
    : ['Grammar', 'Sentence Structure', 'Vocabulary', 'Clarity', 'Coherence', 'Relevance'];

  const instruction = `You are a professional English language evaluator for engineering students. Analyze the following ${testType} test responses and provide a detailed evaluation.

Each response represents a different part of the test. Evaluate them holistically and score against these specific criteria for ${testType === 'speaking' ? 'speaking' : 'writing'} proficiency.

Evaluation Guidelines:
1. Focus on professional communication skills needed in engineering
2. Consider technical vocabulary usage and clarity of expression
3. Evaluate fluency and confidence in communication
4. Assess structure and organization of ideas
5. Consider appropriateness for engineering workplace communication

Return STRICT JSON ONLY (no code fences, no extra text) matching this structure:
{
  "overallScore": number, // 0-10, can use decimals (e.g., 8.5)
  "criteria": [
    {
      "name": string, // criterion name
      "score": number, // 0-10 with decimals
      "feedback": string // specific, constructive feedback
    }
  ],
  "strengths": string[], // top 3 specific strengths
  "weaknesses": string[], // 2 key areas for improvement
  "improvements": string[], // 3 specific, actionable tips for improvement
  "motivation": string
}\n\nRules:\n- criteria names must be exactly: ${criteria.join(', ')}\n- feedback: 1-2 sentences each\n- tone: encouraging, professional\n- overallScore must reflect the criteria\n`;

  const userContent = `Student responses (${testType}):\n${responses.map((r, i) => `Q${i + 1}: ${r}`).join('\n')}`;
  const raw = await generateContent(`${instruction}\n${userContent}`);

  // Attempt to extract JSON
  const jsonText = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  let parsed: TestResult;
  try {
    parsed = JSON.parse(jsonText);
    
    // Validate and normalize the result
    parsed = {
      overallScore: Number(parsed.overallScore) || 0,
      criteria: parsed.criteria?.map(c => ({
        name: String(c.name),
        score: Number(c.score) || 0,
        feedback: String(c.feedback)
      })) || [],
      strengths: (parsed.strengths || []).map(String).slice(0, 3),
      weaknesses: (parsed.weaknesses || []).map(String).slice(0, 2),
      improvements: (parsed.improvements || []).map(String).slice(0, 3),
      motivation: parsed.motivation || ''
    };

    // Ensure all required criteria are present
    const missingCriteria = criteria.filter(c => 
      !parsed.criteria.some(pc => pc.name === c)
    );
    
    if (missingCriteria.length > 0) {
      missingCriteria.forEach(name => {
        parsed.criteria.push({
          name,
          score: Math.round(parsed.overallScore),
          feedback: `Assessment for ${name} based on overall performance.`
        });
      });
    }

  } catch (e) {
    console.error('JSON parsing error:', e);
    // Try to locate JSON substring
    const m = jsonText.match(/\{[\s\S]*\}$/);
    if (m) {
      try {
        parsed = JSON.parse(m[0]);
      } catch {
        throw new Error('Failed to parse Gemini evaluation JSON');
      }
    } else {
      throw new Error('Failed to parse Gemini evaluation response');
    }
    parsed = JSON.parse(m[0]);
  }

  // Basic normalization
  parsed.overallScore = Math.max(0, Math.min(10, Number(parsed.overallScore ?? 0)));
  parsed.criteria = (parsed.criteria || []).map((c: any) => ({
    name: String(c?.name ?? ''),
    score: Math.max(0, Math.min(10, Number(c?.score ?? 0))),
    feedback: String(c?.feedback ?? ''),
  }));
  parsed.strengths = Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3).map(String) : [];
  parsed.weaknesses = Array.isArray(parsed.weaknesses) ? parsed.weaknesses.slice(0, 2).map(String) : [];
  parsed.improvements = Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 3).map(String) : [];
  parsed.motivation = String(parsed.motivation ?? '');

  return parsed;
}

export async function evaluateSpeakingTaskWithGemini(
  task: string,
  transcribedText: string,
  timeSpoken: number,
  duration: number,
  keyPoints?: string[]
): Promise<{
  clarity: number;
  confidence: number;
  content: number;
  overallScore: number;
  feedback: string;
  improvementTips: string[];
  strengths: string[];
  weaknesses: string[];
}> {
  const prompt = `You are a professional English language evaluator specializing in spoken communication assessment for engineering students.

TASK ANALYSIS:
Task Description: "${task}"
Expected Duration: ${duration} seconds (${Math.floor(duration/60)}:${(duration%60).toString().padStart(2,'0')} minutes)
Key Points to Cover: ${keyPoints?.join(', ') || 'General response expected'}

STUDENT PERFORMANCE:
Transcribed Speech: "${transcribedText}"
Actual Speaking Time: ${timeSpoken} seconds (${Math.floor(timeSpoken/60)}:${(timeSpoken%60).toString().padStart(2,'0')} minutes)
Time Utilization: ${Math.round((timeSpoken/duration)*100)}%

EVALUATION CRITERIA:
1. CLARITY (1-10): Speech clarity, pronunciation, pace, fluency, minimal filler words
2. CONFIDENCE (1-10): Speaking confidence, voice projection, continuity, natural flow
3. CONTENT (1-10): Task relevance, completeness, depth, structure, key points coverage

SCORING GUIDELINES:
- 1-3: Poor/Inadequate - Major issues, task not addressed properly
- 4-5: Below Average - Some attempt but significant gaps
- 6-7: Average/Good - Meets basic expectations with room for improvement  
- 8-9: Very Good - Strong performance with minor areas for improvement
- 10: Excellent - Outstanding performance meeting all criteria

ANALYSIS REQUIREMENTS:
1. Evaluate if the response actually addresses the given task
2. Check for task relevance and completeness
3. Assess speech quality and communication effectiveness
4. Consider time management and content depth
5. Identify specific strengths and improvement areas

Return STRICT JSON ONLY (no code fences, no extra text):
{
  "clarity": number,
  "confidence": number, 
  "content": number,
  "overallScore": number,
  "feedback": string,
  "improvementTips": string[],
  "strengths": string[],
  "weaknesses": string[]
}

Requirements:
- All scores must be integers 1-10
- overallScore should be the average of clarity, confidence, content (rounded)
- feedback: 2-3 sentences summarizing performance
- improvementTips: 3-4 specific, actionable suggestions
- strengths: 2-3 specific positive aspects
- weaknesses: 1-2 key areas needing improvement
- Be honest but constructive in evaluation`;

  try {
    const raw = await generateContent(prompt);
    const jsonText = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    
    let parsed = JSON.parse(jsonText);
    
    // Validate and normalize scores
    parsed.clarity = Math.max(1, Math.min(10, Math.round(Number(parsed.clarity) || 1)));
    parsed.confidence = Math.max(1, Math.min(10, Math.round(Number(parsed.confidence) || 1)));
    parsed.content = Math.max(1, Math.min(10, Math.round(Number(parsed.content) || 1)));
    parsed.overallScore = Math.round((parsed.clarity + parsed.confidence + parsed.content) / 3);
    
    // Ensure arrays are properly formatted
    parsed.improvementTips = Array.isArray(parsed.improvementTips) ? parsed.improvementTips.slice(0, 4) : [];
    parsed.strengths = Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3) : [];
    parsed.weaknesses = Array.isArray(parsed.weaknesses) ? parsed.weaknesses.slice(0, 2) : [];
    parsed.feedback = String(parsed.feedback || 'Performance evaluated.');
    
    return parsed;
  } catch (error) {
    console.error('Error evaluating with Gemini:', error);
    // Fallback evaluation
    const wordCount = transcribedText.trim().split(/\s+/).filter(w => w.length > 0).length;
    const hasContent = wordCount > 10;
    const timeRatio = timeSpoken / duration;
    
    return {
      clarity: hasContent ? Math.min(8, Math.max(3, Math.round(wordCount / 20))) : 2,
      confidence: hasContent && timeRatio > 0.3 ? Math.min(8, Math.max(3, Math.round(timeRatio * 10))) : 2,
      content: hasContent ? Math.min(8, Math.max(3, Math.round(wordCount / 25))) : 2,
      overallScore: hasContent ? Math.max(3, Math.round(wordCount / 30)) : 2,
      feedback: hasContent ? 'Basic response provided. Consider expanding your answer with more details.' : 'Very limited response detected. Please try speaking more clearly and for longer duration.',
      improvementTips: [
        'Practice speaking for the full allocated time',
        'Include more specific details and examples',
        'Structure your response with clear beginning, middle, and end'
      ],
      strengths: hasContent ? ['Attempted the task', 'Some content provided'] : ['Participated in the exercise'],
      weaknesses: hasContent ? ['Could be more detailed'] : ['Very brief response', 'Needs more content']
    };
  }
}
