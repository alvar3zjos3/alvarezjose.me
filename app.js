(() => {
  "use strict";

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const form = document.querySelector("#signup-form");
  const emailInput = document.querySelector("#email");
  const consentInput = document.querySelector("#consent");
  const companyInput = document.querySelector("#company");
  const emailRow = document.querySelector("#email-row");
  const emailHint = document.querySelector("#email-hint");
  const status = document.querySelector("#form-status");
  const submitButton = form?.querySelector("button[type='submit']");
  const originalButtonContent = submitButton?.innerHTML ?? "Avísame";
  const queueKey = "alvarezjose-subscription-queue-v1";
  const queueMaxAge = 30 * 24 * 60 * 60 * 1000;
  const endpoint = getSubscriptionEndpoint();
  let attemptedSubmit = false;
  let sending = false;

  const setStatus = (message, state = "") => {
    if (!status) return;
    status.textContent = message;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  };

  function getSubscriptionEndpoint() {
    const raw = window.SITE_CONFIG?.subscriptionEndpoint;
    if (typeof raw !== "string" || !raw.trim()) return "";
    try {
      const parsed = new URL(raw.trim(), window.location.href);
      const localHttp = ["localhost", "127.0.0.1"].includes(parsed.hostname);
      if (
        parsed.protocol !== "https:" &&
        !(localHttp && parsed.protocol === "http:")
      )
        return "";
      return parsed.href;
    } catch {
      return "";
    }
  }

  function validateField(input, message, shouldShow = true) {
    if (!input) return true;
    const valid = input.checkValidity();
    input.setAttribute("aria-invalid", String(!valid && shouldShow));
    if (input === emailInput) {
      emailRow?.setAttribute("data-invalid", String(!valid && shouldShow));
      if (emailHint)
        emailHint.textContent = !valid && shouldShow ? message : "";
    }
    return valid;
  }

  function validateEmail(show = true) {
    if (!emailInput) return false;
    let message = "";
    if (emailInput.validity.valueMissing)
      message = "Escribe tu correo para poder avisarte.";
    else if (emailInput.validity.typeMismatch)
      message =
        "Revisa el formato del correo. Por ejemplo: nombre@dominio.com.";
    else if (emailInput.validity.tooLong)
      message = "El correo es demasiado largo.";
    return validateField(emailInput, message, show);
  }

  emailInput?.addEventListener("input", () => {
    validateEmail(attemptedSubmit || emailInput.value.length > 0);
    if (status?.dataset.state === "error") setStatus("");
  });

  emailInput?.addEventListener("blur", () => {
    if (emailInput.value.length > 0 || attemptedSubmit) validateEmail(true);
  });

  consentInput?.addEventListener("change", () => {
    consentInput.setAttribute("aria-invalid", String(!consentInput.checked));
    if (status?.dataset.state === "error") setStatus("");
  });

  function readQueue() {
    try {
      const records = JSON.parse(localStorage.getItem(queueKey) || "[]");
      if (!Array.isArray(records)) return [];
      const cutoff = Date.now() - queueMaxAge;
      const fresh = records.filter(
        (record) =>
          record &&
          typeof record.email === "string" &&
          typeof record.createdAt === "number" &&
          record.createdAt >= cutoff,
      );
      if (fresh.length !== records.length)
        localStorage.setItem(queueKey, JSON.stringify(fresh));
      return fresh;
    } catch {
      return [];
    }
  }

  function writeQueue(records) {
    try {
      localStorage.setItem(queueKey, JSON.stringify(records.slice(-10)));
      updateClearButton();
      return true;
    } catch {
      return false;
    }
  }

  function enqueueSubscription(email) {
    const queue = readQueue();
    if (
      !queue.some(
        (record) => record.email.toLowerCase() === email.toLowerCase(),
      )
    ) {
      queue.push({ email, createdAt: Date.now() });
    }
    return writeQueue(queue);
  }

  function updateClearButton() {
    const button = document.querySelector("#clear-pending");
    if (button) button.hidden = readQueue().length === 0;
  }

  function payloadFor(record) {
    return {
      email: record.email,
      consent: "yes",
      submitted_at: new Date(record.createdAt).toISOString(),
      source: "alvarezjose.me",
      company: companyInput?.value.trim() || "",
    };
  }

  async function sendRecord(record) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payloadFor(record)),
      credentials: "omit",
      cache: "no-store",
    });
    if (!response.ok) {
      const error = new Error(
        `El servicio de suscripción respondió ${response.status}.`,
      );
      error.status = response.status;
      throw error;
    }
  }

  async function flushQueue() {
    if (sending || !endpoint || !navigator.onLine) return;
    const queue = readQueue();
    if (!queue.length) {
      updateClearButton();
      return;
    }

    sending = true;
    const remaining = [];
    let delivered = 0;
    let rejected = false;
    for (const record of queue) {
      try {
        await sendRecord(record);
        delivered += 1;
      } catch (error) {
        remaining.push(record);
        if (
          error.status &&
          error.status >= 400 &&
          error.status < 500 &&
          error.status !== 429
        ) {
          // El proveedor rechazó estos datos; no repetir en segundo plano.
          remaining.pop();
          rejected = true;
        }
      }
    }
    writeQueue(remaining);
    sending = false;

    if (
      delivered > 0 &&
      remaining.length === 0 &&
      status?.dataset.state === "pending"
    ) {
      setStatus(
        "Tu solicitud pendiente se envió correctamente al buzón de avisos.",
        "success",
      );
    } else if (remaining.length > 0) {
      setStatus(
        "Hay una solicitud guardada en este dispositivo; todavía no se ha confirmado su envío al buzón.",
        "pending",
      );
    } else if (rejected) {
      setStatus(
        "El servicio de correo rechazó una solicitud pendiente. No se reintentará automáticamente.",
        "error",
      );
    }
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    attemptedSubmit = true;
    const emailValid = validateEmail(true);
    const consentValid = Boolean(consentInput?.checked);
    consentInput?.setAttribute("aria-invalid", String(!consentValid));

    if (!emailValid) {
      emailInput?.focus();
      return;
    }
    if (!consentValid) {
      setStatus(
        "Marca la casilla para solicitar un aviso de apertura.",
        "error",
      );
      consentInput?.focus();
      return;
    }
    if (sending) return;

    if (companyInput?.value.trim()) {
      form.reset();
      setStatus("Gracias. Tu solicitud de aviso se ha enviado.", "success");
      return;
    }

    const email = emailInput.value.trim();
    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    submitButton.innerHTML = "<span>Un momento…</span>";

    try {
      if (!navigator.onLine || !endpoint) {
        const saved = enqueueSubscription(email);
        if (!saved) {
          setStatus(
            "No fue posible guardar la solicitud en este dispositivo. Comprueba el almacenamiento del navegador e inténtalo otra vez.",
            "error",
          );
        } else if (!endpoint) {
          setStatus(
            "Guardado en este dispositivo; aún no se ha enviado al buzón de avisos. El servicio de correo no está configurado.",
            "pending",
          );
        } else {
          setStatus(
            "Sin conexión: guardado en este dispositivo y pendiente de envío cuando vuelvas a conectarte. Aún no está confirmado.",
            "pending",
          );
        }
      } else {
        try {
          await sendRecord({ email, createdAt: Date.now() });
          setStatus(
            "Gracias. Tu solicitud de aviso se envió correctamente.",
            "success",
          );
          form.reset();
          validateEmail(false);
          consentInput?.removeAttribute("aria-invalid");
        } catch (error) {
          if (!error.status || error.status >= 500 || error.status === 429) {
            const saved = enqueueSubscription(email);
            setStatus(
              saved
                ? error.status === 429
                  ? "El servicio limitó temporalmente los envíos. Dejé tu solicitud pendiente en este dispositivo."
                  : "El servicio no respondió. Dejé tu solicitud pendiente en este dispositivo; todavía no está confirmada."
                : "El servicio no respondió y no se pudo guardar la solicitud localmente. Inténtalo de nuevo más tarde.",
              saved ? "pending" : "error",
            );
          } else {
            setStatus(
              "El servicio rechazó la solicitud. Revisa el correo o inténtalo de nuevo más tarde.",
              "error",
            );
          }
        }
      }
    } finally {
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
      submitButton.innerHTML = originalButtonContent;
      updateClearButton();
    }
  });

  document.querySelector("#clear-pending")?.addEventListener("click", () => {
    try {
      localStorage.removeItem(queueKey);
      updateClearButton();
      setStatus(
        "Se borró la solicitud pendiente de este dispositivo. No había llegado al buzón de avisos.",
        "success",
      );
    } catch {
      setStatus(
        "El navegador no permitió borrar los datos guardados.",
        "error",
      );
    }
  });

  window.addEventListener("online", () => {
    if (endpoint && readQueue().length > 0) {
      setStatus(
        "Conexión recuperada. Intentando enviar solicitudes pendientes…",
        "pending",
      );
      flushQueue();
    }
  });

  updateClearButton();
  if (readQueue().length > 0) {
    setStatus(
      endpoint
        ? "Hay una solicitud pendiente guardada en este dispositivo; se intentará enviar al buzón de avisos."
        : "Hay una solicitud pendiente guardada solo en este dispositivo. El servicio de correo todavía no está configurado.",
      "pending",
    );
  }
  if (endpoint) flushQueue();

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  if (finePointer && !reducedMotion) {
    let pointerFrame = 0;
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        if (pointerFrame) return;
        pointerFrame = window.requestAnimationFrame(() => {
          document.documentElement.style.setProperty(
            "--pointer-x",
            `${event.clientX}px`,
          );
          document.documentElement.style.setProperty(
            "--pointer-y",
            `${event.clientY}px`,
          );
          pointerFrame = 0;
        });
      },
      { passive: true },
    );
  }

  initializeParticles();
  registerServiceWorker();

  function initializeParticles() {
    const canvas = document.querySelector("#particle-field");
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let points = [];
    let pointer = { x: -1000, y: -1000 };
    const motionScale = reducedMotion ? 0 : 1;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(
        48,
        Math.max(18, Math.round((width * height) / 32000)),
      );
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.11,
        vy: (Math.random() - 0.5) * 0.11,
        radius: Math.random() * 1.15 + 0.45,
        alpha: Math.random() * 0.35 + 0.12,
      }));
      draw();
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        if (motionScale) {
          point.x += point.vx;
          point.y += point.vy;
          if (point.x < -8) point.x = width + 8;
          if (point.x > width + 8) point.x = -8;
          if (point.y < -8) point.y = height + 8;
          if (point.y > height + 8) point.y = -8;
        }

        const dx = point.x - pointer.x;
        const dy = point.y - pointer.y;
        const distanceFromPointer = Math.hypot(dx, dy);
        if (distanceFromPointer < 145) {
          context.beginPath();
          context.moveTo(point.x, point.y);
          context.lineTo(pointer.x, pointer.y);
          context.strokeStyle = `rgba(185, 164, 255, ${(1 - distanceFromPointer / 145) * 0.12})`;
          context.lineWidth = 0.7;
          context.stroke();
        }

        for (let next = index + 1; next < points.length; next += 1) {
          const neighbor = points[next];
          const distance = Math.hypot(
            point.x - neighbor.x,
            point.y - neighbor.y,
          );
          if (distance < 112) {
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(neighbor.x, neighbor.y);
            context.strokeStyle = `rgba(176, 155, 239, ${(1 - distance / 112) * 0.07})`;
            context.lineWidth = 0.55;
            context.stroke();
          }
        }

        context.beginPath();
        context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(208, 194, 255, ${point.alpha})`;
        context.fill();
      }
      if (motionScale) frame = window.requestAnimationFrame(draw);
    };

    if (finePointer && !reducedMotion) {
      window.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType !== "mouse") return;
          pointer = { x: event.clientX, y: event.clientY };
        },
        { passive: true },
      );
      window.addEventListener(
        "pointerleave",
        () => {
          pointer = { x: -1000, y: -1000 };
        },
        { passive: true },
      );
    }

    window.addEventListener(
      "resize",
      () => {
        window.cancelAnimationFrame(frame);
        window.requestAnimationFrame(resize);
      },
      { passive: true },
    );
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) window.cancelAnimationFrame(frame);
      else if (motionScale) draw();
    });
    resize();
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    } catch {
      // El sitio sigue funcionando aunque el navegador o el entorno no admita PWA.
    }
  }
})();
