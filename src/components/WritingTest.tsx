import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Textarea } from './ui/textarea';
import { TestTimer } from './TestTimer';
import { ArrowLeft, ArrowRight, CheckCircle, FileText, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { generateWritingPromptWithGemini } from '@/services/gemini';


interface WritingTestProps {
  onBack: () => void;
  onComplete: (responses: string[], taskData?: WritingTask[]) => void;
}

interface WritingTask {
  id: number;
  title: string;
  description: string;
  duration: number; // in seconds
  wordCount: string;
  prompt: string;
  topics?: string[];
}

const tasks: WritingTask[] = [
  {
    id: 1,
    title: "Formal Writing",
    description: "Professional communication task",
    duration: 900, // 15 minutes
    wordCount: "150-200 words",
    prompt: "Write a professional email to your HR department requesting a 3-day leave for attending a technical conference. Include the conference details, dates, and explain how this will benefit your professional development and the organization.",
    topics: [
      "Write a professional email requesting leave for a technical conference",
      "Draft a formal notice for a college technical event",
      "Compose an email to a client explaining a project delay and proposed solutions",
      "Write a formal complaint letter about workplace facilities"
    ]
  },
  {
    id: 2,
    title: "Opinion/Essay Writing",
    description: "Express your viewpoint on professional topics",
    duration: 900, // 15 minutes
    wordCount: "200-250 words",
    prompt: "Do you believe soft skills are more important than technical skills for engineering success? Present your argument with examples and reasoning.",
    topics: [
      "Soft skills vs technical skills for engineers - which matters more?",
      "Is AI a threat or an opportunity for engineers?",
      "The importance of communication skills in technical interviews",
      "Remote work vs office work - what's better for engineering teams?",
      "Should engineering education focus more on practical projects or theoretical concepts?"
    ]
  },
  {
    id: 3,
    title: "Creative/Analytical Writing",
    description: "Demonstrate creativity and analytical thinking",
    duration: 600, // 10 minutes
    wordCount: "~150 words",
    prompt: "Write a LinkedIn post about a recent technical achievement or learning experience. Make it engaging and professional, highlighting key insights that would be valuable to your network.",
    topics: [
      "Write a LinkedIn post about a recent technical achievement",
      "Create a story beginning with: 'On my first day as an intern, I learned that...'",
      "Summarize the importance of continuous learning in engineering",
      "Write about a time when failure led to important learning",
      "Describe how you would explain artificial intelligence to a 10-year-old"
    ]
  }
];

export const WritingTest = ({ onBack, onComplete }: WritingTestProps) => {
  const [currentTask, setCurrentTask] = useState(0);
  const [responses, setResponses] = useState<string[]>(new Array(tasks.length).fill(''));
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [hasStarted, setHasStarted] = useState<boolean[]>(new Array(tasks.length).fill(false));
  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [showInstructions, setShowInstructions] = useState(true);
  const [completedTasks, setCompletedTasks] = useState<boolean[]>(new Array(tasks.length).fill(false));

  const currentTaskData = tasks[currentTask];

  const handleStartTest = () => {
    setShowInstructions(false);
    handleStartTask();
  };

  const handleStartTask = async () => {
    try {
      setCurrentPrompt('Generating prompt...');
      const prompt = await generateWritingPromptWithGemini({
        title: currentTaskData.title,
        description: currentTaskData.description,
        wordCount: currentTaskData.wordCount,
      });
      setCurrentPrompt(prompt);
      setIsTimerActive(true);
    } catch (e) {
      console.error(e);
      // Fallback to a random built-in topic
      if (currentTaskData.topics && currentTaskData.topics.length > 0) {
        const randomPrompt = currentTaskData.topics[Math.floor(Math.random() * currentTaskData.topics.length)];
        setCurrentPrompt(randomPrompt);
      } else {
        setCurrentPrompt(currentTaskData.prompt);
      }
      toast.error("Failed to fetch prompt from Gemini. Using a fallback.");
      setIsTimerActive(true);;
    }

    const newHasStarted = [...hasStarted];
    newHasStarted[currentTask] = true;
    setHasStarted(newHasStarted);
    setIsTimerActive(true);
    toast.success("Task started! Begin writing your response.");
  };

  const handleResponseChange = (value: string) => {
    const newResponses = [...responses];
    newResponses[currentTask] = value;
    setResponses(newResponses);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    toast.error("Pasting is not allowed. Please type your response.");
  };

  const handleCopy = (e: React.ClipboardEvent) => {
    e.preventDefault();
    toast.error("Copying is not allowed during the test.");
  };

  const handleCut = (e: React.ClipboardEvent) => {
    e.preventDefault();
    toast.error("Cutting is not allowed during the test.");
  };

  const handleTimeUp = () => {
    setIsTimerActive(false);
    toast.warning("Time's up for this task! You can review your response or move to the next task.");
  };

  const handleNextTask = () => {
    // Mark current task as completed
    const newCompleted = [...completedTasks];
    newCompleted[currentTask] = true;
    setCompletedTasks(newCompleted);
    
    if (currentTask < tasks.length - 1) {
      setCurrentTask(currentTask + 1);
      setIsTimerActive(false);
    } else {
      // Pass responses and task data for comprehensive analysis
      onComplete(responses, tasks);
    }
  };

  const handlePrevTask = () => {
    if (currentTask > 0) {
      setCurrentTask(currentTask - 1);
      setIsTimerActive(false);
    }
  };

  const getWordCount = (text: string) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  const isTaskComplete = responses[currentTask].trim().length > 0;
  const wordCount = getWordCount(responses[currentTask]);
  const allTasksCompleted = completedTasks.every(completed => completed) || (completedTasks.filter(Boolean).length === tasks.length - 1 && isTaskComplete);

  // Instructions dialog
  const renderInstructionsDialog = () => (
    <Dialog open={showInstructions} onOpenChange={setShowInstructions}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            Important Instructions for Writing Test
          </DialogTitle>
          <DialogDescription className="pt-4 space-y-4">
            <div className="space-y-2">
              <p className="font-medium">Before you begin:</p>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>Find a quiet place where you can focus without interruptions</li>
                <li>Read the prompt carefully before you start writing</li>
                <li>Plan your response before you begin writing</li>
                <li>Pay attention to grammar, spelling, and punctuation</li>
                <li>Keep an eye on the timer to manage your time effectively</li>
                <li>Review your work before submitting</li>
              </ul>
            </div>
            <div className="pt-2">
              <Button className="w-full" onClick={handleStartTest}>
                I understand, start the test
              </Button>
            </div>
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );

  if (showInstructions) {
    return renderInstructionsDialog();
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {renderInstructionsDialog()}
      <Card className="mb-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Selection
          </Button>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground">Writing Test</h1>
            <p className="text-muted-foreground">
              Task {currentTask + 1} of {tasks.length}
            </p>
          </div>
          <div className="w-24"></div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-muted-foreground">Progress</span>
            <span className="text-sm text-muted-foreground">
              {Math.round(((currentTask + 1) / tasks.length) * 100)}%
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-3">
            <div
              className="h-3 bg-gradient-primary rounded-full transition-all duration-500"
              style={{ width: `${((currentTask + 1) / tasks.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Timer */}
        {hasStarted[currentTask] && (
          <TestTimer
            duration={currentTaskData.duration}
            onTimeUp={handleTimeUp}
            isActive={isTimerActive}
          />
        )}

        {/* Task Content */}
        <CardContent className="space-y-6">
          {/* Task Instructions */}
          <div className="p-4 bg-evaluation-bg rounded-lg border border-border">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-medium text-foreground">Instructions:</h3>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Duration: {Math.floor(currentTaskData.duration / 60)} minutes</p>
                <p className="text-sm text-muted-foreground">Word Count: {currentTaskData.wordCount}</p>
              </div>
            </div>
            <p className="text-muted-foreground">{currentTaskData.description}</p>
          </div>

          {/* Prompt/Topic */}
          {hasStarted[currentTask] && (
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <h3 className="font-medium text-primary mb-2">Your Task:</h3>
              <p className="text-foreground">{currentPrompt || currentTaskData.prompt}</p>
            </div>
          )}

          {/* Start Button or Writing Area */}
          {!hasStarted[currentTask] ? (
            <div className="text-center py-8">
              <Button
                variant="writing"
                size="lg"
                onClick={handleStartTask}
                className="flex items-center gap-2"
              >
                <FileText className="w-5 h-5" />
                Start Task {currentTask + 1}
              </Button>
              <p className="text-sm text-muted-foreground mt-2">
                Click to reveal the task prompt and begin writing
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Writing Area */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-foreground">Your Response:</label>
                  <div className="text-sm text-muted-foreground">
                    Words: {wordCount} / {currentTaskData.wordCount}
                  </div>
                </div>
                <Textarea
                  placeholder="Start typing your response here..."
                  value={responses[currentTask]}
                  onChange={(e) => handleResponseChange(e.target.value)}
                  onPaste={handlePaste}
                  onCopy={handleCopy}
                  onCut={handleCut}
                  className="min-h-[300px] resize-none"
                  style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                />
              </div>

              {/* Task Progress */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-700">Task Progress</span>
                  <span className="text-xs text-blue-600">
                    {completedTasks.filter(Boolean).length + (isTaskComplete ? 1 : 0)}/{tasks.length} completed
                  </span>
                </div>
                <div className="flex gap-2">
                  {tasks.map((_, index) => (
                    <div
                      key={index}
                      className={`w-3 h-3 rounded-full ${
                        index === currentTask && isTaskComplete
                          ? 'bg-green-500'
                          : index === currentTask
                          ? 'bg-blue-500'
                          : completedTasks[index]
                          ? 'bg-green-500'
                          : 'bg-gray-300'
                      }`}
                    />
                  ))}
                </div>
                {isTaskComplete && (
                  <p className="text-green-600 text-sm font-medium mt-2">
                    ✓ Task ready for submission! You can continue editing or move to the next task.
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between mt-8">
        <Button
          variant="outline"
          onClick={handlePrevTask}
          disabled={currentTask === 0}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous Task
        </Button>

        <Button
          variant="writing"
          onClick={handleNextTask}
          disabled={!isTaskComplete}
        >
          {currentTask === tasks.length - 1 ? 'Complete Test' : 'Next Task'}
          {currentTask !== tasks.length - 1 && (
            <ArrowRight className="w-4 h-4 ml-2" />
          )}
        </Button>
      </div>
    </div>
  );
};