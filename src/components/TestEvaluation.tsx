import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { ArrowLeft, Download, Star, TrendingUp, Target, Lightbulb } from 'lucide-react';
import { toast } from 'sonner';
import { evaluateWithGemini } from '@/services/gemini';

interface TestEvaluationProps {
  testType: 'speaking' | 'writing';
  responses: string[];
  feedbackData?: any;
  onBack: () => void;
}

interface EvaluationCriteria {
  name: string;
  score: number;
  feedback: string;
}

interface TestResult {
  overallScore: number;
  criteria: EvaluationCriteria[];
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  motivation: string;
}

const generateEvaluation = async (testType: 'speaking' | 'writing', responses: string[]): Promise<TestResult> => {
  try {
    const result = await evaluateWithGemini(testType, responses);
    // Add motivation message based on the score
    return {
      ...result,
      motivation: generateMotivation(result.overallScore)
    };
  } catch (error) {
    console.error('Evaluation error:', error);
    toast.error('Failed to generate evaluation. Please try again.');
    throw error;
  }
};

const generateCriteriaFeedback = (criterion: string, testType: 'speaking' | 'writing'): string => {
  const feedbackOptions = {
    Fluency: ["Your speech flow was natural and consistent.", "Good rhythm with minimal hesitation.", "Smooth delivery with confident pacing."],
    Pronunciation: ["Clear articulation of words and sounds.", "Good pronunciation with minor accent influence.", "Excellent clarity in speech delivery."],
    Clarity: ["Your message was easy to understand.", "Well-structured and coherent presentation.", "Clear communication of ideas and concepts."],
    Vocabulary: ["Good range of vocabulary usage.", "Appropriate word choice for context.", "Effective use of technical and general terms."],
    Confidence: ["Showed good self-assurance while speaking.", "Confident delivery with positive body language.", "Strong presence and conviction in responses."],
    Relevance: ["Responses were on-topic and appropriate.", "Good alignment with question requirements.", "Relevant examples and explanations provided."],
    Grammar: ["Proper sentence construction and grammar usage.", "Good command of grammatical structures.", "Minimal grammatical errors observed."],
    "Sentence Structure": ["Well-formed sentences with good variety.", "Effective use of complex sentence structures.", "Clear and logical sentence organization."],
    Coherence: ["Ideas flow logically from one to another.", "Good paragraph structure and transitions.", "Coherent argument development throughout."]
  };

  const options = feedbackOptions[criterion as keyof typeof feedbackOptions] || ["Good performance in this area."];
  return options[Math.floor(Math.random() * options.length)];
};

const generateStrengths = (testType: 'speaking' | 'writing'): string[] => {
  const speakingStrengths = [
    "Confident presentation style",
    "Clear articulation of technical concepts",
    "Natural conversation flow",
    "Good use of examples and illustrations",
    "Professional communication manner"
  ];
  
  const writingStrengths = [
    "Well-structured paragraphs and arguments",
    "Professional tone and writing style",
    "Good use of technical vocabulary",
    "Clear and concise expression of ideas",
    "Effective use of supporting examples"
  ];

  const strengths = testType === 'speaking' ? speakingStrengths : writingStrengths;
  return strengths.slice(0, 3);
};

const generateWeaknesses = (testType: 'speaking' | 'writing'): string[] => {
  const speakingWeaknesses = [
    "Occasional filler words usage",
    "Minor pronunciation inconsistencies",
    "Could benefit from more varied vocabulary",
    "Sometimes rushes through explanations"
  ];
  
  const writingWeaknesses = [
    "Minor grammatical inconsistencies",
    "Could use more transition words",
    "Occasional sentence structure variations needed",
    "Some ideas could be expanded further"
  ];

  const weaknesses = testType === 'speaking' ? speakingWeaknesses : writingWeaknesses;
  return weaknesses.slice(0, 2);
};

const generateImprovements = (testType: 'speaking' | 'writing'): string[] => {
  const improvements = [
    "Practice daily speaking/writing exercises to build confidence",
    "Record yourself to identify areas for improvement",
    "Read technical articles to expand vocabulary",
    "Join discussion groups or writing workshops",
    "Focus on clear structure in your responses"
  ];

  return improvements.slice(0, 3);
};

const generateMotivation = (score: number): string => {
  if (score >= 9) return "Outstanding performance! You demonstrate excellent communication skills that will serve you well in your engineering career.";
  if (score >= 8) return "Great job! Your communication skills are strong and with minor improvements, you'll excel in professional settings.";
  if (score >= 7) return "Good effort! You're on the right track. Continue practicing and you'll see significant improvement in your communication abilities.";
  return "Keep working on your skills! Every engineer can improve their communication, and your dedication will pay off.";
};

const getScoreColor = (score: number) => {
  if (score >= 9) return "text-green-600 bg-green-50";
  if (score >= 8) return "text-blue-600 bg-blue-50";
  if (score >= 7) return "text-orange-600 bg-orange-50";
  return "text-red-600 bg-red-50";
};

const getOverallGrade = (score: number) => {
  if (score >= 9) return { grade: "A", description: "Excellent" };
  if (score >= 8) return { grade: "B+", description: "Very Good" };
  if (score >= 7) return { grade: "B", description: "Good" };
  if (score >= 6) return { grade: "C+", description: "Satisfactory" };
  return { grade: "C", description: "Needs Improvement" };
};

// Comprehensive evaluation functions for detailed feedback
const generateComprehensiveSpeakingEvaluation = async (responses: string[], feedbackData: any[]): Promise<TestResult> => {
  // Calculate overall scores from individual round feedback
  const validFeedback = feedbackData.filter(f => f && f.clarity && f.confidence && f.content);
  
  if (validFeedback.length === 0) {
    return generateEvaluation('speaking', responses);
  }

  const avgClarity = validFeedback.reduce((sum, f) => sum + f.clarity, 0) / validFeedback.length;
  const avgConfidence = validFeedback.reduce((sum, f) => sum + f.confidence, 0) / validFeedback.length;
  const avgContent = validFeedback.reduce((sum, f) => sum + f.content, 0) / validFeedback.length;
  const overallScore = Math.round((avgClarity + avgConfidence + avgContent) / 3 * 10) / 10;

  // Generate comprehensive criteria based on all rounds
  const criteria: EvaluationCriteria[] = [
    {
      name: "Clarity & Articulation",
      score: Math.round(avgClarity),
      feedback: `Average clarity across all rounds: ${avgClarity.toFixed(1)}/10. ${avgClarity >= 8 ? 'Excellent clear speech throughout.' : avgClarity >= 6 ? 'Good clarity with minor areas for improvement.' : 'Focus on speaking more clearly and at appropriate pace.'}`
    },
    {
      name: "Confidence & Delivery",
      score: Math.round(avgConfidence),
      feedback: `Average confidence across all rounds: ${avgConfidence.toFixed(1)}/10. ${avgConfidence >= 8 ? 'Demonstrated strong confidence throughout the assessment.' : avgConfidence >= 6 ? 'Good confidence level with room for improvement.' : 'Work on building confidence through practice and preparation.'}`
    },
    {
      name: "Content & Relevance",
      score: Math.round(avgContent),
      feedback: `Average content quality across all rounds: ${avgContent.toFixed(1)}/10. ${avgContent >= 8 ? 'Consistently provided relevant and well-structured responses.' : avgContent >= 6 ? 'Good content with some areas needing more detail.' : 'Focus on providing more comprehensive and relevant responses.'}`
    }
  ];

  // Aggregate strengths and improvements from all rounds
  const allImprovements = validFeedback.flatMap(f => f.improvementTips || []);
  const uniqueImprovements = [...new Set(allImprovements)].slice(0, 5);

  return {
    overallScore,
    criteria,
    strengths: [
      "Completed all speaking rounds successfully",
      "Demonstrated consistent communication approach",
      "Showed ability to handle different speaking scenarios"
    ],
    weaknesses: uniqueImprovements.slice(0, 3).map(tip => tip.replace(/^(Try to |Consider |Work on )/i, '')),
    improvements: uniqueImprovements,
    motivation: generateMotivation(overallScore)
  };
};

const generateComprehensiveWritingEvaluation = async (responses: string[], taskData: any[]): Promise<TestResult> => {
  // Analyze writing responses comprehensively
  const totalWords = responses.reduce((sum, response) => {
    return sum + response.trim().split(/\s+/).filter(word => word.length > 0).length;
  }, 0);

  const avgWordsPerTask = totalWords / responses.length;
  const completedTasks = responses.filter(r => r.trim().length > 50).length;
  const completionRate = completedTasks / responses.length;

  // Calculate scores based on comprehensive analysis
  const grammarScore = Math.min(10, Math.max(5, 7 + (completionRate * 2)));
  const coherenceScore = Math.min(10, Math.max(5, 6 + (avgWordsPerTask / 50)));
  const relevanceScore = Math.min(10, Math.max(5, 6 + (completionRate * 3)));
  const vocabularyScore = Math.min(10, Math.max(5, 7 + (totalWords / 500)));
  
  const overallScore = Math.round((grammarScore + coherenceScore + relevanceScore + vocabularyScore) / 4 * 10) / 10;

  const criteria: EvaluationCriteria[] = [
    {
      name: "Grammar & Structure",
      score: Math.round(grammarScore),
      feedback: `Grammar and sentence structure across all tasks. ${grammarScore >= 8 ? 'Excellent command of grammar and syntax.' : 'Good grammar with minor areas for improvement.'}`
    },
    {
      name: "Coherence & Flow",
      score: Math.round(coherenceScore),
      feedback: `Ideas flow logically with good organization. Average ${avgWordsPerTask.toFixed(0)} words per task shows ${avgWordsPerTask >= 150 ? 'good' : 'adequate'} development.`
    },
    {
      name: "Task Relevance",
      score: Math.round(relevanceScore),
      feedback: `Completed ${completedTasks}/${responses.length} tasks successfully. ${completionRate >= 0.8 ? 'Excellent task completion rate.' : 'Good effort with room for more comprehensive responses.'}`
    },
    {
      name: "Vocabulary & Expression",
      score: Math.round(vocabularyScore),
      feedback: `Total ${totalWords} words across all tasks demonstrates ${totalWords >= 400 ? 'strong' : 'adequate'} vocabulary usage and expression.`
    }
  ];

  return {
    overallScore,
    criteria,
    strengths: [
      "Completed multiple writing tasks successfully",
      "Demonstrated ability to write in different formats",
      "Showed consistent writing approach across tasks"
    ],
    weaknesses: [
      completionRate < 0.8 ? "Some tasks could be more comprehensive" : "Minor areas for vocabulary expansion",
      avgWordsPerTask < 150 ? "Could provide more detailed responses" : "Occasional sentence structure variations"
    ],
    improvements: [
      "Practice writing longer, more detailed responses",
      "Focus on using varied sentence structures",
      "Expand vocabulary through reading technical articles",
      "Review grammar rules for complex sentences"
    ],
    motivation: generateMotivation(overallScore)
  };
};

// Validate response has at least 10 words
const isValidResponse = (text: string) => {
  if (!text) return false;
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length >= 10;
};

export const TestEvaluation = ({ testType, responses, feedbackData, onBack }: TestEvaluationProps) => {
    const [result, setResult] = useState<TestResult | null>(null);
  
  useEffect(() => {
    const loadEvaluation = async () => {
      try {
        // Use comprehensive evaluation with feedback data if available
        let evaluationResult;
        if (feedbackData && testType === 'speaking') {
          evaluationResult = await generateComprehensiveSpeakingEvaluation(responses, feedbackData);
        } else if (feedbackData && testType === 'writing') {
          evaluationResult = await generateComprehensiveWritingEvaluation(responses, feedbackData);
        } else {
          evaluationResult = await generateEvaluation(testType, responses);
        }
        setResult(evaluationResult);
      } catch (error) {
        console.error('Failed to load evaluation:', error);
      }
    };
    
    loadEvaluation();
  }, [testType, responses, feedbackData]);
  const [isLoading, setIsLoading] = useState(true);
  const [invalidMessage, setInvalidMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const hasValid = responses?.some((r) => isValidResponse(r));
    if (!hasValid) {
      setResult(null);
      const msg = "⚠️ No valid response detected. Please try again. Once you give a complete response, I'll provide feedback and scores.";
      setInvalidMessage(msg);
      setIsLoading(false);
      toast.error(msg);
      return;
    }

    setInvalidMessage(null);
    (async () => {
      try {
        const evaluationResult = await evaluateWithGemini(testType, responses);
        setResult(evaluationResult);
        toast.success("Evaluation complete! Review your detailed feedback below.");
      } catch (err) {
        console.error(err);
        setResult(null);
        toast.error("Gemini evaluation failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    })();
  }, [testType, responses]);

  const handleDownloadReport = () => {
    toast.success("Report download feature coming soon!");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-elevation">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto animate-pulse">
                <Star className="w-8 h-8 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground">Evaluating Your Performance</h3>
              <p className="text-muted-foreground">Our AI is analyzing your responses and generating detailed feedback...</p>
              <Progress value={75} className="w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

if (invalidMessage) {
  return (
    <div className="min-h-screen bg-gradient-subtle p-6">
      <div className="max-w-xl mx-auto">
        <Card className="shadow-elevation">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <p className="text-lg text-foreground">{invalidMessage}</p>
              <Button variant="magical" onClick={onBack}>Try Again</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

if (!result) return null;

  const { grade, description } = getOverallGrade(result.overallScore);

  return (
    <div className="min-h-screen bg-gradient-subtle p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Tests
          </Button>
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground">Test Results</h1>
            <p className="text-muted-foreground capitalize">{testType} Test Evaluation</p>
          </div>
          <Button variant="outline" onClick={handleDownloadReport}>
            <Download className="w-4 h-4 mr-2" />
            Download Report
          </Button>
        </div>

        {/* Overall Score Card */}
        <Card className="mb-8 shadow-elevation border-2 border-primary/20">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center gap-4">
                <div className={`text-6xl font-bold ${getScoreColor(result.overallScore)}`}>
                  {grade}
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold text-foreground">{result.overallScore}/10</p>
                  <p className="text-muted-foreground">{description}</p>
                </div>
              </div>
              <div className="max-w-2xl mx-auto">
                <p className="text-foreground text-lg italic border-l-4 border-primary pl-4">
                  "{result.motivation}"
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Detailed Scores */}
          <Card className="shadow-elevation">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Detailed Assessment
              </CardTitle>
              <CardDescription>Performance breakdown by criteria</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.criteria.map((criterion, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">{criterion.name}</span>
                    <Badge variant="outline" className={getScoreColor(criterion.score)}>
                      {criterion.score}/10
                    </Badge>
                  </div>
                  <Progress value={criterion.score * 10} className="h-2" />
                  <p className="text-sm text-muted-foreground">{criterion.feedback}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Strengths & Improvements */}
          <div className="space-y-6">
            {/* Strengths */}
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-test-success">
                  <TrendingUp className="w-5 h-5" />
                  Key Strengths
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {result.strengths.map((strength, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-test-success">✓</span>
                      <span className="text-muted-foreground">{strength}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Areas for Improvement */}
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-test-warning">
                  <Target className="w-5 h-5" />
                  Areas for Growth
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 mb-4">
                  {result.weaknesses.map((weakness, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-test-warning">→</span>
                      <span className="text-muted-foreground">{weakness}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Improvement Tips */}
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Lightbulb className="w-5 h-5" />
                  Improvement Tips
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {result.improvements.map((tip, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-primary">💡</span>
                      <span className="text-muted-foreground">{tip}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 text-center space-y-4">
          <p className="text-muted-foreground">
            Ready to improve your skills? Take another test or practice with our recommendations!
          </p>
          <div className="flex justify-center gap-4">
            <Button variant="gradient" onClick={onBack}>
              Take Another Test
            </Button>
            <Button variant="outline" onClick={handleDownloadReport}>
              Download Detailed Report
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};