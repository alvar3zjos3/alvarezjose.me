const clock = document.querySelector(".location time");
if (clock) {
  const format = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const update = () => {
    const now = new Date();
    clock.textContent = format.format(now);
    clock.dateTime = now.toISOString();
  };
  update();
  clock.title = "Hora peninsular española";
  clock.hidden = false;
  setInterval(update, 10000);
}

const controls = document.querySelector(".art figcaption");
if (controls) {
  const descriptions = [
    "Nudo de metal estriado con tres lóbulos",
    "Cinta de plata retorcida en forma de anillo",
    "Bucle de metal que dibuja el signo de infinito",
  ];
  const image = document.querySelector(".object img");
  const count = controls.querySelector("span");
  let current = 0;
  let loading = false;
  controls.hidden = false;
  controls.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button || loading) return;
    loading = true;
    const index =
      (current + Number(button.dataset.step) + descriptions.length) %
      descriptions.length;
    const next = new Image();
    next.src = `/arte/forma-${index + 1}.webp`;
    try {
      await next.decode();
      image.src = next.src;
      image.alt = descriptions[index];
      current = index;
      count.replaceChildren();
      const number = document.createElement("b");
      number.textContent = String(index + 1).padStart(2, "0");
      count.append(number, " / 03");
      if (
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        image.animate
      ) {
        image.animate(
          [
            { opacity: 0.3, transform: "scale(.97)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 380, easing: "ease-out" },
        );
      }
    } catch {
      count.textContent = "Sin conexión";
    } finally {
      loading = false;
    }
  });
}

async function enableOfflineReading() {
  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch {
    if (!navigator.onLine) {
      window.addEventListener("online", enableOfflineReading, { once: true });
    }
  }
}

if ("serviceWorker" in navigator) enableOfflineReading();
