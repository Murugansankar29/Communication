import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { 
  User, 
  LogOut, 
  PenTool
} from 'lucide-react';
import { TestSelection } from './TestSelection';
import { SpeakingTest } from './SpeakingTest';
import { WritingTest } from './WritingTest';
import { TestEvaluation } from './TestEvaluation';

type TestType = 'speaking' | 'writing';
type AppState = 'dashboard' | 'selection' | 'test' | 'evaluation';

interface StudentDashboardProps {
  userInfo: { username: string; studentId: string };
  onLogout: () => void;
}

export const StudentDashboard = ({ userInfo, onLogout }: StudentDashboardProps) => {
  const [currentState, setCurrentState] = useState<AppState>('dashboard');
  const [selectedTestType, setSelectedTestType] = useState<TestType>('speaking');
  const [testResponses, setTestResponses] = useState<string[]>([]);
  const [testFeedbackData, setTestFeedbackData] = useState<any>(null);

  const handleTestSelection = (testType: TestType) => {
    setSelectedTestType(testType);
    setCurrentState('test');
  };

  const handleTestComplete = (responses: string[], feedbackData?: any) => {
    setTestResponses(responses);
    setTestFeedbackData(feedbackData);
    setCurrentState('evaluation');
  };

  const handleBackToDashboard = () => {
    setCurrentState('dashboard');
    setTestResponses([]);
    setTestFeedbackData(null);
  };

  const handleBackToSelection = () => {
    setCurrentState('selection');
    setTestResponses([]);
    setTestFeedbackData(null);
  };

  if (currentState === 'selection') {
    return <TestSelection onSelectTest={handleTestSelection} />;
  }

  if (currentState === 'test') {
    if (selectedTestType === 'speaking') {
      return (
        <SpeakingTest
          onBack={handleBackToSelection}
          onComplete={handleTestComplete}
        />
      );
    } else {
      return (
        <WritingTest
          onBack={handleBackToSelection}
          onComplete={handleTestComplete}
        />
      );
    }
  }

  if (currentState === 'evaluation') {
    return (
      <TestEvaluation
        testType={selectedTestType}
        responses={testResponses}
        feedbackData={testFeedbackData}
        onBack={handleBackToDashboard}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center">
              <User className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Welcome, {userInfo.username}</h1>
              <p className="text-muted-foreground">Student ID: {userInfo.studentId}</p>
            </div>
          </div>
          <Button variant="outline" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Centered Start Test Card */}
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-72 h-72 flex flex-col items-center justify-center text-center border-border bg-card shadow-lg">
          <CardHeader>
            <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <PenTool className="w-8 h-8 text-primary-foreground" />
            </div>
            <CardTitle className="text-xl text-foreground">Start Your Test 🚀</CardTitle>
            <CardDescription className="text-muted-foreground">
              Speaking or Writing – you choose!
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-4 w-full">
            <Button 
              variant="speaking" 
              size="lg" 
              className="w-full"
              onClick={() => setCurrentState('selection')}
            >
              Begin Now ✨
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
