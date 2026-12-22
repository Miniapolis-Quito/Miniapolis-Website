// Calificación del juego de salida. Lógica pura.
export function calificar(ms) {
  if (ms < 100) return 'Eso fue adivinar. Nadie reacciona tan rápido.';
  if (ms < 220) return 'Salida de campeón. Reflejos de parrilla.';
  if (ms < 300) return 'Muy buena salida. Estás en la pelea.';
  if (ms < 420) return 'Buena. Una vuelta más y la bajas.';
  return 'Tranquila la salida… inténtalo otra vez.';
}
