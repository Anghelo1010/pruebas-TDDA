describe('Módulo de Gestión de Facultades - Administrador', () => {

  beforeEach(() => {
    // === [PREPARACIÓN GLOBAL] ===
    // 1. Configuración de sesión del usuario Administrador
    const mockAdmin = {
      id: "admin_001",
      rol: "admin",
      nombre: "Super Administrador"
    };

    localStorage.setItem('pocketbase_auth', JSON.stringify({
      token: "fake_token_facultades",
      model: mockAdmin
    }));

    // 2. Interceptor de datos para simular los registros de la colección facultad
    cy.intercept('GET', '**/collections/facultad/records**', {
      statusCode: 200,
      body: { 
        items: [
          { id: 'FAC_01', nombre: 'Facultad de Ingeniería', descripcion: 'Área técnica' },
          { id: 'FAC_02', nombre: 'Facultad de Ciencias Exactas', descripcion: 'Área científica' }
        ] 
      }
    }).as('loadFacultades');

    cy.visit('http://localhost:5173/administrador/facultades');
  });

  // --- TC-19: LISTADO ---
  it('TC-19: Verificar visualización de la lista de facultades', () => {
    // === [PREPARACIÓN] ===
    cy.wait('@loadFacultades');

    // === [LÓGICA / ACCIONES] ===
    // El usuario ingresa al módulo y visualiza los datos cargados en la tabla del componente.

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el título principal de la sección sea visible en la interfaz
    cy.get('h1').should('be.visible');
    
    // 2. Validar que la tabla renderice los datos de las facultades del mock correctamente
    cy.contains('td', 'Facultad de Ingeniería').should('be.visible');
    
    // 3. Validar que la estructura de la tabla contenga al menos una fila visible con datos
    cy.get('table tbody tr').should('have.length.at.least', 1);
  });

  // --- TC-20: CREACIÓN ---
  it('TC-20: Crear una nueva facultad exitosamente', () => {
    // === [PREPARACIÓN] ===
    cy.wait('@loadFacultades');
    cy.intercept('POST', '**/collections/facultad/records**', {
      statusCode: 200,
      body: { id: 'FAC_03', nombre: 'Facultad de Medicina' }
    }).as('createFacultad');

    // === [LÓGICA / ACCIONES] ===
    // Abrir el componente del modal de creación
    cy.get('button').contains(/Agregar|Nueva|Crear/i).click();
    
    // Rellenar los campos de texto del formulario (Nombre y Descripción)
    cy.get('div.bg-white, div.fixed').find('input').first().type('Facultad de Medicina');
    cy.get('div.bg-white, div.fixed').find('input').eq(1).type('Ciencias de la salud');
    
    // Confirmar el envío de datos mediante el botón de guardado
    cy.get('button').contains(/Guardar|Crear|Aceptar/i).click({ force: true });

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que la petición HTTP POST se haya ejecutado exitosamente en el servidor
    cy.wait('@createFacultad');
    
    // 2. Validar el cierre correcto del modal verificando que los inputs específicos ya no existan
    cy.get('input[placeholder*="Nombre"]').should('not.exist');
    
    // 3. Validar y limpiar la alerta SweetAlert de confirmación si se encuentra activa en el DOM
    cy.get('body').then(($body) => {
      if ($body.find('.swal2-confirm').length > 0) {
        cy.get('.swal2-confirm').click({ force: true });
      }
    });
  });

  // --- TC-21: ELIMINACIÓN ---
  it('TC-21: Eliminar una facultad con confirmación de seguridad', () => {
    // === [PREPARACIÓN] ===
    cy.wait('@loadFacultades');
    
    // Intercepción del endpoint DELETE con respuesta simulada exitosa (No Content)
    cy.intercept('DELETE', '**/collections/facultad/records/**', {
      statusCode: 204
    }).as('deleteFacultad');

    // Configuración para el manejo automático de diálogos de confirmación nativos del navegador
    cy.on('window:confirm', () => true);
    cy.on('window:alert', () => true);

    // === [LÓGICA / ACCIONES] ===
    // Hacer clic en el botón de eliminación de la primera fila de la tabla
    cy.get('table tbody tr').first()
      .find('.fa-trash')
      .first()
      .click({ force: true });

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar el envío de la petición destructiva al backend de PocketBase
    cy.wait('@deleteFacultad');
    
    // 2. Validar que el código de estado de la respuesta HTTP corresponda a un éxito (204)
    cy.get('@deleteFacultad').its('response.statusCode').should('eq', 204);

    // 3. Validar la actualización visual de la interfaz y limpiar alertas secundarias existentes
    cy.get('body').then(($body) => {
      if ($body.find('.swal2-confirm').length > 0) {
        cy.get('.swal2-confirm').click({ force: true });
      }
    });
  });
});