import { loadFielders } from './art/fielders';
import { createRoot } from 'react-dom/client';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import { loadAttack } from './view/Bowler';
import App from './App';
import { Char2 } from './art/char2';
import { buildEnv } from './art/env';
import { Vector3 } from 'three';
Promise.all(['600', '800'].map((w) => document.fonts.load(`${w} 40px "Baloo 2"`)).concat(document.fonts.load('40px Bangers'))).catch(() => {}).then(async () => {
  const ok = document.createElement('canvas').getContext('webgl2'); if (!ok) { document.getElementById('boot')!.textContent = 'This device cannot show 3D graphics. Please try Chrome or Safari on another device.'; return; }
  (ok.getExtension('WEBGL_lose_context') as any)?.loseContext(); try {
    const turf = [new Vector3(0, 0, 9), new Vector3(0, 0, 4)];
    const [ground, hero, attack, fielders] = await Promise.all([
      buildEnv(turf, innerWidth < 760 ? 23000 : 56000, true),
      Char2.load('hero2', { pants:{base:'#393866', shade:'#1f1c40'}, shirt:{base:'#fff9ef',shade:'#aba8d1'} }),
      loadAttack(), loadFielders(),
    ]);
    createRoot(document.getElementById('root')!).render(<App fielders={fielders} attack={attack} hero={hero} ground={ground} />);
  } catch (error) {
    console.error(error);
    document.getElementById('boot')!.textContent = 'The pitch could not load. Check the models folder and reload.';
  }
});
