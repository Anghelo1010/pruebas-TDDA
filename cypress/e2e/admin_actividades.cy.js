describe('Módulo de Gestión de Actividades - Administrador', () => {
  
  beforeEach(() => {
    // === [PREPARACIÓN GLOBAL] ===
    // Configuración de usuario mock (Rol: Dirección de Carrera)
    const mockUser = {
      id: "user_123",
      rol: "direccion_carrera",
      carrera: "Ing. de Sistemas",
      centro_estudiantil: ["CENTRO_001"]
    };

    // Seteamos el storage para simular sesión iniciada
    localStorage.setItem('pocketbase_auth', JSON.stringify({
      token: "fake_token",
      model: mockUser
    }));

    // Interceptor global para la carga de la tabla
    cy.intercept('GET', '**/collections/actividades/records**', {
      statusCode: 200,
      body: { 
        items: [
          { id: '1', titulo: 'Actividad Existente', estado: 'revisión', fecha: '2025-10-10', hora: '10:00' }
        ] 
      }
    }).as('loadData');

    cy.visit('http://localhost:5173/administrador/actividades');
  });

  // --- TC-11: VERIFICACIÓN DE MODAL Y RESET ---
  it('TC-11: Abrir el modal de creación y verificar limpieza (resetForm)', () => {
    // === [LÓGICA / ACCIONES] ===
    // Abrir el modal de nueva actividad
    cy.contains('button', 'Crear Nueva Actividad').click();
    
    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el modal aparezca buscando el texto del encabezado
    cy.get('h2, p').contains('nueva actividad', { matchCase: false }).should('be.visible');

    // 2. Validar que los inputs estén limpios y vacíos por el método resetForm()
    cy.get('input[placeholder*="Título"]').should('have.value', '');
    cy.get('textarea').should('have.value', '');
    
    // 3. Validar la consistencia del color por defecto definido en data()
    cy.get('input[type="color"]').should('have.value', '#914242');
  });

  // --- TC-12: VALIDACIÓN DE ERRORES ---
  it('TC-12: Validar errores de formulario (Validación Swal)', () => {
    // === [LÓGICA / ACCIONES] ===
    // Abrir formulario y forzar el envío de datos en blanco
    cy.contains('button', 'Crear Nueva Actividad').click();
    cy.get('div.bg-white').contains('button', 'Crear').click({ force: true });

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el SweetAlert despliegue el aviso de restricción "Error"
    cy.get('.swal2-title', { timeout: 10000 }).should('be.visible').and('contain', 'Error');
    
    // 2. Validar que el contenedor del cuerpo exija rellenar los datos del título
    cy.get('.swal2-html-container').should('contain', 'Completa el título');
    
    // === [LIMPIEZA] ===
    cy.get('.swal2-confirm').click();
  });

  // --- TC-13: CREACIÓN EXITOSA ---
  it('TC-13: Crear actividad exitosamente y verificar registro de LOG', () => {
    // === [PREPARACIÓN] ===
    // Interceptamos la inserción del registro y la inyección automática en la auditoría
    cy.intercept('POST', '**/collections/actividades/records**', {
      statusCode: 200,
      body: { id: 'new-99', titulo: 'Hackathon 2026' }
    }).as('apiCreate');

    cy.intercept('POST', '**/collections/logs/records**', { statusCode: 200 }).as('apiLog');

    // === [LÓGICA / ACCIONES] ===
    cy.contains('button', 'Crear Nueva Actividad').click();

    // Diligenciar las especificaciones de la nueva actividad
    cy.get('input[placeholder*="Título"]').type('Hackathon 2026');
    cy.get('textarea').type('Competencia de programación de 48 horas');
    cy.get('input[type="date"]').type('2026-11-20');
    cy.get('input[type="time"]').type('09:00');

    // Despachar el formulario completo
    cy.get('div.bg-white').contains('button', 'Crear').click({ force: true });

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que la solicitud POST de la actividad se haya enviado al backend
    cy.wait('@apiCreate', { timeout: 15000 });
    
    // 2. Validar que el payload del LOG registre correctamente la estructura de auditoría
    cy.wait('@apiLog', { timeout: 15000 }).then((interception) => {
      expect(interception.request.body.accion).to.equal('crear');
      expect(interception.request.body.modulo).to.equal('Actividades');
    });
    
    // 3. Validar el mensaje de éxito de SweetAlert en la interfaz gráfica
    cy.get('.swal2-title', { timeout: 10000 }).should('contain', 'Éxito');
  });

  // --- TC-14: ELIMINACIÓN ---
  it('TC-14: Eliminar actividad con confirmación de seguridad y LOG', () => {
    // === [PREPARACIÓN] ===
    cy.wait('@loadData'); 

    // Interceptar la eliminación física y la actualización correspondiente del historial
    cy.intercept('DELETE', '**/collections/actividades/records/**', { statusCode: 204 }).as('apiDelete');
    cy.intercept('POST', '**/collections/logs/records**', { statusCode: 200 }).as('apiLogDel');

    // === [LÓGICA / ACCIONES] ===
    // Presionar el disparador de eliminación del registro
    cy.get('.fa-trash').first().click({ force: true });

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT INTERMEDIO] ===
    // Validar el despliegue del modal de advertencia de borrado
    cy.get('body').should('contain', 'Eliminar actividad');
    
    // === [LÓGICA / ACCIONES] ===
    // Consentir el borrado definitivo presionando confirmación
    cy.get('.swal2-confirm').click();

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT FINAL] ===
    // 1. Validar la ejecución del método destructivo DELETE hacia el servidor
    cy.wait('@apiDelete');
    
    // 2. Validar que el LOG intercepte el cambio tipificándolo como 'eliminar'
    cy.wait('@apiLogDel').then((interception) => {
      expect(interception.request.body.accion).to.equal('eliminar');
    });
    
    // 3. Validar la confirmación gráfica de registro removido en pantalla
    cy.get('.swal2-title').should('contain', 'Eliminada');
  });

  // --- TC-15: APROBACIÓN RÁPIDA DE ACTIVIDAD ---
  it('TC-15: Aprobar una actividad mediante quickUpdateStatus y registrar LOG', () => {
    const mockId = 'record123456789';

    // === [PREPARACIÓN] ===
    // Reconfiguración del entorno con una actividad pendiente de revisión
    cy.intercept('GET', '**/collections/actividades/records**', {
      statusCode: 200,
      body: { 
        items: [{ id: mockId, titulo: 'Actividad Pendiente', estado: 'revisión', fecha: '2026-05-22' }] 
      }
    }).as('loadDataRevision');

    cy.visit('http://localhost:5173/administrador/actividades');
    cy.wait('@loadDataRevision');

    // Interceptación de la modificación parcial y registro automático de log
    cy.intercept('PATCH', '**/collections/actividades/records/**', {
      statusCode: 200,
      body: { id: mockId, estado: 'aceptado' }
    }).as('apiQuickUpdate');

    cy.intercept('POST', '**/collections/logs/records**', { 
      statusCode: 200 
    }).as('apiLogUpdate');

    // === [LÓGICA / ACCIONES] ===
    // Activar el comando rápido de aprobación directa
    cy.get('.fa-check').first().click({ force: true });

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar la aparición de la alerta de confirmación e interactuar con ella
    cy.get('.swal2-confirm', { timeout: 5000 }).should('be.visible').click();

    // 2. Validar la payload del PATCH para verificar el cambio de estado a 'aceptado'
    cy.wait('@apiQuickUpdate').then((interception) => {
      expect(interception.request.body).to.include('aceptado');
    });

    // 3. Validar que el cuerpo de auditoría del LOG documente la modificación estructural
    cy.wait('@apiLogUpdate', { timeout: 10000 }).then((interception) => {
      expect(interception.request.body.accion).to.equal('modificar');
      expect(interception.request.body.modulo).to.equal('Actividades');
    });

    // 4. Validar la finalización visual correcta de la operación en el DOM
    cy.get('.swal2-title', { timeout: 10000 }).should('be.visible').and('contain', 'Hecho');
  });
});