describe('Módulo: Perfil del Administrador - CRUE Connect', () => {

  // --- TC-06: RENDERIZADO DE DATOS ---
  it('TC-06: Verificar que el perfil renderice los datos inyectados correctamente', () => {
    // === [PREPARACIÓN] ===
    cy.visit('http://localhost:5173/administrador/perfil', {
      onBeforeLoad(win) {
        const mockUser = {
          id: "user123",
          email: "anghelo.pecho@ucb.edu.bo",
          name: "Anghelo Pecho",
          rol: "centro_estudiantil",
          carnet_identidad: "12959797",
          numero_contacto: "70000000",
          publico: true,
          cargo: "Presidente",
          updated: new Date().toISOString(),
          created: new Date().toISOString(),
          expand: {
            centro_estudiantil: { nombre: "Ingeniería de Sistemas" }
          }
        };

        win.localStorage.setItem('pocketbase_auth', JSON.stringify({
          token: "fake-token-valid",
          model: mockUser
        }));
      }
    });

    // === [LÓGICA / ACCIONES] ===
    // El navegador procesa la carga inicial de los datos almacenados en la sesión.

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar la carga y visibilidad del título de cabecera del módulo
    cy.contains('h1', 'Mi perfil en CRUE Connect', { timeout: 15000 }).should('be.visible');
    
    // 2. Validar que el nombre del usuario se despliegue de forma correcta en el contenedor principal
    cy.get('h2').should('contain', 'Anghelo Pecho');
    
    // 3. Validar el valor asignado al campo de correo electrónico y su estado bloqueado
    cy.get('input[type="email"]').should('have.value', 'anghelo.pecho@ucb.edu.bo').and('be.disabled');
    
    // 4. Validar la presencia visual del estado del proceso de registro (Onboarding)
    cy.contains('Onboarding completo').should('be.visible');
    
    // 5. Validar que la etiqueta del rol institucional asignado se muestre en pantalla
    cy.contains('Centro Estudiantil').should('be.visible');
  });
});

describe('Módulo: Perfil del Administrador - Validaciones y Guardado', () => {

  beforeEach(() => {
    // === [PREPARACIÓN GLOBAL DEL BLOQUE] ===
    cy.visit('http://localhost:5173/administrador/perfil', {
      onBeforeLoad(win) {
        const mockUser = {
          id: "user123",
          email: "anghelo.pecho@ucb.edu.bo",
          name: "Anghelo Pecho",
          rol: "centro_estudiantil",
          carnet_identidad: "12959797",
          numero_contacto: "70000000",
          publico: false,
          cargo: "",
          descripcion: ""
        };
        win.localStorage.setItem('pocketbase_auth', JSON.stringify({
          token: "fake-token",
          model: mockUser
        }));
      }
    });
  });

  // --- TC-07: RESTRICCIÓN DE PERFIL PÚBLICO ---
  it('TC-07: Validar restricción de perfil público (Cargo y Descripción obligatorios)', () => {
    // === [PREPARACIÓN] ===
    // Se hereda la sesión con los campos "cargo" y "descripcion" vacíos del beforeEach.

    // === [LÓGICA / ACCIONES Y VERIFICACIÓN INTERMEDIA O ASSERT] ===
    // Estado Inicial: El checkbox de visibilidad pública debe estar bloqueado y mostrar error por falta de campos
    cy.get('input[type="checkbox"]').should('be.disabled');
    cy.get('.text-red-500').should('be.visible').and('contain', 'Para hacer público tu perfil debes completar el cargo');

    // Interacción 1: Completar únicamente el campo de cargo
    cy.get('input[list="cargo-centro-options"]').type('Presidente');
    
    // Assert Intermedio: El botón de activar perfil público debe continuar bloqueado
    cy.get('input[type="checkbox"]').should('be.disabled');

    // Interacción 2: Completar el campo de descripción faltante
    cy.get('textarea').type('Encargado de la gestión estudiantil de la carrera.');

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT FINAL] ===
    // 1. Validar que el checkbox cambie de estado a habilitado tras cumplir los requisitos del formulario
    cy.get('input[type="checkbox"]').should('not.be.disabled');
    
    // 2. Ejecutar la acción de marcado del componente y validar su activación exitosa
    cy.get('input[type="checkbox"]').check().should('be.checked');
    
    // 3. Validar que la etiqueta del mensaje de error de validación desaparezca por completo del DOM
    cy.get('.text-red-500').should('not.exist');
  });

  // --- TC-08: FEEDBACK VISUAL AL GUARDAR ---
  it('TC-08: Verificar feedback visual al guardar cambios (Spinner y Mensaje de éxito)', () => {
    // === [PREPARACIÓN] ===
    // Interceptamos la actualización del perfil mediante PATCH añadiendo un retraso de red de 1 segundo
    cy.intercept('PATCH', '**/collections/crue_connect_users/records/**', {
      statusCode: 200,
      body: { name: "Anghelo Pecho Actualizado", success: true },
      delay: 1000 
    }).as('updateProfile');

    // === [LÓGICA / ACCIONES] ===
    // Modificar el campo de nombre completo y despachar los datos al backend
    cy.get('input[placeholder*="Nombre que se mostrará"]').clear().type('Anghelo Pecho Actualizado');
    cy.contains('button', 'Guardar cambios').click();

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el indicador de carga (Spinner) se despliegue durante el procesamiento de la petición
    cy.get('.fa-spinner.fa-spin').should('be.visible');
    
    // 2. Validar que el botón de guardado quede deshabilitado temporalmente para evitar reenvíos de datos
    cy.contains('button', 'Guardar cambios').should('be.disabled');

    // Sincronización: Esperar la resolución de la llamada HTTP simulada
    cy.wait('@updateProfile');

    // 3. Validar el despliegue del mensaje de éxito en la interfaz tras retornar el código de estado 200
    cy.get('.text-green-600').should('be.visible').and('contain', 'Perfil actualizado correctamente.');
    
    // 4. Validar que el indicador gráfico de procesamiento (Spinner) se oculte al finalizar la acción
    cy.get('.fa-spinner.fa-spin').should('not.exist');
  });
});

describe('Módulo: Perfil del Administrador - Seguridad y Media', () => {

  // --- TC-09: CAMPOS SENSIBLES DE SOLO LECTURA ---
  it('TC-09: Verificar que los campos sensibles sean estrictamente de solo lectura', () => {
    // === [PREPARACIÓN] ===
    const mockUser = {
      id: "user123",
      email: "anghelo.pecho@ucb.edu.bo",
      name: "Anghelo Pecho",
      rol: "centro_estudiantil",
      expand: { centro_estudiantil: { nombre: "Ingeniería de Sistemas" } }
    };

    cy.visit('http://localhost:5173/administrador/perfil', {
      onBeforeLoad(win) {
        win.localStorage.setItem('pocketbase_auth', JSON.stringify({
          token: "fake-token",
          model: mockUser
        }));
      }
    });

    // === [LÓGICA / ACCIONES] ===
    // Asegurar el despliegue del panel de información del perfil antes del análisis de propiedades
    cy.contains('Información pública', { timeout: 10000 }).should('be.visible');

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    cy.get('input[disabled]', { timeout: 10000 }).then(($inputs) => {
      // Filtrar los elementos del DOM inhabilitados correspondientes a los campos críticos
      const emailInput = $inputs.toArray().find(el => el.value === 'anghelo.pecho@ucb.edu.bo');
      const carreraInput = $inputs.toArray().find(el => el.value === 'Ingeniería de Sistemas');

      // 1. Validar la existencia física de los inputs evaluados en la estructura HTML
      expect(emailInput).to.exist;
      expect(carreraInput).to.exist;
      
      // 2. Validar la asignación de estilos visuales restrictivos nativos y clases personalizadas
      cy.wrap(emailInput).should('have.class', 'bg-gray-50');
      cy.wrap(carreraInput).should('have.class', 'cursor-not-allowed');
    });
  });

  // --- TC-10: DISPARADOR CARGA FOTO ---
  it('TC-10: Verificar el disparador de carga de nueva foto de perfil', () => {
    // === [PREPARACIÓN] ===
    const mockUser = {
      id: "user123",
      email: "anghelo.pecho@ucb.edu.bo",
      name: "Anghelo Pecho",
      rol: "centro_estudiantil"
    };

    cy.visit('http://localhost:5173/administrador/perfil', {
      onBeforeLoad(win) {
        win.localStorage.setItem('pocketbase_auth', JSON.stringify({
          token: "fake-token",
          model: mockUser
        }));
      }
    });

    // === [LÓGICA / ACCIONES] ===
    // Simular la acción del usuario al hacer clic sobre el botón de captura o actualización de imagen de cámara
    cy.get('button').find('i.fa-camera').parent().should('be.visible').click();

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    cy.get('input', { timeout: 10000 }).then(($inputs) => {
      // Localizar el input oculto encargado de la captura de archivos binarios (Media)
      const fileInput = $inputs.toArray().find(el => el.getAttribute('ref') === 'avatarInput' || el.type === 'file');
      
      // 1. Validar que el elemento de tipo archivo esté enlazado correctamente en el DOM listo para recibir multimedia
      expect(fileInput).to.exist;
      cy.wrap(fileInput).should('exist');
    });
  });
});