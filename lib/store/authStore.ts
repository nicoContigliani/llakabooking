import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UserRole {
  id: string
  role: 'usuario' | 'empleado' | 'administrador' | 'sudo'
  createdAt: Date
  updatedAt: Date
}

interface AuthState {
  userRole: UserRole | null
  setUserRole: (role: UserRole) => void
  clearUserRole: () => void
  hasPermission: (requiredRole: UserRole['role']) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      userRole: null,
      setUserRole: (userRole) => set({ userRole }),
      clearUserRole: () => set({ userRole: null }),
      hasPermission: (requiredRole) => {
        const { userRole } = get()
        if (!userRole) return false
        
        const roleHierarchy = {
          'usuario': 1,
          'empleado': 2,
          'administrador': 3,
          'sudo': 4
        }
        
        return roleHierarchy[userRole.role] >= roleHierarchy[requiredRole]
      }
    }),
    {
      name: 'auth-storage'
    }
  )
)