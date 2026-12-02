import { useEffect, useState } from 'react';
import { canPrompt, isInstalled, isIOS, onInstallChange, promptInstall } from '../lib/pwa.js';

/* Estado de la instalación de la app: si ya está, si se puede, o cómo hacerlo en iPhone */
export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);
  return { installed: isInstalled(), available: canPrompt(), ios: isIOS(), install: promptInstall };
}
