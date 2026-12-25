(function () {
  "use strict";

  const MIN_LENGTH = 6;
  const MAX_LENGTH = 64;
  const DEFAULT_LENGTH = 16;
  const FEEDBACK_DURATION_MS = 4000;
  const LOADING_DURATION_MS = 550;

  const CHARACTER_SETS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?/",
  };

  const STRENGTH_LEVELS = [
    {
      className: "strength-1",
      label: "Muy débil",
      bars: 1,
    },
    {
      className: "strength-2",
      label: "Débil",
      bars: 2,
    },
    {
      className: "strength-3",
      label: "Buena",
      bars: 3,
    },
    {
      className: "strength-4",
      label: "Fuerte",
      bars: 4,
    },
    {
      className: "strength-5",
      label: "Muy fuerte",
      bars: 4,
    },
  ];

  const ALL_STRENGTH_CLASSES = STRENGTH_LEVELS.map(
    (level) => level.className
  );

  const form = document.getElementById("generator-form");
  const passwordOutput = document.getElementById("password-output");
  const toggleVisibilityButton = document.getElementById("toggle-visibility");
  const iconEye = document.getElementById("icon-eye");
  const iconEyeOff = document.getElementById("icon-eye-off");

  const copyButton = document.getElementById("copy-button");
  const iconCopy = document.getElementById("icon-copy");
  const iconCheck = document.getElementById("icon-check");
  const copyLabel = document.getElementById("copy-label");

  const lengthRange = document.getElementById("length-range");
  const lengthNumber = document.getElementById("length-number");

  const strengthLabel = document.getElementById("strength-label");
  const strengthEntropy = document.getElementById("strength-entropy");
  const strengthMeter = document.getElementById("strength-meter");
  const strengthBars = Array.from(
    strengthMeter.querySelectorAll(".strength-bar")
  );

  const feedbackRegion = document.getElementById("feedback-region");
  const generateButton = document.getElementById("generate-button");
  const generateLabel = document.getElementById("generate-label");
  const loadingOverlay = document.getElementById("loading-overlay");

  const optionCheckboxes = [
    {
      key: "uppercase",
      element: document.getElementById("include-uppercase"),
    },
    {
      key: "lowercase",
      element: document.getElementById("include-lowercase"),
    },
    {
      key: "numbers",
      element: document.getElementById("include-numbers"),
    },
    {
      key: "symbols",
      element: document.getElementById("include-symbols"),
    },
  ];

  let feedbackTimerId = null;
  let copyResetTimerId = null;
  let generationTimerId = null;
  let isGenerating = false;

  /* ========================================================================
     Utilidades de DOM (sin innerHTML)
     ======================================================================== */

  function clearChildren(container) {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
  }

  const FEEDBACK_ICONS = {
    info: "i",
    success: "✓",
    warning: "!",
    error: "!",
  };

  function showFeedback(message, variant, autoHide) {
    if (feedbackTimerId !== null) {
      window.clearTimeout(feedbackTimerId);
      feedbackTimerId = null;
    }

    clearChildren(feedbackRegion);

    const toast = document.createElement("div");
    toast.className = "feedback-message is-" + variant;

    const badge = document.createElement("span");
    badge.className = "feedback-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = FEEDBACK_ICONS[variant] || "i";

    const text = document.createElement("p");
    text.className = "feedback-text";
    text.textContent = message;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "feedback-close";
    closeButton.setAttribute("aria-label", "Cerrar notificación");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", function (event) {
      event.preventDefault();
      clearFeedback();
    });

    toast.appendChild(badge);
    toast.appendChild(text);
    toast.appendChild(closeButton);
    feedbackRegion.appendChild(toast);

    if (autoHide) {
      feedbackTimerId = window.setTimeout(function () {
        clearChildren(feedbackRegion);
        feedbackTimerId = null;
      }, FEEDBACK_DURATION_MS);
    }
  }

  function clearFeedback() {
    if (feedbackTimerId !== null) {
      window.clearTimeout(feedbackTimerId);
      feedbackTimerId = null;
    }

    clearChildren(feedbackRegion);
  }

  /* ========================================================================
     Generación criptográficamente segura
     ======================================================================== */

  function getSecureRandomInt(maxExclusive) {
    const cryptoApi = window.crypto;

    if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
      throw new Error(
        "Tu navegador no dispone de un generador criptográfico seguro."
      );
    }

    const maxUint32 = 0xffffffff;
    const limit = maxUint32 - ((maxUint32 + 1) % maxExclusive);
    const buffer = new Uint32Array(1);
    let value;

    do {
      cryptoApi.getRandomValues(buffer);
      value = buffer[0];
    } while (value > limit);

    return value % maxExclusive;
  }

  function shuffleCharacters(characters) {
    for (let i = characters.length - 1; i > 0; i -= 1) {
      const swapIndex = getSecureRandomInt(i + 1);
      const temp = characters[i];
      characters[i] = characters[swapIndex];
      characters[swapIndex] = temp;
    }

    return characters;
  }

  function getSelectedSets() {
    return optionCheckboxes
      .filter((option) => option.element.checked)
      .map((option) => CHARACTER_SETS[option.key]);
  }

  function buildPassword(length, selectedSets) {
    const combinedPool = selectedSets.join("");
    const result = [];

    // Garantizar al menos un carácter de cada conjunto seleccionado
    for (let i = 0; i < selectedSets.length && result.length < length; i += 1) {
      const set = selectedSets[i];
      result.push(set.charAt(getSecureRandomInt(set.length)));
    }

    // Completar el resto desde el conjunto combinado
    while (result.length < length) {
      result.push(combinedPool.charAt(getSecureRandomInt(combinedPool.length)));
    }

    return shuffleCharacters(result).join("");
  }

  /* ========================================================================
     Cálculo y visualización de fortaleza
     ======================================================================== */

  function calculateStrengthIndex(length, selectedSets) {
    const poolSize = selectedSets.join("").length;

    if (length === 0 || poolSize === 0) {
      return { index: 0, entropyBits: 0 };
    }

    const entropyBits = Math.round(length * Math.log2(poolSize));

    let index;
    if (entropyBits < 36) {
      index = 0;
    } else if (entropyBits < 52) {
      index = 1;
    } else if (entropyBits < 70) {
      index = 2;
    } else if (entropyBits < 90) {
      index = 3;
    } else {
      index = 4;
    }

    // Limitar la calificación visual cuando la longitud es muy corta
    if (length < 8 && index > 1) {
      index = 1;
    }

    return { index: index, entropyBits: entropyBits };
  }

  function updateStrengthUI(length, selectedSets) {
    const evaluation = calculateStrengthIndex(length, selectedSets);
    const level = STRENGTH_LEVELS[evaluation.index];

    ALL_STRENGTH_CLASSES.forEach(function (className) {
      strengthLabel.classList.remove(className);
      strengthMeter.classList.remove(className);
    });

    strengthLabel.classList.add(level.className);
    strengthLabel.textContent = level.label;

    strengthMeter.classList.add(level.className);
    strengthMeter.setAttribute("aria-valuenow", String(level.bars));
    strengthMeter.setAttribute("aria-valuetext", level.label);

    strengthEntropy.textContent = evaluation.entropyBits + " bits";

    strengthBars.forEach(function (bar, index) {
      bar.classList.toggle("is-active", index < level.bars);
    });
  }

  /* ========================================================================
     Control de longitud
     ======================================================================== */

  function clampLength(rawValue) {
    const parsed = Number.parseInt(rawValue, 10);

    if (Number.isNaN(parsed)) {
      return DEFAULT_LENGTH;
    }

    return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, parsed));
  }

  function updateRangeProgress(length) {
    const percentage =
      ((length - MIN_LENGTH) / (MAX_LENGTH - MIN_LENGTH)) * 100;
    lengthRange.style.setProperty("--range-progress", percentage + "%");
  }

  function syncLengthControls(length) {
    const normalized = String(length);
    lengthRange.value = normalized;
    lengthNumber.value = normalized;
    updateRangeProgress(length);
  }

  /* ========================================================================
     Generación y feedback de copia
     ======================================================================== */

  function resetCopyButtonState() {
    if (copyResetTimerId !== null) {
      window.clearTimeout(copyResetTimerId);
      copyResetTimerId = null;
    }

    copyButton.classList.remove("is-copied");
    iconCopy.classList.remove("hidden");
    iconCheck.classList.add("hidden");
    copyLabel.textContent = "Copiar";
    copyButton.setAttribute(
      "aria-label",
      "Copiar contraseña al portapapeles"
    );
  }

  function showCopySuccess() {
    if (copyResetTimerId !== null) {
      window.clearTimeout(copyResetTimerId);
    }

    copyButton.classList.add("is-copied");
    iconCopy.classList.add("hidden");
    iconCheck.classList.remove("hidden");
    copyLabel.textContent = "Copiado";
    copyButton.setAttribute("aria-label", "Contraseña copiada");

    showFeedback("Contraseña copiada al portapapeles.", "success", true);

    copyResetTimerId = window.setTimeout(function () {
      resetCopyButtonState();
    }, FEEDBACK_DURATION_MS);
  }

  function fallbackCopyText(text) {
    const tempTextarea = document.createElement("textarea");
    tempTextarea.value = text;
    tempTextarea.setAttribute("readonly", "");
    tempTextarea.style.position = "fixed";
    tempTextarea.style.opacity = "0";
    tempTextarea.style.pointerEvents = "none";

    document.body.appendChild(tempTextarea);
    tempTextarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }

    document.body.removeChild(tempTextarea);
    return copied;
  }

  function setLoadingState(loading) {
    isGenerating = loading;
    generateButton.disabled = loading;
    generateButton.classList.toggle("is-loading", loading);
    generateButton.setAttribute("aria-busy", loading ? "true" : "false");
    generateLabel.textContent = loading
      ? "Generando..."
      : "Generar nueva contraseña";

    loadingOverlay.classList.toggle("hidden", !loading);
    loadingOverlay.setAttribute("aria-hidden", loading ? "false" : "true");
  }

  function generateAndDisplayPassword() {
    const selectedSets = getSelectedSets();

    if (selectedSets.length === 0) {
      showFeedback(
        "Debes activar al menos un tipo de carácter para generar la contraseña.",
        "warning",
        false
      );
      return false;
    }

    const length = clampLength(lengthRange.value);

    try {
      const password = buildPassword(length, selectedSets);
      passwordOutput.value = password;
      updateStrengthUI(length, selectedSets);
      resetCopyButtonState();
      return true;
    } catch (error) {
      showFeedback(error.message, "error", false);
      return false;
    }
  }

  /* ========================================================================
     Manejadores de eventos
     ======================================================================== */

  function handleFormSubmit(event) {
    event.preventDefault();

    if (isGenerating) {
      return;
    }

    if (getSelectedSets().length === 0) {
      showFeedback(
        "Debes activar al menos un tipo de carácter para generar la contraseña.",
        "warning",
        false
      );
      return;
    }

    clearFeedback();
    setLoadingState(true);

    generationTimerId = window.setTimeout(function () {
      generationTimerId = null;
      const generated = generateAndDisplayPassword();
      setLoadingState(false);

      if (generated) {
        showFeedback(
          "Contraseña generada correctamente.",
          "info",
          true
        );
      }
    }, LOADING_DURATION_MS);
  }

  function handleToggleVisibility(event) {
    event.preventDefault();

    const isCurrentlyVisible = passwordOutput.type === "text";

    if (isCurrentlyVisible) {
      passwordOutput.type = "password";
      iconEyeOff.classList.add("hidden");
      iconEye.classList.remove("hidden");
      toggleVisibilityButton.setAttribute("aria-pressed", "true");
      toggleVisibilityButton.setAttribute("aria-label", "Mostrar contraseña");
      toggleVisibilityButton.setAttribute("title", "Mostrar contraseña");
    } else {
      passwordOutput.type = "text";
      iconEye.classList.add("hidden");
      iconEyeOff.classList.remove("hidden");
      toggleVisibilityButton.setAttribute("aria-pressed", "false");
      toggleVisibilityButton.setAttribute("aria-label", "Ocultar contraseña");
      toggleVisibilityButton.setAttribute("title", "Ocultar contraseña");
    }
  }

  async function handleCopyClick(event) {
    event.preventDefault();

    const password = passwordOutput.value;

    if (!password) {
      showFeedback("Primero genera una contraseña.", "warning", true);
      return;
    }

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(password);
        showCopySuccess();
        return;
      } catch (error) {
        // Intentar respaldo manual si el permiso del portapapeles falla
      }
    }

    if (fallbackCopyText(password)) {
      showCopySuccess();
    } else {
      showFeedback(
        "No se pudo copiar automáticamente. Selecciona la contraseña y cópiala manualmente.",
        "error",
        false
      );
    }
  }

  function handleRangeInput() {
    const length = clampLength(lengthRange.value);
    syncLengthControls(length);
    clearFeedback();
    generateAndDisplayPassword();
  }

  function handleNumberInput() {
    const parsed = Number.parseInt(lengthNumber.value, 10);

    if (Number.isNaN(parsed)) {
      return;
    }

    if (parsed >= MIN_LENGTH && parsed <= MAX_LENGTH) {
      lengthRange.value = String(parsed);
      updateRangeProgress(parsed);
      clearFeedback();
      generateAndDisplayPassword();
    }
  }

  function handleNumberBlur() {
    const length = clampLength(lengthNumber.value);
    syncLengthControls(length);
    generateAndDisplayPassword();
  }

  function handleOptionChange(event) {
    const selectedSets = getSelectedSets();

    if (selectedSets.length === 0) {
      event.target.checked = true;
      showFeedback(
        "Debes mantener al menos un tipo de carácter activo.",
        "warning",
        true
      );
      return;
    }

    clearFeedback();
    generateAndDisplayPassword();
  }

  /* ========================================================================
     Inicialización
     ======================================================================== */

  function init() {
    form.addEventListener("submit", handleFormSubmit);
    toggleVisibilityButton.addEventListener("click", handleToggleVisibility);
    copyButton.addEventListener("click", handleCopyClick);

    lengthRange.addEventListener("input", handleRangeInput);
    lengthNumber.addEventListener("input", handleNumberInput);
    lengthNumber.addEventListener("blur", handleNumberBlur);

    optionCheckboxes.forEach(function (option) {
      option.element.addEventListener("change", handleOptionChange);
    });

    syncLengthControls(DEFAULT_LENGTH);
    generateAndDisplayPassword();
  }

  init();
})();
