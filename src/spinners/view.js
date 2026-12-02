// Only the two indoor spinner rooms use this higher, fixed-bearing composition. No launch
// shake, roll, zoom, or camera rotation follows Red's optional turning pose; photo stays free.
export const SPINNER_EYE_HEIGHT = 6.55;
export function spinnerView(eye, aim, x, z) {
  eye.set(0.94 * x, SPINNER_EYE_HEIGHT, 0.94 * z + 4.1);
  aim.set(0.94 * x, 0.1, 0.94 * z - 0.48);
  return 47;
}
