// Rueda de espera: aparece en todos los formularios mientras se envía o se carga
(function () {
  const pedir = window.fetch.bind(window);
  let activas = 0, capa;

  function crear() {
    const estilo = document.createElement('style');
    estilo.textContent =
      '#espera{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'padding:24px;background:rgba(255,255,255,.93);text-align:center;font-family:Arial,sans-serif;color:#0b4f9c}' +
      '#espera[hidden]{display:none}' +
      '#espera i{width:72px;height:72px;border:8px solid #cfdcee;border-top-color:#0b4f9c;border-radius:50%;animation:girar 1s linear infinite}' +
      '#espera b{margin-top:22px;font-size:1.3rem}' +
      '#espera span{margin-top:8px;color:#444}' +
      '@keyframes girar{to{transform:rotate(360deg)}}';
    document.head.appendChild(estilo);
    capa = document.createElement('div');
    capa.id = 'espera';
    capa.setAttribute('role', 'status');
    capa.innerHTML = '<i></i><b></b><span></span>';
    document.body.appendChild(capa);
  }

  window.fetch = async function (url, opciones) {
    if (String(url).indexOf('script.google.com') === -1) return pedir(url, opciones);
    const cargando = /"tipo":"(ver|permiso_ver)"/.test((opciones && opciones.body) || '');
    if (!capa) crear();
    capa.querySelector('b').textContent = cargando ? 'Cargando…' : 'Enviando…';
    capa.querySelector('span').textContent = cargando ? 'Espera unos segundos.' : 'Puede tardar unos segundos. No cierres esta página.';
    capa.hidden = false;
    activas++;
    try {
      // Se espera la respuesta completa antes de quitar la rueda
      const respuesta = await pedir(url, opciones);
      await respuesta.clone().text();
      return respuesta;
    } finally {
      if (--activas === 0) {
        capa.hidden = true;
        if (!cargando) window.scrollTo(0, 0); // para que se vea el mensaje final
      }
    }
  };
})();
