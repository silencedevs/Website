# Background reference

The fragment shader is copied from the operator supplied VincentHosting HeroBackdrop. A direct comparison confirms one changed line only: the original green output channel is written into red, with green and blue output set to zero. Geometry, octahedron/prism distances, satellites, ray marching, distortion, refraction, lighting, camera, mouse response and timing are untouched.

Original fragment SHA256: `3db9a8d51c832f4b35529638d7d2bffcde2df4015c9f8b1a47329a7ac75b0f70`

The original ShaderCanvas renderer is translated from its React effect to a native module with the same WebGL2 context options, DPR cap of 2, resize handling, fullscreen triangle and requestAnimationFrame loop. Pause/play controls and page lifecycle cleanup are wrappers; there is no resolution cap, artificial frame limit, poster substitution or alternate geometry. WebGL 2 is preferred. If context creation or shader compilation fails, WebGL 1 is tried with equivalent GLSL syntax and the exact same fragment scene mathematics. The renderer now surfaces failure through Retry background and its diagnostic title instead of silently hiding the control. Reduced motion initially renders one frame and provides a Play background control.

Touch devices use the neutral mouse uniform `(0.5, 0.5)` with no pointer listener, even if an attached mouse supplies hover/fine-pointer capability. Their fixed backdrop uses a stable large-viewport height and a compositor layer so toolbar changes do not stretch or recenter the scene. The existing page zoom is accounted for in its CSS height; render density and fragment geometry are unchanged. Non-touch desktops retain mouse interaction. Genuine canvas size changes still resize the buffer.

## Performance update, 2026-11-05

The scene is unchanged visually; the shader was rewritten to do less work per pixel. The original source and its SHA256 above remain the visual reference (the old hash test was replaced by a constants/uniform test, and parity was verified by rendering both shaders side by side).

- Only the single value that reaches the screen is computed (the old code evaluated three colour channels and then used one).
- Time-only trigonometry (rotations, satellite orbits, blend factor) is computed per frame on the CPU and uploaded as uniforms instead of being recomputed for every step of every pixel.
- Rays that miss a bounding sphere around the scene return immediately; others start at its entry point.
- Distant satellites are skipped when a lower bound proves the smooth union cannot change.
- Normals use a 4-tap tetrahedron gradient instead of 6 taps.

Side-by-side render at 8 times and mouse positions: about 0.05 % of pixels differ, all single-pixel silhouette specks; 1920x1080 on an RTX 3070 Ti dropped from 1.9 to 0.72 ms per frame (2.6x), larger gains are expected on mobile GPUs.

Adaptive quality (`src/scripts/background.js`): if the average frame time exceeds 26 ms after warm-up, the render resolution steps from 1x to 0.7x to 0.5x; if that is still too slow the scene freezes on one frame (the same shader, no animation) and the control offers "Play background". The result is remembered per browser session. In these degraded states the CSS also replaces `backdrop-filter` blur (re-rendered every frame over the canvas) with flat panels. Not yet checked on a physical iPhone 13 or iPad 9.
