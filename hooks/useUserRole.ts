import { useEffect } from 'react'
import { useUser } from '@clerk/nextjs'
import { useAuthStore } from '../lib/store/authStore'

export function useUserRole() {
  const { user, isLoaded } = useUser()
  const { userRole, setUserRole, clearUserRole } = useAuthStore()

  useEffect(() => {
    const syncUserWithDB = async () => {
      if (user && isLoaded) {
        try {
          const userEmail = user.primaryEmailAddress?.emailAddress
          
          if (!userEmail) return

          // 1. Primero sincronizar el usuario con nuestra DB
          const syncResponse = await fetch('/api/graphql', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              query: `
                mutation SyncUser($clerkUserId: String!, $name: String!, $email: String!) {
                  syncUser(clerkUserId: $clerkUserId, name: $name, email: $email) {
                    id
                    name
                    email
                    role
                  }
                }
              `,
              variables: {
                clerkUserId: user.id,
                name: user.fullName || userEmail,
                email: userEmail
              }
            })
          })

          // 2. Luego obtener el rol del usuario
          const roleResponse = await fetch('/api/graphql', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              query: `
                query GetUserByClerkId($clerkUserId: String!) {
                  getUserByClerkId(clerkUserId: $clerkUserId) {
                    id
                    name
                    email
                    role
                    createdAt
                  }
                }
              `,
              variables: {
                clerkUserId: user.id
              }
            })
          })

          const roleResult = await roleResponse.json()
          
          if (roleResult.data?.getUserByClerkId) {
            const userData = roleResult.data.getUserByClerkId
            setUserRole({
              id: userData.id,
              role: userData.role,
              createdAt: new Date(userData.createdAt),
              updatedAt: new Date()
            })
          }
        } catch (error) {
          console.error('Error syncing user role:', error)
        }
      } else if (!user) {
        clearUserRole()
      }
    }

    syncUserWithDB()
  }, [user, isLoaded, setUserRole, clearUserRole])

  return {
    userRole,
    hasPermission: useAuthStore((state) => state.hasPermission)
  }
}