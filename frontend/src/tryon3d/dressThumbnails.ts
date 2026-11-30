import * as THREE from 'three';
import type { DressSpec } from './catalog';
import { generateDress } from './dressGenerator';

const thumbCache = new Map<string, string>();

/**
 * Generates offscreen 3D thumbnail data URLs for each dress in the catalog.
 */
export function renderDressThumbnails(catalog: DressSpec[]): Record<string, string> {
  const result: Record<string, string> = {};
  const uncached = catalog.filter((d) => !thumbCache.has(`${d.id}:${d.color}`));

  if (uncached.length === 0) {
    catalog.forEach((d) => {
      result[d.id] = thumbCache.get(`${d.id}:${d.color}`) || '';
    });
    return result;
  }

  let renderer: THREE.WebGLRenderer | null = null;
  try {
    const width = 160;
    const height = 210;
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, -0.14, 2.35);

    const ambient = new THREE.AmbientLight('#F6E6BE', 0.9);
    const key = new THREE.DirectionalLight('#FFFFFF', 1.65);
    key.position.set(1.6, 2.2, 2.5);
    const rim = new THREE.DirectionalLight('#CDAA6B', 0.65);
    rim.position.set(-1.5, 0.8, -1.2);
    scene.add(ambient, key, rim);

    for (const spec of catalog) {
      const cacheKey = `${spec.id}:${spec.color}`;
      if (thumbCache.has(cacheKey)) {
        result[spec.id] = thumbCache.get(cacheKey)!;
        continue;
      }
      const dress = generateDress(spec);
      dress.root.rotation.y = 0.25;
      scene.add(dress.root);
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      thumbCache.set(cacheKey, url);
      result[spec.id] = url;
      scene.remove(dress.root);
      dress.dispose();
    }
  } catch (err) {
    console.warn('[dressThumbnails] Offscreen render skipped:', err);
  } finally {
    renderer?.dispose();
  }

  return result;
}
