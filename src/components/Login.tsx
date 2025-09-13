import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { GraduationCap, Shield, Users, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

interface LoginProps {
  onLogin: (userType: 'student', userInfo: any) => void;
}

export const Login = ({ onLogin }: LoginProps) => {
  const [username, setUsername] = useState('');

  const handleLogin = () => {
    if (!username.trim()) {
      toast.error('Please enter your name');
      return;
    }

    onLogin('student', { 
      username: username.trim(),
      studentId: `STU${Date.now().toString().slice(-6)}`
    });
    toast.success('Yo, welcome to the squad! Time to flex those skills! 💪');
  };

  return (
    <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            AI English Test That's Absolutely Fire 🔥
          </h1>
          <p className="text-muted-foreground">
            Level up your English skills - no cap! 💯
          </p>
        </div>

        <Card className="shadow-glow hover:shadow-elevation transition-all duration-300">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Ready to Slay? ✨</CardTitle>
            <CardDescription>
              Enter your name and let's see what you're made of! 
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">What's your name ?</Label>
              <Input
                id="username"
                placeholder="Drop your name here..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="shadow-soft"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <BookOpen className="w-4 h-4" />
                <span>Speaking & Writing tests that hit different 💪</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>AI feedback that's lowkey amazing 🤖</span>
              </div>
            </div>

            <Button 
              onClick={handleLogin}
              variant="gradient" 
              size="lg" 
              className="w-full animate-magical-glow"
              disabled={!username.trim()}
            >
              Let's Get This Bread! 🚀
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};