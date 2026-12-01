// Reserved for the alpha-only cores of depthless battle sprites. No ordinary camera, shadow
// map or direct/low render draws this layer; Finish briefly enables it for a focused picture.
export const FOCUS_MARK_LAYER = 30;
// The browser can allocate a composited alpha channel even for an opaque canvas. Surface-ID
// alpha is legal ONLY in Finish's private HDR buffer, never in the displayed canvas.
export const pictureTags = { value: 0 };
/** Radius in framebuffer pixels of the far disc of confusion for a 24 mm-high sensor.
 * Projection Y is 1/tan(vertical FOV/2). Distance and focal length must use the same units. */
export function farDisc(projectionY, pixelsHigh, subjectMetres, fStop) {
  const sensor = 0.024,
    focal = 0.5 * sensor * projectionY;
  return (
    (0.5 * pixelsHigh * focal * focal) / (sensor * fStop * Math.max(0.01, subjectMetres - focal))
  );
}
