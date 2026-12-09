import { useEffect, useRef, useState } from 'react';
import { decodeImage } from '../lib/barcode.js';

/**
 * Ventana con la cámara para leer el código de barras de un producto.
 * Usa el lector del navegador si lo tiene (Android) y si no, el propio (iPhone).
 * También se puede escribir el número a mano.
 */
export default function BarcodeScanner({ onCode, onClose }) {
  const video = useRef(null);
  const canvas = useRef(null);
  const [error, setError] = useState('');
  const [typed, setTyped] = useState('');

  useEffect(() => {
    let stream = null;
    let timer = 0;
    let stopped = false;
    let last = null;
    const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }) : null;

    const found = (code) => {
      // Se acepta cuando sale el mismo número dos veces seguidas (evita lecturas falsas)
      if (code && code === last) {
        stopped = true;
        navigator.vibrate?.(60);
        onCode(code.length === 12 ? `0${code}` : code);
      }
      last = code;
    };

    const tick = async () => {
      if (stopped) return;
      const v = video.current;
      if (v && v.readyState >= 2 && v.videoWidth) {
        try {
          if (detector) {
            const codes = await detector.detect(v);
            found(codes[0]?.rawValue || null);
          } else {
            const w = Math.min(800, v.videoWidth);
            const h = Math.round((v.videoHeight / v.videoWidth) * w);
            const c = canvas.current;
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(v, 0, 0, w, h);
            found(decodeImage(ctx.getImageData(0, 0, w, h)));
          }
        } catch {
          /* fotograma malo: se prueba con el siguiente */
        }
      }
      timer = setTimeout(tick, 140);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.current.srcObject = s;
        video.current.play().catch(() => {});
        tick();
        return null;
      })
      .catch((e) => setError(e?.name === 'NotAllowedError' ? 'Sin permiso para usar la cámara. Actívalo en los ajustes del navegador o escribe el número.' : 'No se ha podido abrir la cámara. Escribe el número del código.'));
    if (!navigator.mediaDevices) setError('Este navegador no deja usar la cámara. Escribe el número del código.');

    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      window.removeEventListener('keydown', esc);
    };
  }, [onCode, onClose]);

  const submit = (e) => {
    e.preventDefault();
    const code = typed.replace(/\D/g, '');
    if (code.length >= 8) onCode(code);
  };

  return (
    <div className="sport-pick-modal" role="dialog" aria-modal="true" aria-label="Escanear código de barras" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sport-pick-box scan-box">
        <div className="row between">
          <h2 className="no-margin">Escanear código</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            ×
          </button>
        </div>
        {error ? (
          <p className="note">{error}</p>
        ) : (
          <div className="scan-view">
            <video ref={video} playsInline muted autoPlay />
            <span className="scan-guide" aria-hidden="true" />
            <small>Pon el código dentro del recuadro, en horizontal y con luz</small>
          </div>
        )}
        <canvas ref={canvas} hidden />
        <form className="row scan-manual" onSubmit={submit}>
          <input inputMode="numeric" placeholder="O escribe el número (8-13 cifras)" aria-label="Número del código de barras" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={14} />
          <button className="btn primary">Buscar</button>
        </form>
        <p className="mute small no-margin">Los datos vienen de Open Food Facts, una base de datos abierta de productos del súper.</p>
      </div>
    </div>
  );
}
