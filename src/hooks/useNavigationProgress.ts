import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export function useNavigationProgress() {
  const [isNavigating, setIsNavigating] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Show progress bar when location changes
    setIsNavigating(true);
    
    // Hide progress bar after a delay
    const timeout = setTimeout(() => {
      setIsNavigating(false);
    }, 300);
    
    return () => clearTimeout(timeout);
  }, [location.pathname]);

  return isNavigating;
}