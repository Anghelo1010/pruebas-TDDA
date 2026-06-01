describe('Módulo de Cronograma Oficial - Administrador', () => {
  
  beforeEach(() => {
    // === [PREPARACIÓN GLOBAL] ===
    // 1. Configuración de usuario mock (Rol: CRUE)
    const mockUser = {
      id: "user_crue_001",
      rol: "crue",
      nombre: "Admin General",
      centro_estudiantil: ["CENTRO_1", "CENTRO_2"]
    };

    localStorage.setItem('pocketbase_auth', JSON.stringify({
      token: "fake_token",
      model: mockUser
    }));

    // 2. Interceptor de datos para simular la respuesta del backend
    cy.intercept('GET', '**/collections/actividades/records**', {
      statusCode: 200,
      body: { 
        items: [
          { 
            id: 'act_01', 
            titulo: 'Bienvenida Nuevos 2026', 
            estado: 'aceptado', 
            fecha: '2026-02-15', 
            hora: '09:00',
            expand: {
              centro_estudiantil: { 
                nombre: 'Centro de Sistemas',
                colorPrimario: '#0B467D',
                colorSecundario: '#ffffff',
                expand: { carrera: { nombre: 'Ingeniería de Sistemas' } }
              }
            }
          }
        ] 
      }
    }).as('loadCronograma');

    cy.visit('http://localhost:5173/administrador/cronograma');
  });

  // --- TC-16: PREVISUALIZACIÓN Y PDF ---
  it('TC-16: Verificar la previsualización del cronograma y descarga de PDF', () => {
    // === [PREPARACIÓN] ===
    cy.wait('@loadCronograma');

    // === [LÓGICA / ACCIONES] ===
    // El usuario interactúa visualizando la tabla de datos renderizada
    // y ejecuta la acción de exportación haciendo clic en el botón correspondiente.
    cy.contains('button', 'Descargar PDF').click();

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que los componentes del encabezado general carguen correctamente
    cy.get('h1').should('contain', 'CRUE – Cronograma General');
    cy.get('table').should('be.visible');

    // 2. Validar que la información de la actividad sea visible para el usuario
    cy.contains('p', 'Bienvenida Nuevos 2026').should('be.visible');

    // 3. Validar de forma independiente las etiquetas de centro y carrera
    cy.contains('span', 'Centro de Sistemas').should('be.visible');
    cy.contains('span', 'Ingeniería de Sistemas').should('be.visible');

    // 4. Validar que se asigne el estilo dinámico (Chip de color) según la configuración
    cy.get('span.rounded-full').first()
      .should('have.attr', 'style')
      .and('include', 'background-color');

    // 5. Validar que el botón de descarga se encuentre activo mostrando el conteo correcto
    cy.contains('button', 'Descargar PDF')
      .should('not.be.disabled')
      .and('contain', '(1)');
  });

  // --- TC-17: ESTADO VACÍO ---
  it('TC-17: Verificar mensaje de "No hay actividades" y botón deshabilitado', () => {
    // === [PREPARACIÓN] ===
    // Se sobreescribe la petición del backend para interceptar una lista de registros vacía
    cy.intercept('GET', '**/collections/actividades/records**', {
      statusCode: 200,
      body: { items: [] }
    }).as('loadEmpty');

    cy.visit('http://localhost:5173/administrador/cronograma');
    cy.wait('@loadEmpty');

    // === [LÓGICA / ACCIONES] ===
    // En este escenario simulado, el flujo del usuario se centra en la lectura de la interfaz 
    // restrictiva debido a la ausencia de datos en el servidor.

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que la acción de descarga quede bloqueada mediante el estado deshabilitado
    cy.contains('button', 'Descargar PDF').should('be.disabled');

    // 2. Validar que se dispare el mensaje alternativo (v-if) informando la falta de actividades
    cy.contains('No hay actividades aceptadas para mostrar').should('be.visible');
    
    // 3. Validar que la tabla de datos permanezca limpia y sin filas cargadas
    cy.get('table tbody tr').should('not.exist');
  });

  // --- TC-18: ADAPTABILIDAD POR ROL ---
  it('TC-18: Verificar que el encabezado cambie correctamente para el rol Dirección de Carrera', () => {
    // === [PREPARACIÓN] ===
    // Configuración específica de datos para simular un perfil de Dirección de Carrera
    const mockDirector = {
      id: "dir_002",
      rol: "direccion_carrera",
      carrera_nombre: "Ingeniería Civil",
      carrera: "ID_CIVIL_123"
    };

    cy.intercept('GET', '**/collections/actividades/records**', {
      statusCode: 200,
      body: { items: [] } 
    }).as('loadDirectorData');

    // === [LÓGICA / ACCIONES] ===
    // Inyección de la sesión mockeada justo antes de cargar el entorno de la página web
    cy.visit('http://localhost:5173/administrador/cronograma', {
      onBeforeLoad(win) {
        win.localStorage.setItem('pocketbase_auth', JSON.stringify({
          token: "fake_token_director",
          model: mockDirector
        }));
      }
    });

    cy.wait('@loadDirectorData');

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar la adaptabilidad del Título Principal según las propiedades del rol
    cy.get('h1').should('contain', 'Dirección de Carrera');
    
    // 2. Validar la actualización contextual del Subtítulo con el nombre de la carrera asignada
    cy.get('h2').should('contain', 'Dirección de Carrera de Ingeniería Civil');

    // 3. Validar la presencia del contenedor del estado de rol actual en la interfaz
    cy.contains('div', 'Rol actual:').should('be.visible');

    // 4. Validar que la interfaz mantenga el botón de PDF visible como componente del módulo
    cy.contains('button', 'Descargar PDF').should('be.visible');
  });

});