import { NextResponse } from 'next/server'
import clientPromise from '../../../lib/mongodb'
import { ROLES } from '../../../lib/models/UserRole'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db()

    // Email del administrador (usa tu email de Clerk)
    const adminEmail = "nico.contigliani@gmail.com" // Cambia por tu email

    // Verificar si el usuario existe
    const existingUser = await db.collection('users').findOne({ email: adminEmail })

    if (existingUser) {
      // Actualizar rol a administrador
      await db.collection('userRoles').updateOne(
        { userId: existingUser._id.toString() },
        { 
          $set: { 
            role: ROLES.ADMIN,
            updatedAt: new Date()
          } 
        }
      )

      return NextResponse.json({
        success: true,
        message: 'Usuario actualizado a administrador',
        email: adminEmail
      })
    } else {
      // Crear usuario administrador
      const newUser = {
        name: "Administrador",
        email: adminEmail,
        createdAt: new Date()
      }

      const userResult = await db.collection('users').insertOne(newUser)
      const userId = userResult.insertedId.toString()

      // Crear rol de administrador
      await db.collection('userRoles').insertOne({
        userId,
        role: ROLES.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date()
      })

      return NextResponse.json({
        success: true,
        message: 'Administrador creado',
        email: adminEmail
      })
    }
  } catch (error) {
    console.error('Error creando administrador:', error)
    return NextResponse.json({
      success: false,
      error: 'Error creando administrador'
    }, { status: 500 })
  }
}