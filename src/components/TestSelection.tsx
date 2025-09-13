import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Mic, PenTool, Clock, Users, FileText, MessageSquare } from 'lucide-react';


interface TestSelectionProps {
  onSelectTest: (testType: 'speaking' | 'writing') => void;
}

export const TestSelection = ({ onSelectTest }: TestSelectionProps) => {
  const handleStart = (type: 'speaking' | 'writing') => {
    onSelectTest(type);
  };

  return (
    <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-6">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Time to Show Off Your English Skills! 🔥
          </h1>
          <p className="text-xl text-muted-foreground mb-2">
            Choose Your Fighter - Speaking or Writing? ⚔️
          </p>
          <p className="text-muted-foreground">
            Pick your vibe and let's see what you're made of, bestie! 💪
          </p>
        </div>


        <div className="grid md:grid-cols-2 gap-8">
          {/* Speaking Test Card */}
          <Card className="group hover:shadow-elevation transition-all duration-300 border-border bg-card cursor-pointer">
            <CardHeader className="text-center pb-4">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Mic className="w-8 h-8 text-primary-foreground" />
              </div>
              <CardTitle className="text-2xl text-foreground">Speaking Test - Let's Chat! 🎤</CardTitle>
              <CardDescription className="text-muted-foreground">
                Time to flex those speaking skills and serve some fire conversation! 
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>Time to slay: 30 mins! ⏰</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>5 rounds of pure fire! 🚀</span>
              </div>
              
              <div className="space-y-2 text-sm">
                <p className="font-medium text-foreground">How we're gonna slay this:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• Round 1: Introduce yourself bestie! (3 mins)</li>
                  <li>• Round 2: Let's chat and vibe (5 mins)</li>
                  <li>• Round 3: Present your topic like a queen/king (7 mins)</li>
                  <li>• Round 4: Handle situations like a pro (7 mins)</li>
                  <li>• Round 5: Freestyle speaking - no cap! (8 mins)</li>
                </ul>
              </div>

              <div className="pt-4">
                <Button 
                  variant="speaking" 
                  size="lg" 
                  className="w-full"
                  onClick={() => handleStart('speaking')}
                >
                  Let's Flex Those Speaking Skills! 🎤
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Writing Test Card */}
          <Card className="group hover:shadow-elevation transition-all duration-300 border-border bg-card cursor-pointer">
            <CardHeader className="text-center pb-4">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <PenTool className="w-8 h-8 text-primary-foreground" />
              </div>
              <CardTitle className="text-2xl text-foreground">Writing Test - Time to Serve! ✍️</CardTitle>
              <CardDescription className="text-muted-foreground">
                Drop some fire writing and show them what main character energy looks like!
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>Time to slay: 30 mins! ⏰</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <FileText className="w-4 h-4" />
                <span>3 writing challenges that hit different! 📝</span>
              </div>
              
              <div className="space-y-2 text-sm">
                <p className="font-medium text-foreground">Your writing journey:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• Task 1: Formal vibes that slay (15 mins, 150-200 words)</li>
                  <li>• Task 2: Opinion piece - speak your truth! (15 mins, 200-250 words)</li>
                  <li>• Task 3: Creative fire or analytical queen moment (10 mins, ~150 words)</li>
                </ul>
              </div>

              <div className="pt-4">
                <Button 
                  variant="writing" 
                  size="lg" 
                  className="w-full"
                  onClick={() => handleStart('writing')}
                >
                  Time to Write Some Fire! 🔥
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 p-6 bg-evaluation-bg rounded-lg border border-border">
          <div className="flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-medium text-foreground mb-2">What Makes This Test Absolutely Bussin 💯</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• AI that creates questions on the spot - no cap! 🤖</li>
                <li>• Feedback that actually helps you glow up ✨</li>
                <li>• Scoring that checks all the vibes 📊</li>
                <li>• Tips to help you level up like the main character you are! 👑</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};