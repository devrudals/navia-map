/** WebGL을 쓸 수 있는지 (안 되면 2D 무대로). 3D 묶음을 미리 불러오지 않게 따로 둔다. */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
