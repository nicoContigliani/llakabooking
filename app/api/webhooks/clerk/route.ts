import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '../../../../lib/mongodb'
import { ROLES } from '../../../../lib/models/UserRole'

export async function POST(request: NextRequest) {
  try {
    const client = await clientPromise
    const db = client.db()
    
    const payload = await request.json()
    const { type, data } = payload

    // Sincronizar cuando un usuario se crea en Clerk
    if (type === 'user.created') {
      const { id, email_addresses, first_name, last_name } = data
      
      const email = email_addresses[0]?.email_address
      const name = `${first_name || ''} ${last_name || ''}`.trim() || email

      // Verificar si el usuario ya existe en nuestra DB
      const existingUser = await db.collection('users').findOne({ email })
      
      if (!existingUser) {
        // Crear usuario en nuestra base de datos
        const newUser = {
          clerkUserId: id,
          name,
          email,
          createdAt: new Date()
        }

        const userResult = await db.collection('users').insertOne(newUser)
        const userId = userResult.insertedId.toString()

        // Crear rol por defecto (usuario)
        await db.collection('userRoles').insertOne({
          userId,
          clerkUserId: id,
          role: ROLES.USER,
          createdAt: new Date(),
          updatedAt: new Date()
        })

        console.log('Usuario sincronizado desde Clerk:', email)
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error en webhook de Clerk:', error)
    return NextResponse.json({ error: 'Webhook failed' }, { status: 500 })
  }
}