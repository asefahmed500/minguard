'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ConsentDialogProps {
  onAccept: () => void;
}

export function ConsentDialog({ onAccept }: ConsentDialogProps) {
  return (
    <AlertDialog defaultOpen>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Welcome to MindGuard</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <p>
                Before we begin, please read and understand the following:
              </p>
              <ul className="list-disc list-inside space-y-2 text-left">
                <li>This is an AI-powered mental health support tool, not a replacement for professional therapy</li>
                <li>If you are in crisis, please call 988 immediately for professional help</li>
                <li>Our conversations are monitored for safety and quality assurance</li>
                <li>The AI cannot diagnose conditions or prescribe medication</li>
                <li>Your privacy is important - we anonymize all user identifiers in our logs</li>
              </ul>
              <p className="font-semibold">
                By continuing, you consent to these terms and confirm you understand the limitations of AI support.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onAccept}>
            I Understand and Accept
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}