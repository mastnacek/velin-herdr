// Popups open in the centre of the Herdr window, not at the pointer: the overlay spec gets a resolved size and `at`.
// `centred` is pure (testable); `popup` reads the window size from the gpui global (the mods' `window` import shadows it).

/** spec {width, height} in px, or a share <= 1 of the window; vp {width, height} in px -> a popup spec with a centred `at` */
export const centred = (spec, vp) => {
  const size = (v, whole) => (v <= 1 ? Math.round(v * whole) : v);
  const width = size(spec.width, vp.width), height = size(spec.height, vp.height);
  return {
    ...spec, kind: "popup", width, height,
    at: { x: Math.max(0, Math.round((vp.width - width) / 2)), y: Math.max(0, Math.round((vp.height - height) / 2)) },
  };
};

/** the same for the live window; without a viewport (a check run) the spec stays as it is, only as a popup */
export const popup = (spec) => {
  const vp = globalThis.window?.viewport_size?.();
  return vp ? centred(spec, vp) : { ...spec, kind: "popup" };
};
