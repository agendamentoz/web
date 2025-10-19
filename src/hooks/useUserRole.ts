import { useAuth } from "@/contexts/AuthContext";
import { UserProfile } from "@/types/user.ts";

export function useUserRole() {
  const { user } = useAuth();

  const roles = user?.profiles || [];

  const hasRole = (role: UserProfile) => {
    return roles.includes(role);
  };

  const isAdmin = hasRole('admin');
  const isSupervisor = hasRole('supervisor');
  const isTrainee = hasRole('trainee');

  return {
    id: user.id,
    roles,
    hasRole,
    isAdmin,
    isSupervisor,
    isTrainee,
  };
}
