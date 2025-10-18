import { useNavigationProgress } from '@/hooks/useNavigationProgress';
import { ProgressBar } from '@/components/ui/progress-bar';

export function NavigationProgress() {
  const isNavigating = useNavigationProgress();

  if (!isNavigating) return null;

  return <ProgressBar />;
}