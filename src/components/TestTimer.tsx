import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Clock, Pause, Play } from 'lucide-react';

interface TestTimerProps {
  duration: number; // in seconds
  onTimeUp: () => void;
  isActive: boolean;
  variant?: 'default' | 'warning' | 'danger';
}

export const TestTimer = ({ duration, onTimeUp, isActive, variant = 'default' }: TestTimerProps) => {
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!isActive || isPaused || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, isPaused, timeLeft, onTimeUp]);

  useEffect(() => {
    setTimeLeft(duration);
  }, [duration]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getVariantClass = () => {
    if (timeLeft <= 60) return 'text-red-600 bg-red-50 border-red-200';
    if (timeLeft <= 120) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-timer-bg bg-evaluation-bg border-border';
  };

  const progressPercent = ((duration - timeLeft) / duration) * 100;

  return (
    <div className="flex items-center gap-4 p-4 rounded-lg border bg-card shadow-soft">
      <div className="flex items-center gap-2">
        <Clock className="w-5 h-5 text-muted-foreground" />
        <span className="text-sm font-medium text-muted-foreground">Time Remaining:</span>
      </div>
      
      <div className={`px-4 py-2 rounded-md border font-mono text-lg font-bold ${getVariantClass()}`}>
        {formatTime(timeLeft)}
      </div>

      {isActive && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsPaused(!isPaused)}
          className="ml-auto"
        >
          {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          {isPaused ? 'Resume' : 'Pause'}
        </Button>
      )}

      <div className="flex-1 min-w-0 ml-4">
        <div className="w-full bg-muted rounded-full h-2">
          <div
            className="h-2 bg-gradient-primary rounded-full transition-all duration-1000"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};