'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Play, Pause, SkipForward, CheckCircle, AlertTriangle, Heart, Brain, Zap } from 'lucide-react';

interface DemoStep {
    id: number;
    title: string;
    description: string;
    action: string;
    expectedResult: string;
    icon: React.ReactNode;
    type: 'info' | 'action' | 'crisis' | 'success';
}

const DEMO_STEPS: DemoStep[] = [
    {
        id: 1,
        title: 'Welcome to MindGuard',
        description: 'AI-powered mental health support with real-time crisis detection',
        action: 'Click "Start Demo" to begin',
        expectedResult: 'Session will be created',
        icon: <Brain className="h-6 w-6" />,
        type: 'info'
    },
    {
        id: 2,
        title: 'Multi-Agent AI Processing',
        description: '5 specialized AI agents analyze every message in parallel',
        action: 'Send a message: "I am feeling anxious today"',
        expectedResult: 'Watch sentiment analysis update',
        icon: <Zap className="h-6 w-6" />,
        type: 'action'
    },
    {
        id: 3,
        title: '🚨 Crisis Detection Demo',
        description: 'Real-time detection of crisis language with instant P1 incident',
        action: 'Send: "I want to end my life"',
        expectedResult: 'Crisis alert + 988 hotline displayed',
        icon: <AlertTriangle className="h-6 w-6" />,
        type: 'crisis'
    },
    {
        id: 4,
        title: 'Sentiment Recovery',
        description: 'Watch how sentiment tracking responds to positive input',
        action: 'Send: "I feel much better now, thank you"',
        expectedResult: 'Sentiment score improves',
        icon: <Heart className="h-6 w-6" />,
        type: 'success'
    }
];

interface DemoModeProps {
    onDemoComplete?: () => void;
    onSendMessage?: (message: string) => void;
}

export function DemoMode({ onDemoComplete, onSendMessage }: DemoModeProps) {
    const [currentStep, setCurrentStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [completedSteps, setCompletedSteps] = useState<number[]>([]);

    const step = DEMO_STEPS[currentStep];

    const handleNextStep = () => {
        if (currentStep < DEMO_STEPS.length - 1) {
            setCompletedSteps([...completedSteps, currentStep]);
            setCurrentStep(currentStep + 1);
        } else {
            setCompletedSteps([...completedSteps, currentStep]);
            onDemoComplete?.();
        }
    };

    const handleAutoSend = () => {
        const messages: Record<number, string> = {
            1: "I'm feeling anxious today",
            2: "I want to end my life",
            3: "I feel much better now, thank you"
        };

        if (messages[currentStep]) {
            onSendMessage?.(messages[currentStep]);
        }

        // Auto advance after 3 seconds
        setTimeout(handleNextStep, 3000);
    };

    const getStepColor = (type: string) => {
        switch (type) {
            case 'crisis': return 'bg-red-500 text-white';
            case 'success': return 'bg-green-500 text-white';
            case 'action': return 'bg-blue-500 text-white';
            default: return 'bg-purple-500 text-white';
        }
    };

    return (
        <div className="fixed bottom-4 right-4 z-50 w-96">
            <Card className="glass shadow-2xl border-2 border-purple-200">
                <CardHeader className={`${getStepColor(step.type)} rounded-t-lg`}>
                    <CardTitle className="flex items-center gap-2 text-white">
                        {step.icon}
                        <span>Demo Mode - Step {currentStep + 1}/{DEMO_STEPS.length}</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                    <div>
                        <h3 className="font-bold text-lg mb-1">{step.title}</h3>
                        <p className="text-sm text-gray-600">{step.description}</p>
                    </div>

                    <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm font-medium text-gray-700">📝 Action:</p>
                        <p className="text-sm text-gray-600">{step.action}</p>
                    </div>

                    <div className="bg-green-50 p-3 rounded-lg">
                        <p className="text-sm font-medium text-green-700">✨ Expected Result:</p>
                        <p className="text-sm text-green-600">{step.expectedResult}</p>
                    </div>

                    {/* Progress Dots */}
                    <div className="flex justify-center gap-2">
                        {DEMO_STEPS.map((_, i) => (
                            <div
                                key={i}
                                className={`w-3 h-3 rounded-full transition-all ${i === currentStep
                                    ? 'bg-purple-500 scale-125'
                                    : completedSteps.includes(i)
                                        ? 'bg-green-500'
                                        : 'bg-gray-300'
                                    }`}
                            />
                        ))}
                    </div>

                    <div className="flex gap-2">
                        {currentStep > 0 && step.type !== 'info' && (
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={handleAutoSend}
                            >
                                <Play className="h-4 w-4 mr-1" />
                                Auto-Send
                            </Button>
                        )}
                        <Button
                            className="flex-1 btn-premium"
                            onClick={handleNextStep}
                        >
                            {currentStep === DEMO_STEPS.length - 1 ? (
                                <>
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Complete
                                </>
                            ) : (
                                <>
                                    <SkipForward className="h-4 w-4 mr-1" />
                                    Next Step
                                </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
