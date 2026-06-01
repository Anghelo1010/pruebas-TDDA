describe('Módulo de Autenticación - Login', () => {

  // --- TC-01: RESTRICCIÓN DE DOMINIO ---
  it('TC-01: Validar restricción de dominio en el campo de correo', () => {
    // === [PREPARACIÓN] ===
    cy.visit('http://localhost:5173/login');
    
    // Escuchamos el evento de alerta nativa antes de que ocurra mediante un espía (stub)
    const alertShown = cy.stub().as('alertStub');
    cy.on('window:alert', alertShown);

    // === [LÓGICA / ACCIONES] ===
    // Introducir un correo con dominio genérico no permitido e intentar ingresar
    cy.get('input[type="email"]').should('be.visible').type('usuario@gmail.com');
    cy.get('input[type="password"]').type('123456');
    cy.get('button.bg-sky-900').click();

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el stub de la alerta haya sido llamado con el mensaje de restricción institucional
    cy.get('@alertStub').should('have.been.calledWith', 'Debes usar un correo institucional @ucb.edu.bo');
  });

  // --- TC-02: OCULTAR CARACTERES CONTRASEÑA ---
  it('TC-02: Verificar que el campo de contraseña oculte los caracteres (tipo password)', () => {
    // === [PREPARACIÓN] ===
    cy.visit('http://localhost:5173/login');

    // === [LÓGICA / ACCIONES] ===
    // Seleccionar el campo de entrada asignado a las claves de seguridad
    const campoPassword = cy.get('input[type="password"]');

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar el atributo de privacidad para asegurar que enmascare los caracteres ingresados
    campoPassword.should('have.attr', 'type', 'password');
    
    // 2. Validar que el componente sea completamente visible e interactuable en la interfaz
    campoPassword.should('be.visible');
  });

  // --- TC-03: BOTÓN GOOGLE DISPONIBLE ---
  it('TC-03: Verificar que el botón de inicio de sesión con Google esté disponible', () => {
    // === [PREPARACIÓN] ===
    cy.visit('http://localhost:5173/login');

    // === [LÓGICA / ACCIONES] ===
    // Localizar el elemento interactivo de autenticación de terceros por su contenido textual
    const botonGoogle = cy.contains('button', 'Iniciar sesión con Google');

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el botón de inicio de sesión externo esté visible en el formulario
    botonGoogle.should('be.visible');
    
    // 2. Validar la presencia del icono oficial de Google inspeccionando la ruta de la imagen vectorial
    botonGoogle.find('img').should('have.attr', 'src').and('include', 'google-color.svg');
  });

  // --- TC-04: ENLACE DE SOPORTE ---
  it('TC-04: Validar la existencia del enlace de soporte "Contáctanos"', () => {
    // === [PREPARACIÓN] ===
    cy.visit('http://localhost:5173/login');

    // === [LÓGICA / ACCIONES] ===
    // Rastrear el enlace hipervínculo asignado a los canales de asistencia al usuario
    const linkContacto = cy.contains('a', 'Contáctanos');

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar la visibilidad del enlace dentro del pie del formulario de login
    linkContacto.should('be.visible');
    
    // 2. Validar la correcta aplicación de los estilos de color institucionales definidos en el código fuente
    linkContacto.should('have.class', 'text-sky-900');
    
    // 3. Validar que la propiedad de direccionamiento (href) esté declarada de manera correcta en la etiqueta HTML
    linkContacto.should('have.attr', 'href');
  });

  // --- TC-05: CARGA DEL BANNER ---
  it('TC-05: Verificar que la imagen del Banner principal cargue correctamente', () => {
    // === [PREPARACIÓN] ===
    cy.visit('http://localhost:5173/login');

    // === [LÓGICA / ACCIONES] ===
    // El navegador ejecuta las solicitudes de renderizado de la interfaz del usuario.

    // === [VERIFICACIÓN DEL RESULTADO ESPERADO O ASSERT] ===
    // 1. Validar que el contenedor de la imagen decorativa principal esté visible en la página
    cy.get('img[alt="Banner Login"]')
      .should('be.visible')
      .and(($img) => {
        // 2. Validar mediante propiedades del DOM que las dimensiones físicas de la imagen sean válidas (no renderice rota)
        expect($img[0].naturalWidth).to.be.greaterThan(0);
      });
  });

});