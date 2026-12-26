// Chat flotante de prevención
(function () {
  const URL_CHAT = 'https://chat-prevencion.frimanchaprl.workers.dev/';
  const TOPE_DIARIO = 15; // preguntas por dispositivo y día

  const estilo = document.createElement('style');
  estilo.textContent =
    '#chat-boton,#chat-caja{position:fixed;right:16px;z-index:9000;font-family:Arial,sans-serif}' +
    '#chat-boton{bottom:16px;margin:0;width:96px;height:94px;padding:0;border:0;background:url(boton-chat.png) center/contain no-repeat;cursor:pointer;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}' +
    '#chat-caja{bottom:16px;display:flex;flex-direction:column;width:370px;max-width:calc(100vw - 32px);height:560px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.28)}' +
    '#chat-caja[hidden],#chat-boton[hidden]{display:none}' +
    '#chat-caja header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;background:#0b4f9c;color:#fff}' +
    '#chat-caja header b{display:block;font-size:1rem}#chat-caja header small{opacity:.85}' +
    '#chat-cerrar{width:auto;margin:0;border:0;background:none;color:#fff;font-size:22px;cursor:pointer;padding:4px 8px}' +
    '#chat-lista{flex:1;overflow-y:auto;padding:12px;background:#f4f7fb}' +
    '.chat-msg{max-width:88%;margin:0 0 10px;padding:9px 12px;border-radius:14px;line-height:1.45;font-size:.92rem;white-space:pre-wrap;overflow-wrap:break-word;background:#fff;border:1px solid #dce5f1;color:#222}' +
    '.chat-mio{margin-left:auto;background:#0b4f9c;border-color:#0b4f9c;color:#fff}' +
    '.chat-fuente{display:block;margin-top:6px;font-size:.75rem;color:#667}' +
    '.chat-opcion{display:block;width:100%;margin-top:6px;padding:8px;border:1px solid #0b4f9c;border-radius:8px;background:#fff;color:#0b4f9c;font:inherit;cursor:pointer}' +
    '#chat-form{display:flex;align-items:center;margin:0;gap:8px;padding:10px;border-top:1px solid #dce5f1}' +
    '#chat-texto{flex:1;margin:0;width:auto;min-width:0;padding:10px 12px;border:1px solid #bbb;border-radius:20px;font:16px Arial,sans-serif}' +
    '#chat-enviar{flex:none;margin:0;padding:0;border:0;border-radius:50%;width:42px;height:42px;background:#0b4f9c;color:#fff;font-size:18px;cursor:pointer}' +
    '#chat-enviar:disabled{background:#aaa}' +
    '#chat-caja footer{padding:0 12px 8px;font-size:.7rem;color:#777;text-align:center}';
  document.head.appendChild(estilo);

  document.body.insertAdjacentHTML('beforeend',
    '<button type="button" id="chat-boton" aria-label="Abrir el asistente de prevención"></button>' +
    '<section id="chat-caja" role="dialog" aria-label="Asistente de prevención" hidden>' +
    '<header><div><b>Asistente de prevención</b><small id="chat-centro">Pregunta lo que necesites</small></div>' +
    '<button type="button" id="chat-cerrar" aria-label="Cerrar">✕</button></header>' +
    '<div id="chat-lista" aria-live="polite"></div>' +
    '<form id="chat-form"><input id="chat-texto" maxlength="500" autocomplete="off" placeholder="Escribe tu pregunta" aria-label="Tu pregunta">' +
    '<button id="chat-enviar" aria-label="Enviar">➤</button></form>' +
    '<footer>Puede equivocarse: comprueba el documento citado. No escribas datos personales.</footer></section>');

  const $ = id => document.getElementById(id);
  const historial = [];
  let centro = '', ocupado = false;

  function mensaje(texto, mio) {
    const m = document.createElement('div');
    m.className = 'chat-msg' + (mio ? ' chat-mio' : '');
    m.textContent = texto;
    $('chat-lista').appendChild(m);
    $('chat-lista').scrollTop = $('chat-lista').scrollHeight;
    return m;
  }

  function opcion(caja, texto, accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chat-opcion';
    b.textContent = texto;
    b.onclick = accion;
    caja.appendChild(b);
  }

  // Cuenta las preguntas de hoy en este dispositivo
  function quedan(sumar) {
    const hoy = new Date().toDateString();
    let cuenta = { dia: hoy, n: 0 };
    try {
      const guardada = JSON.parse(localStorage.getItem('frimancha_chat'));
      if (guardada && guardada.dia === hoy) cuenta = guardada;
      if (sumar) { cuenta.n++; localStorage.setItem('frimancha_chat', JSON.stringify(cuenta)); }
    } catch (e) {}
    return TOPE_DIARIO - cuenta.n;
  }

  function ocupar(si) {
    ocupado = si;
    $('chat-enviar').disabled = si;
  }

  async function consultar() {
    ocupar(true);
    const espera = mensaje('Buscando en los documentos…');
    try {
      const r = await (await fetch(URL_CHAT, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ historial, centro }) })).json();
      if (r.error) throw new Error(r.error);
      if (r.preguntarCentro) {
        espera.textContent = '¿Sobre qué centro quieres consultar?';
        r.preguntarCentro.forEach(([clave, nombre]) => opcion(espera, nombre, () => {
          if (ocupado) return;
          centro = clave;
          $('chat-centro').textContent = 'Centro: ' + nombre;
          espera.querySelectorAll('button').forEach(b => b.remove());
          mensaje(nombre, true);
          consultar();
        }));
      } else {
        espera.textContent = r.respuesta;
        historial.push({ rol: 'asistente', texto: r.respuesta });
        if (r.fuentes.length) {
          const f = document.createElement('span');
          f.className = 'chat-fuente';
          f.textContent = 'Documentos consultados: ' + r.fuentes.join(', ');
          espera.appendChild(f);
        }
        if (centro) opcion(espera, 'Cambiar de centro', () => {
          centro = '';
          $('chat-centro').textContent = 'Pregunta lo que necesites';
          mensaje('De acuerdo. Haz tu pregunta y te preguntaré el centro si hace falta.');
        });
      }
    } catch (error) {
      espera.textContent = error.message === 'Failed to fetch' ? 'No hay conexión. Inténtalo de nuevo.' : error.message;
    }
    ocupar(false);
    $('chat-lista').scrollTop = $('chat-lista').scrollHeight;
  }

  function abrir(si) {
    $('chat-caja').hidden = !si;
    $('chat-boton').hidden = si;
    sujetar(si);
    if (si) {
      if (!$('chat-lista').children.length) mensaje('Hola. Puedo ayudarte a buscar en la normativa y los documentos de prevención. ¿Qué quieres saber?');
      // En el móvil no se enfoca: así el teclado no tapa el chat al abrirlo
      if (!tactil) $('chat-texto').focus();
      ajustar();
    }
  }

  // En el móvil, el chat ocupa la pantalla que deja libre el teclado
  const tactil = window.matchMedia('(pointer: coarse)').matches;
  const vista = window.visualViewport;
  let posicion = null; // dónde estaba la página al abrir el chat

  function ajustar() {
    if (!tactil || !vista || $('chat-caja').hidden) return;
    const caja = $('chat-caja').style;
    if (window.innerWidth <= 600) {
      caja.left = caja.right = '0';
      caja.width = '100%';
      caja.maxWidth = 'none';
      caja.borderRadius = '0';
    }
    caja.top = vista.offsetTop + 'px';
    caja.bottom = 'auto';
    caja.height = vista.height + 'px';
    caja.maxHeight = 'none';
    $('chat-lista').scrollTop = $('chat-lista').scrollHeight;
  }
  // El iPhone tarda en sacar el teclado: se vuelve a medir varias veces
  function ajustarVarias() {
    [50, 300, 600, 1000].forEach(t => setTimeout(ajustar, t));
  }
  // Se sujeta la página de fondo para que el iPhone no la desplace
  function sujetar(si) {
    if (!tactil) return;
    const fondo = document.body.style;
    if (si && posicion === null) {
      posicion = window.scrollY;
      fondo.position = 'fixed';
      fondo.top = -posicion + 'px';
      fondo.left = fondo.right = '0';
    } else if (!si && posicion !== null) {
      fondo.position = fondo.top = fondo.left = fondo.right = '';
      window.scrollTo(0, posicion);
      posicion = null;
    }
  }
  if (vista) {
    vista.addEventListener('resize', ajustar);
    vista.addEventListener('scroll', ajustar);
  }
  $('chat-texto').addEventListener('focus', ajustarVarias);
  $('chat-texto').addEventListener('blur', ajustarVarias);

  $('chat-boton').onclick = () => abrir(true);
  $('chat-cerrar').onclick = () => abrir(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });
  $('chat-form').onsubmit = e => {
    e.preventDefault();
    const texto = $('chat-texto').value.trim();
    if (!texto || ocupado) return;
    if (quedan() <= 0) { mensaje('Has llegado al máximo de preguntas de hoy. Vuelve mañana.'); return; }
    quedan(true);
    $('chat-texto').value = '';
    historial.push({ rol: 'usuario', texto });
    mensaje(texto, true);
    consultar();
  };
})();
