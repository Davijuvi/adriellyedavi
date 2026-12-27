(() => {
  const stage = document.getElementById("envelopeStage");
  const invitation = document.getElementById("invitation");
  const seal = document.getElementById("openSeal");
  const closeBtn = document.getElementById("closeInvite");
  const names = document.getElementById("coupleNames");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const OPEN_MS = 1280;
  let opening = false;

  function showInvitation() {
    stage.classList.add("is-revealing");
    invitation.classList.add("is-visible");
    invitation.removeAttribute("aria-hidden");
    invitation.removeAttribute("inert");
    document.body.classList.add("invite-open");
    document.body.classList.remove("envelope-closed");
    window.scrollTo(0, 0);

    const dissolve = () => {
      stage.classList.add("is-open");
      stage.setAttribute("aria-hidden", "true");
      window.setTimeout(() => stage.classList.remove("is-opening", "is-revealing"), 340);
      names.focus({ preventScroll: true });
      opening = false;
    };

    if (reduceMotion.matches) dissolve();
    else window.setTimeout(dissolve, 260);
  }

  function openInvite() {
    if (opening || stage.classList.contains("is-open")) return;
    opening = true;
    seal.disabled = true;

    if (reduceMotion.matches) {
      showInvitation();
      return;
    }

    stage.classList.add("is-opening");
    window.setTimeout(showInvitation, OPEN_MS);
  }

  function closeInvite() {
    stage.classList.remove("is-opening", "is-revealing", "is-open");
    stage.removeAttribute("aria-hidden");
    invitation.classList.remove("is-visible");
    invitation.setAttribute("aria-hidden", "true");
    invitation.setAttribute("inert", "");
    document.body.classList.remove("invite-open");
    document.body.classList.add("envelope-closed");
    seal.disabled = false;
    opening = false;
    window.scrollTo(0, 0);
    seal.focus({ preventScroll: true });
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
      "DESCRIPTION:Noivado de Adrielly e Davi\\nhttps://maps.app.goo.gl/XNcnbdgctPmjZQ8t9",
      "URL:https://maps.app.goo.gl/XNcnbdgctPmjZQ8t9",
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

  seal.addEventListener("click", openInvite);
  closeBtn.addEventListener("click", closeInvite);
  document.getElementById("saveCalendar").addEventListener("click", downloadCalendar);

  document.body.classList.add("envelope-closed");
  invitation.setAttribute("inert", "");
})();
