'use client'

import { useUser, UserButton } from '@clerk/nextjs'
import { useUserRole } from '../hooks/useUserRole'
import { useState, useEffect } from 'react'

interface User {
  id: string
  name: string
  email: string
  createdAt: string
  role?: string
}

interface GraphQLResponse {
  data?: {
    hello?: string
    users?: User[]
    createUser?: User
    getUser?: User
  }
  errors?: Array<{ message: string }>
}

export default function HomeClient() {
  const { isSignedIn, user, isLoaded } = useUser()
  const { userRole, hasPermission } = useUserRole()
  const [helloData, setHelloData] = useState<string>('')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [mounted, setMounted] = useState(false)
  const [dbStatus, setDbStatus] = useState<string>('')

  useEffect(() => {
    setMounted(true)
    checkDatabaseStatus()
  }, [])

  const checkDatabaseStatus = async () => {
    try {
      const response = await fetch('/api/graphql')
      const result = await response.json()
      setDbStatus(result.message || 'Conectado a MongoDB')
    } catch (err) {
      setDbStatus('Error conectando a MongoDB')
    }
  }

  const fetchGraphQL = async (query: string, variables?: any): Promise<GraphQLResponse> => {
    setLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          query,
          variables 
        }),
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error'
      setError(errorMessage)
      return { errors: [{ message: errorMessage }] }
    } finally {
      setLoading(false)
    }
  }

  const fetchHello = async () => {
    const result = await fetchGraphQL(`
      query {
        hello
      }
    `)
    
    if (result.data?.hello) {
      setHelloData(result.data.hello)
    } else if (result.errors) {
      setError(result.errors[0].message)
    }
  }

  const fetchUsers = async () => {
    const result = await fetchGraphQL(`
      query {
        users {
          id
          name
          email
          createdAt
          role
        }
      }
    `)
    
    if (result.data?.users) {
      setUsers(result.data.users)
    } else if (result.errors) {
      setError(result.errors[0].message)
    }
  }

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newUserName || !newUserEmail) {
      setError('Nombre y email son requeridos')
      return
    }

    // Solo administradores y superusuarios pueden crear usuarios
    if (!hasPermission('administrador')) {
      setError('No tienes permisos para crear usuarios')
      return
    }

    const result:any = await fetchGraphQL(`
      mutation CreateUserWithRole($name: String!, $email: String!) {
        createUserWithRole(name: $name, email: $email, role: "usuario") {
          id
          name
          email
          role
          createdAt
        }
      }
    `, {
      name: newUserName,
      email: newUserEmail
    })

    if (result.data?.createUserWithRole) {
      await fetchUsers()
      setNewUserName('')
      setNewUserEmail('')
      setError('')
    } else if (result.errors) {
      setError(result.errors[0].message)
    }
  }

  const updateUserRole = async (userId: string, newRole: string) => {
    if (!hasPermission('administrador')) {
      setError('No tienes permisos para actualizar roles')
      return
    }

    const result:any = await fetchGraphQL(`
      mutation UpdateUserRole($userId: String!, $role: String!) {
        updateUserRole(userId: $userId, role: $role) {
          id
          role
          updatedAt
        }
      }
    `, {
      userId,
      role: newRole
    })

    if (result.data?.updateUserRole) {
      await fetchUsers()
      setError('')
    } else if (result.errors) {
      setError(result.errors[0].message)
    }
  }

  useEffect(() => {
    if (isSignedIn && mounted) {
      fetchHello()
      fetchUsers()
    }
  }, [isSignedIn, mounted])

  if (!mounted || !isLoaded) {
    return (
      <div style={{ 
        padding: '2rem', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        height: '100vh'
      }}>
        <div>Cargando...</div>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRoleBadgeColor = (role: string) => {
    const colors = {
      'usuario': '#6c757d',
      'empleado': '#17a2b8',
      'administrador': '#28a745',
      'sudo': '#dc3545'
    }
    return colors[role as keyof typeof colors] || '#6c757d'
  }

  const getPermissionsText = (role: string) => {
    const permissions = {
      'usuario': 'Acceso básico a la aplicación',
      'empleado': 'Gestión de contenido y operaciones',
      'administrador': 'Gestión completa de usuarios y sistema',
      'sudo': 'Control total del sistema y configuración'
    }
    return permissions[role as keyof typeof permissions] || 'Sin permisos definidos'
  }

  const renderRoleInfo = () => {
    if (!userRole) return null

    return (
      <div style={{ 
        background: '#e8f5e8', 
        padding: '1.5rem', 
        borderRadius: '12px',
        marginBottom: '2rem',
        border: '2px solid #4caf50',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ 
          margin: '0 0 1rem 0', 
          color: '#2d5016',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          🛡️ Información de Rol y Permisos
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <p style={{ margin: '0.5rem 0', fontSize: '1.1rem' }}>
              <strong>Rol actual:</strong>{' '}
              <span style={{
                backgroundColor: getRoleBadgeColor(userRole.role),
                color: 'white',
                padding: '0.25rem 0.75rem',
                borderRadius: '20px',
                fontSize: '0.9rem',
                marginLeft: '0.5rem'
              }}>
                {userRole.role.toUpperCase()}
              </span>
            </p>
            <p style={{ margin: '0.5rem 0', color: '#666' }}>
              <strong>Permisos:</strong> {getPermissionsText(userRole.role)}
            </p>
          </div>
          <div>
            <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
              <strong>Nivel de acceso:</strong>{' '}
              {userRole.role === 'sudo' ? 'Máximo' : 
               userRole.role === 'administrador' ? 'Alto' :
               userRole.role === 'empleado' ? 'Medio' : 'Básico'}
            </p>
            <p style={{ margin: '0.5rem 0', fontSize: '0.9rem', color: '#666' }}>
              <strong>Miembro desde:</strong> {formatDate(userRole.createdAt.toString())}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <h1 style={{ color: '#333', margin: 0 }}>🚀 Llakaloans App</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {isSignedIn && (
            <>
              <div style={{ 
                padding: '0.5rem 1rem', 
                backgroundColor: '#0070f3',
                color: 'white',
                borderRadius: '20px',
                fontSize: '0.9rem'
              }}>
                👤 {user.firstName} {user.lastName}
              </div>
              <UserButton afterSignOutUrl="/" />
            </>
          )}
        </div>
      </div>
      
      {/* Estado de la base de datos */}
      <div style={{ 
        padding: '0.75rem 1rem', 
        borderRadius: '8px',
        marginBottom: '2rem',
        backgroundColor: dbStatus.includes('Error') ? '#f8d7da' : '#d1ecf1',
        color: dbStatus.includes('Error') ? '#721c24' : '#0c5460',
        border: `1px solid ${dbStatus.includes('Error') ? '#f5c6cb' : '#bee5eb'}`,
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <span style={{ fontSize: '1.2rem' }}>
          {dbStatus.includes('Error') ? '❌' : '✅'}
        </span>
        <div>
          <strong>Estado de la Base de Datos:</strong> {dbStatus}
        </div>
      </div>
      
      {isSignedIn ? (
        <div>
          {/* Banner de bienvenida */}
          <div style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
            padding: '2rem', 
            borderRadius: '16px',
            marginBottom: '2rem',
            color: 'white',
            textAlign: 'center'
          }}>
            <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem' }}>
              ¡Bienvenido de vuelta, {user.firstName}! 👋
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: '1.1rem' }}>
              {user.primaryEmailAddress?.emailAddress}
            </p>
          </div>

          {/* Información del rol */}
          {renderRoleInfo()}

          {/* Paneles de acceso según rol */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
            gap: '1.5rem',
            marginBottom: '2rem'
          }}>
            {hasPermission('empleado') && (
              <div style={{ 
                background: 'linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%)', 
                padding: '1.5rem', 
                borderRadius: '12px',
                border: '2px solid #fdcb6e',
                boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
              }}>
                <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  🔧 Panel de Empleado
                </h4>
                <p style={{ margin: '0 0 1rem 0' }}>Acceso a herramientas internas y gestión de operaciones.</p>
                <button style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#e17055',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}>
                  Acceder a Herramientas
                </button>
              </div>
            )}

            {hasPermission('administrador') && (
              <div style={{ 
                background: 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)', 
                padding: '1.5rem', 
                borderRadius: '12px',
                border: '2px solid #3498db',
                boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
              }}>
                <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  👑 Panel de Administrador
                </h4>
                <p style={{ margin: '0 0 1rem 0' }}>Gestión completa de usuarios, roles y configuración del sistema.</p>
                <button style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#0984e3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}>
                  Gestionar Sistema
                </button>
              </div>
            )}

            {hasPermission('sudo') && (
              <div style={{ 
                background: 'linear-gradient(135deg, #fd79a8 0%, #e84393 100%)', 
                padding: '1.5rem', 
                borderRadius: '12px',
                border: '2px solid #e84393',
                boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
              }}>
                <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  ⚡ Panel Sudo
                </h4>
                <p style={{ margin: '0 0 1rem 0' }}>Control total del sistema, configuración avanzada y auditoría.</p>
                <button style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#e84393',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}>
                  Acceso Total
                </button>
              </div>
            )}
          </div>

          {/* Sección GraphQL */}
          <div style={{ 
            background: '#f8f9fa', 
            padding: '2rem', 
            borderRadius: '12px',
            border: '1px solid #e9ecef'
          }}>
            <h3 style={{ margin: '0 0 1.5rem 0', color: '#495057' }}>
              🗄️ GraphQL con MongoDB
            </h3>
            
            {loading && (
              <div style={{ 
                padding: '1rem', 
                background: '#fff3cd', 
                border: '1px solid #ffeaa7',
                borderRadius: '8px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span>⏳</span> Cargando...
              </div>
            )}
            
            {error && (
              <div style={{ 
                padding: '1rem', 
                background: '#f8d7da', 
                border: '1px solid #f5c6cb',
                borderRadius: '8px',
                color: '#721c24',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span>❌</span> Error: {error}
              </div>
            )}

            {/* Sección Hello */}
            <div style={{ 
              padding: '1.5rem', 
              border: '2px solid #e9ecef', 
              borderRadius: '8px',
              marginBottom: '1.5rem',
              background: 'white'
            }}>
              <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                🌟 Query: Hello
              </h4>
              <p style={{ margin: '0 0 1rem 0' }}>
                <strong>Respuesta:</strong>{' '}
                <span style={{ 
                  backgroundColor: '#e3f2fd', 
                  padding: '0.25rem 0.5rem', 
                  borderRadius: '4px',
                  fontFamily: 'monospace'
                }}>
                  {helloData || 'No cargado'}
                </span>
              </p>
              <button 
                onClick={fetchHello}
                style={{ 
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#0070f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
                disabled={loading}
              >
                Probar Hello
              </button>
            </div>

            {/* Sección Users */}
            <div style={{ 
              padding: '1.5rem', 
              border: '2px solid #e9ecef', 
              borderRadius: '8px',
              marginBottom: '1.5rem',
              background: 'white'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  👥 Gestión de Usuarios ({users.length})
                </h4>
                <button 
                  onClick={fetchUsers}
                  style={{ 
                    padding: '0.5rem 1rem',
                    backgroundColor: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                  disabled={loading}
                >
                  Actualizar Lista
                </button>
              </div>
              
              {users.length > 0 ? (
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  {users.map(user => (
                    <div key={user.id} style={{ 
                      padding: '1rem', 
                      border: '1px solid #dee2e6', 
                      borderRadius: '8px',
                      backgroundColor: '#f8f9fa',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <strong>{user.name}</strong>
                          <span style={{
                            backgroundColor: getRoleBadgeColor(user.role || 'usuario'),
                            color: 'white',
                            padding: '0.125rem 0.5rem',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            fontWeight: 'bold'
                          }}>
                            {user.role?.toUpperCase() || 'USUARIO'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '0.25rem' }}>
                          {user.email}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#adb5bd' }}>
                          Creado: {formatDate(user.createdAt)}
                        </div>
                      </div>
                      
                      {hasPermission('administrador') && user.role !== 'sudo' && (
                        <select
                          value={user.role || 'usuario'}
                          onChange={(e) => updateUserRole(user.id, e.target.value)}
                          style={{
                            padding: '0.5rem',
                            border: '1px solid #ced4da',
                            borderRadius: '6px',
                            fontSize: '0.9rem',
                            minWidth: '120px'
                          }}
                        >
                          <option value="usuario">Usuario</option>
                          <option value="empleado">Empleado</option>
                          <option value="administrador">Administrador</option>
                          {hasPermission('sudo') && <option value="sudo">Sudo</option>}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ 
                  padding: '2rem', 
                  textAlign: 'center', 
                  color: '#6c757d',
                  border: '2px dashed #dee2e6',
                  borderRadius: '8px'
                }}>
                  No hay usuarios en la base de datos
                </div>
              )}
            </div>

            {/* Sección Create User - Solo para administradores */}
            {hasPermission('administrador') && (
              <div style={{ 
                padding: '1.5rem', 
                border: '2px solid #e9ecef', 
                borderRadius: '8px',
                background: 'white'
              }}>
                <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  ➕ Crear Nuevo Usuario
                </h4>
                <form onSubmit={createUser}>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 1fr auto',
                    gap: '1rem',
                    marginBottom: '1rem',
                    alignItems: 'end'
                  }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>
                        Nombre completo
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Juan Pérez"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        style={{
                          padding: '0.75rem',
                          border: '1px solid #ced4da',
                          borderRadius: '6px',
                          width: '100%',
                          fontSize: '1rem'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>
                        Email
                      </label>
                      <input
                        type="email"
                        placeholder="correo@ejemplo.com"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        style={{
                          padding: '0.75rem',
                          border: '1px solid #ced4da',
                          borderRadius: '6px',
                          width: '100%',
                          fontSize: '1rem'
                        }}
                      />
                    </div>
                    <button 
                      type="submit"
                      style={{ 
                        padding: '0.75rem 1.5rem',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        height: 'fit-content'
                      }}
                      disabled={loading || !newUserName || !newUserEmail}
                    >
                      {loading ? 'Creando...' : 'Crear Usuario'}
                    </button>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#6c757d' }}>
                    💡 Los nuevos usuarios se crearán con rol "Usuario" por defecto
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div style={{ 
            background: '#fff3cd', 
            padding: '2rem', 
            borderRadius: '12px',
            marginBottom: '2rem',
            textAlign: 'center',
            border: '2px solid #ffeaa7'
          }}>
            <h2 style={{ margin: '0 0 1rem 0', color: '#856404' }}>🔐 Acceso Requerido</h2>
            <p style={{ margin: 0, fontSize: '1.1rem', color: '#856404' }}>
              Por favor inicia sesión para acceder al sistema de Llakaloans
            </p>
          </div>
          <div style={{ 
            padding: '2rem', 
            border: '2px dashed #dee2e6', 
            borderRadius: '12px',
            background: '#f8f9fa',
            textAlign: 'center'
          }}>
            <p style={{ margin: 0, color: '#6c757d', fontSize: '1rem' }}>
              <em>Inicia sesión para gestionar usuarios y acceder a todas las funcionalidades</em>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}