// 'use client'

// import { useState } from 'react'
// import { useSignUp } from '@clerk/nextjs'
// import { useAuthStore } from '../lib/store/authStore'
// import { ROLES } from '../lib/models/UserRole'

// export default function RegisterWithRole() {
//   const { isLoaded, signUp, setActive } = useSignUp()
//   const [email, setEmail] = useState('')
//   const [name, setName] = useState('')
//   const [password, setPassword] = useState('')
//   const [role, setRole] = useState<keyof typeof ROLES>('USER')
//   const [pendingVerification, setPendingVerification] = useState(false)
//   const [code, setCode] = useState('')
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')
  
//   const setUserRole = useAuthStore((state) => state.setUserRole)

//   // Manejar envío del formulario
//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault()
//     if (!isLoaded) return

//     setLoading(true)
//     setError('')

//     try {
//       // Crear usuario en Clerk
//       await signUp.create({
//         emailAddress: email,
//         password,
//         firstName: name.split(' ')[0],
//         lastName: name.split(' ').slice(1).join(' ') || '',
//       })

//       // Preparar verificación de email
//       await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
//       setPendingVerification(true)
//     } catch (err: any) {
//       setError(err.errors[0].message)
//     } finally {
//       setLoading(false)
//     }
//   }

//   // Verificar código de email
//   const onPressVerify = async (e: React.FormEvent) => {
//     e.preventDefault()
//     if (!isLoaded) return

//     setLoading(true)
//     setError('')

//     try {
//       const completeSignUp = await signUp.attemptEmailAddressVerification({
//         code,
//       })

//       if (completeSignUp.status === 'complete') {
//         await setActive({ session: completeSignUp.createdSessionId })
        
//         // Crear usuario en MongoDB con rol (siempre como usuario por defecto)
//         const response = await fetch('/api/graphql', {
//           method: 'POST',
//           headers: {
//             'Content-Type': 'application/json',
//           },
//           body: JSON.stringify({
//             query: `
//               mutation CreateUserWithRole($name: String!, $email: String!, $role: String!) {
//                 createUserWithRole(name: $name, email: $email, role: $role) {
//                   id
//                   name
//                   email
//                   role
//                   createdAt
//                 }
//               }
//             `,
//             variables: {
//               name,
//               email,
//               role: ROLES.USER // Siempre se crea como usuario
//             }
//           })
//         })

//         const result = await response.json()
        
//         if (result.data?.createUserWithRole) {
//           // Guardar rol en el store
//           setUserRole({
//             id: result.data.createUserWithRole.id,
//             role: result.data.createUserWithRole.role,
//             createdAt: new Date(result.data.createUserWithRole.createdAt),
//             updatedAt: new Date()
//           })
//         }
//       } else {
//         setError('Error en la verificación')
//       }
//     } catch (err: any) {
//       setError(err.errors[0].message)
//     } finally {
//       setLoading(false)
//     }
//   }

//   if (pendingVerification) {
//     return (
//       <div style={{ padding: '2rem', maxWidth: '400px', margin: '0 auto' }}>
//         <h2>Verifica tu email</h2>
//         <p>Te hemos enviado un código de verificación a {email}</p>
//         <form onSubmit={onPressVerify}>
//           <input
//             value={code}
//             placeholder="Código de verificación"
//             onChange={(e) => setCode(e.target.value)}
//             style={{
//               padding: '0.5rem',
//               border: '1px solid #ddd',
//               borderRadius: '4px',
//               width: '100%',
//               marginBottom: '1rem'
//             }}
//           />
//           <button 
//             type="submit"
//             disabled={loading}
//             style={{
//               padding: '0.75rem 1.5rem',
//               backgroundColor: '#0070f3',
//               color: 'white',
//               border: 'none',
//               borderRadius: '4px',
//               cursor: 'pointer',
//               width: '100%'
//             }}
//           >
//             {loading ? 'Verificando...' : 'Verificar Email'}
//           </button>
//         </form>
//         {error && (
//           <div style={{ 
//             padding: '1rem', 
//             background: '#f8d7da', 
//             border: '1px solid #f5c6cb',
//             borderRadius: '4px',
//             color: '#721c24',
//             marginTop: '1rem'
//           }}>
//             {error}
//           </div>
//         )}
//       </div>
//     )
//   }

//   return (
//     <div style={{ padding: '2rem', maxWidth: '400px', margin: '0 auto' }}>
//       <h2>Registro en Llakaloans</h2>
//       <form onSubmit={handleSubmit}>
//         <div style={{ marginBottom: '1rem' }}>
//           <input
//             type="text"
//             placeholder="Nombre completo"
//             value={name}
//             onChange={(e) => setName(e.target.value)}
//             required
//             style={{
//               padding: '0.5rem',
//               border: '1px solid #ddd',
//               borderRadius: '4px',
//               width: '100%',
//               marginBottom: '1rem'
//             }}
//           />
//           <input
//             type="email"
//             placeholder="correo@ejemplo.com"
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             required
//             style={{
//               padding: '0.5rem',
//               border: '1px solid #ddd',
//               borderRadius: '4px',
//               width: '100%',
//               marginBottom: '1rem'
//             }}
//           />
//           <input
//             type="password"
//             placeholder="Contraseña"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             required
//             style={{
//               padding: '0.5rem',
//               border: '1px solid #ddd',
//               borderRadius: '4px',
//               width: '100%',
//               marginBottom: '1rem'
//             }}
//           />
//           <div style={{ 
//             padding: '1rem', 
//             backgroundColor: '#f8f9fa', 
//             borderRadius: '4px',
//             marginBottom: '1rem',
//             border: '1px solid #e9ecef'
//           }}>
//             <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#6c757d' }}>
//               <strong>Rol asignado:</strong> Usuario
//             </p>
//             <p style={{ margin: 0, fontSize: '0.8rem', color: '#6c757d' }}>
//               Todos los nuevos registros se crean con rol "Usuario". Los administradores pueden actualizar roles posteriormente.
//             </p>
//           </div>
//         </div>
//         <button 
//           type="submit"
//           disabled={loading}
//           style={{
//             padding: '0.75rem 1.5rem',
//             backgroundColor: '#0070f3',
//             color: 'white',
//             border: 'none',
//             borderRadius: '4px',
//             cursor: 'pointer',
//             width: '100%'
//           }}
//         >
//           {loading ? 'Registrando...' : 'Registrarse'}
//         </button>
//       </form>
//       {error && (
//         <div style={{ 
//           padding: '1rem', 
//           background: '#f8d7da', 
//           border: '1px solid #f5c6cb',
//           borderRadius: '4px',
//           color: '#721c24',
//           marginTop: '1rem'
//         }}>
//           {error}
//         </div>
//       )}
//     </div>
//   )
// }



'use client'

import { useState } from 'react'
import { useSignUp } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'

export default function RegisterWithRole() {
  const { isLoaded, signUp, setActive } = useSignUp()
  const router = useRouter()
  
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [pendingVerification, setPendingVerification] = useState(false)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Manejar envío del formulario
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded) return

    setLoading(true)
    setError('')

    try {
      // Crear usuario en Clerk
      await signUp.create({
        emailAddress: email,
        password,
        firstName: name.split(' ')[0],
        lastName: name.split(' ').slice(1).join(' ') || '',
      })

      // Preparar verificación de email
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
      setPendingVerification(true)
    } catch (err: any) {
      console.error('Error durante el registro:', err)
      setError(err.errors?.[0]?.message || 'Error durante el registro')
    } finally {
      setLoading(false)
    }
  }

  // Verificar código de email
  const onPressVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded) return

    setLoading(true)
    setError('')

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code,
      })

      if (completeSignUp.status === 'complete') {
        // Activar la sesión - Clerk manejará la sincronización automáticamente
        await setActive({ session: completeSignUp.createdSessionId })
        
        // Redirigir a la página principal
        router.push('/')
      } else {
        setError('Error en la verificación - estado: ' + completeSignUp.status)
      }
    } catch (err: any) {
      console.error('Error durante la verificación:', err)
      setError(err.errors?.[0]?.message || 'Error durante la verificación')
    } finally {
      setLoading(false)
    }
  }

  // Volver al formulario de registro
  const handleBackToSignUp = () => {
    setPendingVerification(false)
    setCode('')
    setError('')
  }

  if (pendingVerification) {
    return (
      <div style={{ 
        padding: '2rem', 
        maxWidth: '400px', 
        margin: '0 auto',
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ 
            margin: '0 0 1rem 0', 
            color: '#333',
            fontSize: '1.5rem'
          }}>
            📧 Verifica tu email
          </h2>
          <p style={{ 
            margin: 0, 
            color: '#666',
            lineHeight: '1.5'
          }}>
            Te hemos enviado un código de verificación a:
          </p>
          <p style={{ 
            margin: '0.5rem 0 1.5rem 0', 
            color: '#0070f3',
            fontWeight: 'bold',
            fontSize: '1.1rem'
          }}>
            {email}
          </p>
          <p style={{ 
            margin: 0, 
            color: '#666',
            fontSize: '0.9rem'
          }}>
            Revisa tu bandeja de entrada y spam.
          </p>
        </div>

        <form onSubmit={onPressVerify}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 'bold',
              color: '#333'
            }}>
              Código de verificación
            </label>
            <input
              value={code}
              placeholder="Ingresa el código de 6 dígitos"
              onChange={(e) => setCode(e.target.value)}
              style={{
                padding: '0.75rem',
                border: '1px solid #ddd',
                borderRadius: '8px',
                width: '100%',
                fontSize: '1rem',
                boxSizing: 'border-box'
              }}
              required
            />
          </div>

          <button 
            type="submit"
            disabled={loading || !code}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: loading || !code ? '#ccc' : '#0070f3',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: loading || !code ? 'not-allowed' : 'pointer',
              width: '100%',
              fontSize: '1rem',
              fontWeight: 'bold',
              marginBottom: '1rem'
            }}
          >
            {loading ? 'Verificando...' : 'Verificar Email'}
          </button>

          <button 
            type="button"
            onClick={handleBackToSignUp}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: 'transparent',
              color: '#666',
              border: '1px solid #ddd',
              borderRadius: '8px',
              cursor: 'pointer',
              width: '100%',
              fontSize: '0.9rem'
            }}
          >
            ← Volver al registro
          </button>
        </form>

        {error && (
          <div style={{ 
            padding: '1rem', 
            background: '#f8d7da', 
            border: '1px solid #f5c6cb',
            borderRadius: '8px',
            color: '#721c24',
            marginTop: '1rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ 
      padding: '2rem', 
      maxWidth: '400px', 
      margin: '0 auto',
      background: 'white',
      borderRadius: '12px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ 
          margin: '0 0 0.5rem 0', 
          color: '#333',
          fontSize: '1.75rem'
        }}>
          🚀 Regístrate en Llakaloans
        </h2>
        <p style={{ 
          margin: 0, 
          color: '#666',
          fontSize: '1rem'
        }}>
          Crea tu cuenta para comenzar
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 'bold',
              color: '#333'
            }}>
              Nombre completo
            </label>
            <input
              type="text"
              placeholder="Ej: Juan Pérez"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={{
                padding: '0.75rem',
                border: '1px solid #ddd',
                borderRadius: '8px',
                width: '100%',
                fontSize: '1rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 'bold',
              color: '#333'
            }}>
              Email
            </label>
            <input
              type="email"
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                padding: '0.75rem',
                border: '1px solid #ddd',
                borderRadius: '8px',
                width: '100%',
                fontSize: '1rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 'bold',
              color: '#333'
            }}>
              Contraseña
            </label>
            <input
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              style={{
                padding: '0.75rem',
                border: '1px solid #ddd',
                borderRadius: '8px',
                width: '100%',
                fontSize: '1rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Información sobre roles */}
          <div style={{ 
            padding: '1rem', 
            backgroundColor: '#f8f9fa', 
            borderRadius: '8px',
            border: '1px solid #e9ecef',
            marginBottom: '1.5rem'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              marginBottom: '0.5rem',
              gap: '0.5rem'
            }}>
              <span style={{ fontSize: '1.2rem' }}>👤</span>
              <strong style={{ color: '#333' }}>Rol asignado: Usuario</strong>
            </div>
            <p style={{ 
              margin: 0, 
              fontSize: '0.85rem', 
              color: '#6c757d',
              lineHeight: '1.4'
            }}>
              Todos los nuevos registros comienzan como <strong>Usuarios</strong>. 
              Los administradores pueden actualizar tu rol posteriormente si es necesario.
            </p>
          </div>
        </div>

        <button 
          type="submit"
          disabled={loading || !name || !email || !password}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: loading || !name || !email || !password ? '#ccc' : '#0070f3',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: loading || !name || !email || !password ? 'not-allowed' : 'pointer',
            width: '100%',
            fontSize: '1rem',
            fontWeight: 'bold',
            marginBottom: '1rem'
          }}
        >
          {loading ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>

        <div style={{ textAlign: 'center' }}>
          <p style={{ 
            margin: 0, 
            color: '#666',
            fontSize: '0.9rem'
          }}>
            ¿Ya tienes cuenta?{' '}
            <a 
              href="/sign-in" 
              style={{ 
                color: '#0070f3', 
                textDecoration: 'none',
                fontWeight: 'bold'
              }}
            >
              Inicia sesión
            </a>
          </p>
        </div>
      </form>

      {error && (
        <div style={{ 
          padding: '1rem', 
          background: '#f8d7da', 
          border: '1px solid #f5c6cb',
          borderRadius: '8px',
          color: '#721c24',
          marginTop: '1.5rem',
          textAlign: 'center'
        }}>
          {error}
        </div>
      )}

      {/* Información adicional */}
      <div style={{ 
        marginTop: '2rem',
        padding: '1rem',
        backgroundColor: '#e7f3ff',
        borderRadius: '8px',
        border: '1px solid #b3d9ff'
      }}>
        <h4 style={{ 
          margin: '0 0 0.5rem 0',
          color: '#0066cc',
          fontSize: '0.9rem'
        }}>
          💡 Información importante
        </h4>
        <ul style={{ 
          margin: 0, 
          paddingLeft: '1rem',
          fontSize: '0.8rem',
          color: '#0066cc',
          lineHeight: '1.4'
        }}>
          <li>Tu cuenta se creará automáticamente en nuestro sistema</li>
          <li>Recibirás un email de verificación</li>
          <li>El rol inicial es "Usuario" por seguridad</li>
        </ul>
      </div>
    </div>
  )
}