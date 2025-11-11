import { ObjectId } from 'mongodb'

export interface UserRole {
  _id?: ObjectId
  userId: string
  role: 'usuario' | 'empleado' | 'administrador' | 'sudo'
  createdAt: Date
  updatedAt: Date
}

export const ROLES = {
  USER: 'usuario',
  EMPLOYEE: 'empleado',
  ADMIN: 'administrador',
  SUPER_ADMIN: 'sudo'
} as const