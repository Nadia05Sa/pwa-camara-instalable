/* Instalación PWA y acceso ético a cámara (sin async/await) */
var streamActual = null;
var modoCamaraActual = 'environment';
var eventoInstalacionDiferido = null;

function actualizarMensajeEstado(texto) {
  document.getElementById('mensaje-estado').textContent = texto;
}

function setControlesCamara(activa) {
  document.getElementById('btn-alternar-camara').disabled = !activa;
  document.getElementById('btn-apagar-camara').disabled = !activa;
}

function verificarEntornoIOS() {
  var esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  var estaInstalada =
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;

  if (esIOS && !estaInstalada) {
    var guiaIOS = document.getElementById('instrucciones-ios');
    if (guiaIOS) {
      guiaIOS.hidden = false;
    }
  }
}

function detenerCamaraActiva() {
  if (streamActual) {
    streamActual.getTracks().forEach(function (track) {
      track.stop();
    });
    streamActual = null;
  }
}

function iniciarCamara(modo) {
  detenerCamaraActiva();

  var restricciones = {
    video: { facingMode: modo },
    audio: false
  };

  return navigator.mediaDevices
    .getUserMedia(restricciones)
    .then(function (stream) {
      streamActual = stream;
      var visorVideo = document.getElementById('visor-camara');
      visorVideo.srcObject = stream;
      setControlesCamara(true);
      actualizarMensajeEstado(
        'Cámara activa (' + (modo === 'environment' ? 'Trasera' : 'Frontal') + ')'
      );
    })
    .catch(function (error) {
      setControlesCamara(false);
      if (error.name === 'NotAllowedError') {
        actualizarMensajeEstado(
          'Permiso denegado. Habilita el acceso a la cámara en los ajustes de tu navegador.'
        );
      } else if (error.name === 'NotFoundError') {
        actualizarMensajeEstado(
          'No se detectó el sensor de cámara solicitado en este dispositivo.'
        );
      } else {
        actualizarMensajeEstado('Error al acceder al hardware: ' + error.message);
      }
    });
}

function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  navigator.serviceWorker
    .register('./sw.js')
    .then(function (registro) {
      console.log('[SW] Registrado:', registro.scope);
    })
    .catch(function (error) {
      console.error('[SW] Error de registro:', error);
    });
}

window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  eventoInstalacionDiferido = event;
  document.getElementById('btn-instalar').hidden = false;
});

document.getElementById('btn-instalar').addEventListener('click', function () {
  if (!eventoInstalacionDiferido) {
    return;
  }

  eventoInstalacionDiferido.prompt();
  eventoInstalacionDiferido.userChoice.then(function (resultado) {
    if (resultado.outcome === 'accepted') {
      document.getElementById('btn-instalar').hidden = true;
    }
    eventoInstalacionDiferido = null;
  });
});

document.getElementById('btn-preparar-camara').addEventListener('click', function () {
  document.getElementById('aviso-permiso').hidden = false;
});

document.getElementById('btn-confirmar-permiso').addEventListener('click', function () {
  document.getElementById('aviso-permiso').hidden = true;
  iniciarCamara(modoCamaraActual);
});

document.getElementById('btn-alternar-camara').addEventListener('click', function () {
  modoCamaraActual = modoCamaraActual === 'environment' ? 'user' : 'environment';
  iniciarCamara(modoCamaraActual);
});

document.getElementById('btn-apagar-camara').addEventListener('click', function () {
  detenerCamaraActiva();
  document.getElementById('visor-camara').srcObject = null;
  setControlesCamara(false);
  actualizarMensajeEstado('Cámara apagada.');
});

verificarEntornoIOS();
registrarServiceWorker();
