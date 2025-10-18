import { cn } from "@/lib/utils";

interface ProgressBarProps {
  className?: string;
  indeterminate?: boolean;
}

export function ProgressBar({ className, indeterminate = true }: ProgressBarProps) {
  return (
    <div className={cn("fixed top-0 left-0 right-0 z-50 h-1 bg-muted", className)}>
      <div 
        className={cn(
          "h-full bg-primary transition-all duration-300",
          indeterminate && "animate-[progress_2s_ease-in-out_infinite] bg-gradient-to-r from-primary via-primary-foreground to-primary"
        )}
        style={{
          animation: indeterminate ? 'progress 2s ease-in-out infinite' : undefined
        }}
      />
    </div>
  );
}