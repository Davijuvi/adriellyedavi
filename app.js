(() => {
  const stage = document.getElementById("envelopeStage");
  const invitation = document.getElementById("invitation");
  const seal = document.getElementById("openSeal");
  const closeBtn = document.getElementById("closeInvite");
  const names = document.getElementById("coupleNames");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const REVEAL_MS = 980;
  const RECEDE_MS = 1040;
  const OPEN_DONE_MS = 1320;
  const CLOSE_MS = 920;
  let opening = false;
  let closing = false;
  let timers = [];

  function wait(ms, fn) {
    const id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  }

  function motionNodes() {
    return stage.querySelectorAll(".flap-top, .flap-face, .wax-seal, .envelope-letter, .envelope, .envelope-glow");
  }

  function armMotion() {
    motionNodes().forEach((node) => {
      node.style.willChange = "transform, opacity";
    });
    invitation.style.willChange = "transform, opacity";
    stage.style.willChange = "transform, opacity";
  }

  function disarmMotion() {
    motionNodes().forEach((node) => {
      node.style.willChange = "auto";
    });
    invitation.style.willChange = "auto";
    stage.style.willChange = "auto";
  }

  function showInvitation() {
    stage.classList.add("is-revealing");
    invitation.classList.add("is-visible");
    invitation.classList.remove("is-closing");
    invitation.removeAttribute("aria-hidden");
    invitation.removeAttribute("inert");
    document.body.classList.add("invite-open");
    document.body.classList.remove("envelope-closed");
    window.scrollTo(0, 0);
  }

  function finishOpen() {
    stage.classList.add("is-open");
    stage.setAttribute("aria-hidden", "true");
    stage.classList.remove("is-opening", "is-revealing", "is-receding");
    disarmMotion();
    names.focus({ preventScroll: true });
    opening = false;
  }

  function openInvite() {
    if (opening || closing || stage.classList.contains("is-open")) return;
    opening = true;
    seal.disabled = true;
    clearTimers();

    if (reduceMotion.matches) {
      showInvitation();
      finishOpen();
      return;
    }

    stage.classList.remove("is-closing", "is-open");
    stage.classList.add("is-opening");
    armMotion();
    wait(REVEAL_MS, showInvitation);
    wait(RECEDE_MS, () => {
      stage.classList.add("is-receding");
    });
    wait(OPEN_DONE_MS, finishOpen);
  }

  function resetClosed() {
    stage.classList.remove("is-opening", "is-revealing", "is-receding", "is-open", "is-closing", "is-unfolded");
    stage.removeAttribute("aria-hidden");
    disarmMotion();
    invitation.classList.remove("is-visible", "is-closing");
    invitation.setAttribute("aria-hidden", "true");
    invitation.setAttribute("inert", "");
    document.body.classList.remove("invite-open");
    document.body.classList.add("envelope-closed");
    seal.disabled = false;
    opening = false;
    closing = false;
    window.scrollTo(0, 0);
    seal.focus({ preventScroll: true });
  }

  function closeInvite() {
    if (closing) return;
    if (opening && !invitation.classList.contains("is-visible")) return;
    opening = false;
    closing = true;
    clearTimers();

    if (reduceMotion.matches) {
      resetClosed();
      return;
    }

    invitation.classList.add("is-closing");
    invitation.classList.remove("is-visible");
    document.body.classList.remove("invite-open");
    document.body.classList.add("envelope-closed");
    stage.classList.remove("is-open", "is-revealing", "is-receding");
    stage.classList.add("is-unfolded", "is-closing");
    armMotion();
    stage.removeAttribute("aria-hidden");
    window.scrollTo(0, 0);

    wait(180, () => {
      stage.classList.remove("is-unfolded");
    });
    wait(CLOSE_MS, resetClosed);
  }

  function downloadCalendar() {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Adrielly e Davi//Noivado//PT-BR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VTIMEZONE",
      "TZID:America/Maceio",
      "BEGIN:STANDARD",
      "DTSTART:19700101T000000",
      "TZOFFSETFROM:-0300",
      "TZOFFSETTO:-0300",
      "TZNAME:-03",
      "END:STANDARD",
      "END:VTIMEZONE",
      "BEGIN:VEVENT",
      "UID:noivado-adrielly-davi-20270116@convite",
      "DTSTAMP:20261227T120000Z",
      "DTSTART;TZID=America/Maceio:20270116T153000",
      "DTEND;TZID=America/Maceio:20270116T193000",
      "SUMMARY:Noivado de Adrielly e Davi",
      "LOCATION:Casa da Tia Goretti\\, Rua das Pedras\\, depois da Escola Municipal Dr. Cláudio\\, Marechal Deodoro - AL",
      "GEO:-9.748111;-35.876324",
      "DESCRIPTION:Noivado de Adrielly e Davi\\nhttps://maps.app.goo.gl/Gjhd4QLFgvyAfEpeA",
      "URL:https://maps.app.goo.gl/Gjhd4QLFgvyAfEpeA",
      "END:VEVENT",
      "END:VCALENDAR",
    ];

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "noivado-adrielly-e-davi.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const mapPicker = document.getElementById("mapPicker");
  const openMapPicker = document.getElementById("openMapPicker");
  const closeMapPicker = document.getElementById("closeMapPicker");
  const copyMapAddress = document.getElementById("copyMapAddress");
  const copyMapStatus = document.getElementById("copyMapStatus");
  const mapOptionGeo = document.getElementById("mapOptionGeo");
  const copyText = "Casa da Tia Goretti - Rua das Pedras, depois da Escola Municipal Dr. Cláudio, Marechal Deodoro - AL (https://maps.app.goo.gl/Gjhd4QLFgvyAfEpeA)";
  const isAndroid = /Android/i.test(navigator.userAgent);
  let lastFocus = null;
  let copyResetTimer = 0;

  if (isAndroid) mapOptionGeo.hidden = false;

  function openPicker(event) {
    event.preventDefault();
    lastFocus = document.activeElement;
    mapPicker.hidden = false;
    document.body.classList.add("map-picker-open");
    closeMapPicker.focus({ preventScroll: true });
  }

  function closePicker() {
    if (mapPicker.hidden) return;
    mapPicker.hidden = true;
    document.body.classList.remove("map-picker-open");
    copyMapStatus.textContent = "Copiar o endereço e o link";
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }

  async function copyAddress() {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(copyText);
      } else {
        const field = document.createElement("textarea");
        field.value = copyText;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.left = "-9999px";
        document.body.appendChild(field);
        field.select();
        document.execCommand("copy");
        field.remove();
      }
      copyMapStatus.textContent = "Endereço copiado!";
      window.clearTimeout(copyResetTimer);
      copyResetTimer = window.setTimeout(() => {
        copyMapStatus.textContent = "Copiar o endereço e o link";
      }, 1800);
    } catch (error) {
      copyMapStatus.textContent = "Não foi possível copiar";
    }
  }

  seal.addEventListener("click", openInvite);
  stage.addEventListener("click", openInvite);
  closeBtn.addEventListener("click", closeInvite);
  document.getElementById("saveCalendar").addEventListener("click", downloadCalendar);
  openMapPicker.addEventListener("click", openPicker);
  closeMapPicker.addEventListener("click", closePicker);
  copyMapAddress.addEventListener("click", copyAddress);
  mapPicker.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-map-picker]")) closePicker();
    if (event.target.closest(".map-option[href]")) closePicker();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closePicker();
  });

  document.body.classList.add("envelope-closed");
  invitation.setAttribute("inert", "");
})();
