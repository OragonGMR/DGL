//=========This code for "DGA Logic Forger: Public Facade & Dev Studio Context Bridge"=========
window.DGA_LogicForger = (function () {
  "use strict";

  async function setGameContext(gameId) {
    await window.DGA_LogicForgerData?.loadGameContext?.(gameId);
    window.DGA_LogicForgerUI?.renderStudioRoot?.();
  }

  function initLogicForger() {
    window.DGA_LogicForgerUI?.renderStudioRoot?.();
  }

  return {
    initLogicForger,
    setGameContext
  };
})();
