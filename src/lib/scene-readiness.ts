/** Assets alone are insufficient: reveal only after warm-up and two drawable frames. */
export function createSceneReadiness(onReady: () => void) {
  let warmed = false;
  let frames = 0;
  let finished = false;
  return {
    warm() {
      warmed = true;
    },
    frame() {
      if (!warmed || finished) return;
      if (++frames >= 2) {
        finished = true;
        onReady();
      }
    },
    cancel() {
      finished = true;
    },
  };
}
