// import { NextRequest, NextResponse } from 'next/server';
// import clientPromise from '../../../lib/mongodb';
// import { ObjectId } from 'mongodb';

// interface User {
//   _id?: ObjectId;
//   id?: string;
//   name: string;
//   email: string;
//   createdAt: Date;
// }

// export async function POST(request: NextRequest) {
//   try {
//     const { query, variables, operationName } = await request.json();
//     const client = await clientPromise;
//     const db = client.db();

//     // Query: hello
//     if (query.includes('hello')) {
//       return NextResponse.json({
//         data: {
//           hello: '¡Hola desde GraphQL con MongoDB!'
//         }
//       });
//     }

//     // Query: users - obtener usuarios de MongoDB
//     if (query.includes('users') && !query.includes('createUser')) {
//       try {
//         const users = await db.collection('users').find({}).toArray();
        
//         const formattedUsers = users.map(user => ({
//           id: user._id.toString(),
//           name: user.name,
//           email: user.email,
//           createdAt: user.createdAt
//         }));

//         return NextResponse.json({
//           data: {
//             users: formattedUsers
//           }
//         });
//       } catch (error) {
//         console.error('Error fetching users:', error);
//         return NextResponse.json({
//           errors: [{ message: 'Error al obtener usuarios de la base de datos' }]
//         }, { status: 500 });
//       }
//     }

//     // Mutation: createUser - crear usuario en MongoDB
//     if (query.includes('createUser') && variables) {
//       try {
//         const { name, email } = variables;
        
//         // Validar que el email no exista
//         const existingUser = await db.collection('users').findOne({ email });
//         if (existingUser) {
//           return NextResponse.json({
//             errors: [{ message: 'El email ya está registrado' }]
//           }, { status: 400 });
//         }

//         const newUser = {
//           name,
//           email,
//           createdAt: new Date()
//         };

//         const result = await db.collection('users').insertOne(newUser);
        
//         const createdUser = {
//           id: result.insertedId.toString(),
//           name: newUser.name,
//           email: newUser.email,
//           createdAt: newUser.createdAt
//         };

//         return NextResponse.json({
//           data: {
//             createUser: createdUser
//           }
//         });
//       } catch (error) {
//         console.error('Error creating user:', error);
//         return NextResponse.json({
//           errors: [{ message: 'Error al crear usuario en la base de datos' }]
//         }, { status: 500 });
//       }
//     }

//     // Query: getUser - obtener usuario específico
//     if (query.includes('getUser') && variables) {
//       try {
//         const { id } = variables;
//         const user = await db.collection('users').findOne({ _id: new ObjectId(id) });
        
//         if (!user) {
//           return NextResponse.json({
//             errors: [{ message: 'Usuario no encontrado' }]
//           }, { status: 404 });
//         }

//         const formattedUser = {
//           id: user._id.toString(),
//           name: user.name,
//           email: user.email,
//           createdAt: user.createdAt
//         };

//         return NextResponse.json({
//           data: {
//             getUser: formattedUser
//           }
//         });
//       } catch (error) {
//         console.error('Error fetching user:', error);
//         return NextResponse.json({
//           errors: [{ message: 'Error al obtener usuario' }]
//         }, { status: 500 });
//       }
//     }

//     return NextResponse.json({
//       errors: [{ message: 'Query no reconocida' }]
//     }, { status: 400 });

//   } catch (error) {
//     console.error('Error general:', error);
//     return NextResponse.json({
//       errors: [{ message: 'Error interno del servidor' }]
//     }, { status: 500 });
//   }
// }

// export async function GET() {
//   try {
//     const client = await clientPromise;
//     const db = client.db();
    
//     // Verificar conexión a la base de datos
//     await db.command({ ping: 1 });
    
//     const collections = await db.listCollections().toArray();
//     const collectionNames = collections.map(col => col.name);

//     return NextResponse.json({
//       message: 'Servidor GraphQL con MongoDB funcionando correctamente',
//       database: db.databaseName,
//       collections: collectionNames,
//       availableQueries: [
//         '{ hello }',
//         '{ users { id name email createdAt } }',
//         'query GetUser($id: ID!) { getUser(id: $id) { id name email createdAt } }',
//         'mutation { createUser(name: "Nombre", email: "email@ejemplo.com") { id name email createdAt } }'
//       ]
//     });
//   } catch (error) {
//     console.error('Error connecting to MongoDB:', error);
//     return NextResponse.json({
//       message: 'Servidor GraphQL funcionando pero error en conexión MongoDB',
//       error: 'No se pudo conectar a la base de datos'
//     }, { status: 500 });
//   }
// }




import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { UserRole, ROLES } from '../../../lib/models/UserRole';

interface User {
  _id?: ObjectId;
  id?: string;
  name: string;
  email: string;
  createdAt: Date;
  clerkUserId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { query, variables, operationName } = await request.json();
    const client = await clientPromise;
    const db = client.db();

    // Query: hello
    if (query.includes('hello')) {
      return NextResponse.json({
        data: {
          hello: '¡Hola desde GraphQL con MongoDB!'
        }
      });
    }

    // Mutation: syncUser - Sincronizar usuario de Clerk con nuestra DB
    if (query.includes('syncUser') && variables) {
      try {
        const { clerkUserId, name, email } = variables;
        
        // Buscar usuario por clerkUserId o email
        let user:any = await db.collection('users').findOne({ 
          $or: [
            { clerkUserId },
            { email }
          ]
        });

        if (!user) {
          // Crear nuevo usuario
          const newUser = {
            clerkUserId,
            name,
            email,
            createdAt: new Date()
          };

          const userResult:any = await db.collection('users').insertOne(newUser);
          const userId:any = userResult.insertedId.toString();

          // Crear rol por defecto
          await db.collection('userRoles').insertOne({
            userId,
            clerkUserId,
            role: ROLES.USER,
            createdAt: new Date(),
            updatedAt: new Date()
          });

          // Obtener usuario creado con su rol
          user = await db.collection('users').findOne({ _id: userResult.insertedId });
          const userRole:any = await db.collection('userRoles').findOne({ userId });

          const createdUser:any = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: userRole.role,
            createdAt: user.createdAt
          };

          return NextResponse.json({
            data: {
              syncUser: createdUser
            }
          });
        } else {
          // Actualizar clerkUserId si es necesario
          if (!user.clerkUserId) {
            await db.collection('users').updateOne(
              { _id: user._id },
              { $set: { clerkUserId } }
            );
          }

          // Obtener rol del usuario
          const userRole = await db.collection('userRoles').findOne({ 
            userId: user._id.toString() 
          });

          const existingUser = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: userRole?.role || ROLES.USER,
            createdAt: user.createdAt
          };

          return NextResponse.json({
            data: {
              syncUser: existingUser
            }
          });
        }
      } catch (error) {
        console.error('Error syncing user:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al sincronizar usuario' }]
        }, { status: 500 });
      }
    }

    // Query: getUserByClerkId - Obtener usuario por ID de Clerk
    if (query.includes('getUserByClerkId') && variables) {
      try {
        const { clerkUserId } = variables;
        const user = await db.collection('users').findOne({ clerkUserId });
        
        if (!user) {
          return NextResponse.json({
            errors: [{ message: 'Usuario no encontrado' }]
          }, { status: 404 });
        }

        const userRole = await db.collection('userRoles').findOne({ 
          userId: user._id.toString() 
        });

        const formattedUser = {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: userRole?.role || ROLES.USER,
          createdAt: user.createdAt
        };

        return NextResponse.json({
          data: {
            getUserByClerkId: formattedUser
          }
        });
      } catch (error) {
        console.error('Error fetching user by clerk ID:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al obtener usuario' }]
        }, { status: 500 });
      }
    }

    // Query: getUserByEmail - Obtener usuario por email
    if (query.includes('getUserByEmail') && variables) {
      try {
        const { email } = variables;
        const user = await db.collection('users').findOne({ email });
        
        if (!user) {
          return NextResponse.json({
            errors: [{ message: 'Usuario no encontrado' }]
          }, { status: 404 });
        }

        const userRole = await db.collection('userRoles').findOne({ 
          userId: user._id.toString() 
        });

        const formattedUser = {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: userRole?.role || ROLES.USER,
          createdAt: user.createdAt
        };

        return NextResponse.json({
          data: {
            getUserByEmail: formattedUser
          }
        });
      } catch (error) {
        console.error('Error fetching user by email:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al obtener usuario' }]
        }, { status: 500 });
      }
    }

    // Query: getUserRole - obtener rol del usuario
    if (query.includes('getUserRole') && variables) {
      try {
        const { userId } = variables;
        const userRole = await db.collection('userRoles').findOne({ userId });
        
        if (!userRole) {
          return NextResponse.json({
            errors: [{ message: 'Rol de usuario no encontrado' }]
          }, { status: 404 });
        }

        const formattedUserRole = {
          id: userRole._id.toString(),
          role: userRole.role,
          createdAt: userRole.createdAt,
          updatedAt: userRole.updatedAt
        };

        return NextResponse.json({
          data: {
            getUserRole: formattedUserRole
          }
        });
      } catch (error) {
        console.error('Error fetching user role:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al obtener rol del usuario' }]
        }, { status: 500 });
      }
    }

    // Mutation: createUserWithRole - crear usuario en MongoDB
    if (query.includes('createUserWithRole') && variables) {
      try {
        const { name, email, role = ROLES.USER } = variables;
        
        // Validar que el email no exista
        const existingUser = await db.collection('users').findOne({ email });
        if (existingUser) {
          return NextResponse.json({
            errors: [{ message: 'El email ya está registrado' }]
          }, { status: 400 });
        }

        // Validar rol
        const validRoles = Object.values(ROLES);
        if (!validRoles.includes(role)) {
          return NextResponse.json({
            errors: [{ message: 'Rol no válido' }]
          }, { status: 400 });
        }

        const newUser = {
          name,
          email,
          createdAt: new Date()
        };

        // Crear usuario
        const userResult = await db.collection('users').insertOne(newUser);
        const userId = userResult.insertedId.toString();

        // Crear rol de usuario
        const userRole: UserRole = {
          userId,
          role,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        await db.collection('userRoles').insertOne(userRole);
        
        const createdUser = {
          id: userId,
          name: newUser.name,
          email: newUser.email,
          createdAt: newUser.createdAt,
          role: role
        };

        return NextResponse.json({
          data: {
            createUserWithRole: createdUser
          }
        });
      } catch (error) {
        console.error('Error creating user with role:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al crear usuario con rol' }]
        }, { status: 500 });
      }
    }

    // Mutation: updateUserRole - actualizar rol del usuario
    if (query.includes('updateUserRole') && variables) {
      try {
        const { userId, role } = variables;
        
        // Validar rol
        const validRoles = Object.values(ROLES);
        if (!validRoles.includes(role)) {
          return NextResponse.json({
            errors: [{ message: 'Rol no válido' }]
          }, { status: 400 });
        }

        const result = await db.collection('userRoles').updateOne(
          { userId },
          { 
            $set: { 
              role, 
              updatedAt: new Date() 
            } 
          }
        );

        if (result.matchedCount === 0) {
          return NextResponse.json({
            errors: [{ message: 'Usuario no encontrado' }]
          }, { status: 404 });
        }

        const updatedRole:any = await db.collection('userRoles').findOne({ userId });

        return NextResponse.json({
          data: {
            updateUserRole: {
              id: updatedRole._id.toString(),
              role: updatedRole.role,
              createdAt: updatedRole.createdAt,
              updatedAt: updatedRole.updatedAt
            }
          }
        });
      } catch (error) {
        console.error('Error updating user role:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al actualizar rol del usuario' }]
        }, { status: 500 });
      }
    }

    // Query: users - obtener usuarios de MongoDB
    if (query.includes('users') && !query.includes('createUser')) {
      try {
        const users = await db.collection('users').find({}).toArray();
        
        // Obtener roles para cada usuario
        const usersWithRoles = await Promise.all(
          users.map(async (user) => {
            const userRole = await db.collection('userRoles').findOne({ 
              userId: user._id.toString() 
            });
            
            return {
              id: user._id.toString(),
              name: user.name,
              email: user.email,
              createdAt: user.createdAt,
              role: userRole?.role || ROLES.USER,
              clerkUserId: user.clerkUserId
            };
          })
        );

        return NextResponse.json({
          data: {
            users: usersWithRoles
          }
        });
      } catch (error) {
        console.error('Error fetching users:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al obtener usuarios de la base de datos' }]
        }, { status: 500 });
      }
    }

    // Query: getUser - obtener usuario específico
    if (query.includes('getUser') && variables) {
      try {
        const { id } = variables;
        const user = await db.collection('users').findOne({ _id: new ObjectId(id) });
        
        if (!user) {
          return NextResponse.json({
            errors: [{ message: 'Usuario no encontrado' }]
          }, { status: 404 });
        }

        const userRole = await db.collection('userRoles').findOne({ 
          userId: user._id.toString() 
        });

        const formattedUser = {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
          role: userRole?.role || ROLES.USER
        };

        return NextResponse.json({
          data: {
            getUser: formattedUser
          }
        });
      } catch (error) {
        console.error('Error fetching user:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al obtener usuario' }]
        }, { status: 500 });
      }
    }

    // Mutation: createFirstAdmin - Crear el primer administrador
    if (query.includes('createFirstAdmin') && variables) {
      try {
        const { email, name } = variables;
        
        // Verificar si ya existe un administrador
        const adminRoles = await db.collection('userRoles').find({ 
          role: { $in: [ROLES.ADMIN, ROLES.SUPER_ADMIN] } 
        }).toArray();
        
        if (adminRoles.length > 0) {
          return NextResponse.json({
            errors: [{ message: 'Ya existe un administrador en el sistema' }]
          }, { status: 400 });
        }

        // Verificar si el usuario ya existe
        const existingUser = await db.collection('users').findOne({ email });
        let userId;

        if (existingUser) {
          userId = existingUser._id.toString();
          // Actualizar rol a administrador
          await db.collection('userRoles').updateOne(
            { userId },
            { 
              $set: { 
                role: ROLES.ADMIN,
                updatedAt: new Date()
              } 
            }
          );
        } else {
          // Crear nuevo usuario administrador
          const newUser = {
            name: name || 'Administrador Principal',
            email,
            createdAt: new Date()
          };

          const userResult = await db.collection('users').insertOne(newUser);
          userId = userResult.insertedId.toString();

          // Crear rol de administrador
          await db.collection('userRoles').insertOne({
            userId,
            role: ROLES.ADMIN,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }

        const user:any = await db.collection('users').findOne({ _id: new ObjectId(userId) });
        const userRole:any = await db.collection('userRoles').findOne({ userId });

        return NextResponse.json({
          data: {
            createFirstAdmin: {
              id: user._id.toString(),
              name: user.name,
              email: user.email,
              role: userRole.role,
              createdAt: user.createdAt
            }
          }
        });
      } catch (error) {
        console.error('Error creating first admin:', error);
        return NextResponse.json({
          errors: [{ message: 'Error al crear administrador' }]
        }, { status: 500 });
      }
    }

    return NextResponse.json({
      errors: [{ message: 'Query no reconocida' }]
    }, { status: 400 });

  } catch (error) {
    console.error('Error general:', error);
    return NextResponse.json({
      errors: [{ message: 'Error interno del servidor' }]
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db();
    
    // Verificar conexión a la base de datos
    await db.command({ ping: 1 });
    
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(col => col.name);

    // Obtener estadísticas de usuarios
    const usersCount = await db.collection('users').countDocuments();
    const userRolesCount = await db.collection('userRoles').countDocuments();

    // Obtener distribución de roles
    const roleDistribution = await db.collection('userRoles').aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]).toArray();

    return NextResponse.json({
      message: 'Servidor GraphQL con MongoDB funcionando correctamente',
      database: db.databaseName,
      collections: collectionNames,
      statistics: {
        totalUsers: usersCount,
        totalRoles: userRolesCount,
        roleDistribution: roleDistribution
      },
      availableQueries: [
        '{ hello }',
        '{ users { id name email createdAt role } }',
        'query GetUserByClerkId($clerkUserId: String!) { getUserByClerkId(clerkUserId: $clerkUserId) { id name email role } }',
        'query GetUserByEmail($email: String!) { getUserByEmail(email: $email) { id name email role } }',
        'mutation SyncUser($clerkUserId: String!, $name: String!, $email: String!) { syncUser(clerkUserId: $clerkUserId, name: $name, email: $email) { id name email role } }',
        'mutation CreateFirstAdmin($email: String!, $name: String) { createFirstAdmin(email: $email, name: $name) { id name email role } }',
        'mutation UpdateUserRole($userId: String!, $role: String!) { updateUserRole(userId: $userId, role: $role) { id role updatedAt } }'
      ]
    });
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    return NextResponse.json({
      message: 'Servidor GraphQL funcionando pero error en conexión MongoDB',
      error: 'No se pudo conectar a la base de datos'
    }, { status: 500 });
  }
}