import { useState } from 'react';
import { TestSelection } from '@/components/TestSelection';
import { SpeakingTest } from '@/components/SpeakingTest';
import { WritingTest } from '@/components/WritingTest';
import { TestEvaluation } from '@/components/TestEvaluation';

type TestType = 'speaking' | 'writing';
type AppState = 'selection' | 'test' | 'evaluation';

const Index = () => {
  const [currentState, setCurrentState] = useState<AppState>('selection');
  const [selectedTestType, setSelectedTestType] = useState<TestType>('speaking');
  const [testResponses, setTestResponses] = useState<string[]>([]);

  const handleTestSelection = (testType: TestType) => {
    setSelectedTestType(testType);
    setCurrentState('test');
  };

  const handleTestComplete = (responses: string[]) => {
    setTestResponses(responses);
    setCurrentState('evaluation');
  };

  const handleBackToSelection = () => {
    setCurrentState('selection');
    setTestResponses([]);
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
        onBack={handleBackToSelection}
      />
    );
  }

  return null;
};

export default Index;
