let currentJob = null; // { sessionId, barcodeNumber, printed, confirming }
let scanTimeoutId = null;
let pollInFlight = false;

const SCAN_TIMEOUT_MS = 60000;
console.log("NEW SCRIPT LOADED");

const translations = {
  en: {
    heading: "RFID System",
    itemRegistration: "Item Registration",
    itemName: "Item Name",
    projectName: "Project Name",
    responsiblePerson: "Responsible Person",
    organization: "Organization",
    storageLocation: "Storage Location",
    printedDate: "Printed Date",
    checkbyDate: "Checkby Date",
    itemImage: "Upload Item Image",
    logoImage: "Upload Logo (Top Right)",
    submitPrint: "Submit & Print Label",
    project: "Project",
    person: "Person",
    storage: "Storage",
    printed: "Printed",
    checkby: "Checkby",
    printLabel: "Print Label",
    downloadLabel: "Download Label",
    saveToDatabase: "Save to Database",
    footerText: "© 2025 RoboAI Academy - RFID Tracking System",
    customLogoUpload: "Upload Custom Logo",
    rfidTagInfo: "RFID Tag Info",
    lastEPC: "Last EPC",
    lastUpdated: "Last Updated",
    barcodeNumber: "Generated Barcode Number",
    labelPrinted: "Label printed successfully",
    labelError: "Error: Label not printed",
    noTag: "No tag detected",
    connectionError: "Connection error",
    printDialogOpened: "Print dialog opened",
    cancelJob: "Cancel job",
    uiReady: "Ready to print.",
    uiPrepared: "Label prepared. You can print now.",
    uiPrinting: "Printing…",
    uiWaitingScan: "Printed. Scan the tag at the antenna (waiting for EPC)…",
    uiSaving: "Saving to database…",
    uiSaved: "Saved to database ✅",
    uiTimeout: "Still waiting for EPC. Scan the tag again, or press Cancel job.",
    uiNeedEpc: "No valid EPC yet. Present the tag to the antenna first.",
    uiCancelled: "Job cancelled. Ready to print.",
    uiNeedPrepare: "Prepare the label first by submitting the form.",
    uiBusy: "Current job still active. Finish or cancel it first.",
    uiEpcCaptured: "EPC captured. Click Save to Database.",
    noActiveSession: "No active session"
  },
  fi: {
    heading: "RFID Järjestelmä",
    itemRegistration: "Tuotteen rekisteröinti",
    itemName: "Tuotteen nimi",
    projectName: "Projektin nimi",
    responsiblePerson: "Vastuuhenkilö",
    organization: "Organisaatio",
    storageLocation: "Sijainti",
    printedDate: "Tulostuspäivä",
    checkbyDate: "Tarkistuspäivä",
    itemImage: "Lataa tuotteen kuva",
    logoImage: "Lataa logo (yläoikea)",
    submitPrint: "Lähetä & Tulosta tarra",
    project: "Projekti",
    person: "Henkilö",
    storage: "Sijainti",
    printed: "Tulostettu",
    checkby: "Tarkista",
    printLabel: "Tulosta tarra",
    downloadLabel: "Lataa tarra",
    saveToDatabase: "Tallenna tietokantaan",
    footerText: "© 2025 RoboAI Akatemia - RFID-seurantajärjestelmä",
    customLogoUpload: "Lataa räätälöity logo",
    rfidTagInfo: "RFID-tunnistetiedot",
    lastEPC: "Viimeisin EPC",
    lastUpdated: "Viimeksi päivitetty",
    barcodeNumber: "Luotu viivakoodinumero",
    labelPrinted: "Tarra tulostettu onnistuneesti",
    labelError: "Virhe: Tarraa ei tulostettu",
    noTag: "Ei tunnistetta",
    connectionError: "Yhteysvirhe",
    printDialogOpened: "Tulostusikkuna avattu",
    cancelJob: "Peruuta",
    uiReady: "Valmis tulostamaan.",
    uiPrepared: "Tarra valmisteltu. Voit tulostaa nyt.",
    uiPrinting: "Tulostetaan…",
    uiWaitingScan: "Tulostettu. Näytä tarra antennille (odottaa EPC:tä)…",
    uiSaving: "Tallennetaan tietokantaan…",
    uiSaved: "Tallennettu tietokantaan ✅",
    uiTimeout: "Odotetaan yhä EPC:tä. Näytä tarra antennille uudelleen tai paina Peruuta.",
    uiNeedEpc: "Ei kelvollista EPC:tä vielä. Näytä tarra antennille ensin.",
    uiCancelled: "Peruutettu. Valmis tulostamaan.",
    uiNeedPrepare: "Valmistele tarra ensin lähettämällä lomake.",
    uiBusy: "Nykyinen työ on vielä aktiivinen. Tallenna tai peruuta se ensin.",
    
    uiEpcCaptured: "EPC luettu. Paina Tallenna tietokantaan.",
    noActiveSession: "Ei aktiivista istuntoa"
  }
};

const languageSelect = document.getElementById("languageSelect");
let currentLang = languageSelect.value;

function applyTranslations(lang) {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (translations[lang][key]) {
      if (el.tagName === "INPUT") el.placeholder = translations[lang][key];
      else el.innerText = translations[lang][key];
    }
  });

  const barcodeLabel = document.querySelector('label[for="barcodeInput"]');
  const barcodeInput = document.getElementById("barcodeInput");
  if (barcodeLabel) barcodeLabel.innerText = translations[lang].barcodeNumber;
  if (barcodeInput) barcodeInput.placeholder = translations[lang].barcodeNumber;

  const printStatus = document.getElementById("printStatus");
  if (printStatus && printStatus.dataset.i18nKey && translations[lang][printStatus.dataset.i18nKey]) {
    printStatus.innerText = translations[lang][printStatus.dataset.i18nKey];
  }

  const epcField = document.getElementById("latestEPC");
  if (
    epcField &&
    (
      epcField.innerText === translations[lang === "en" ? "fi" : "en"].noTag ||
      epcField.innerText === translations[lang === "en" ? "fi" : "en"].connectionError
    )
  ) {
    epcField.innerText = translations[lang].noTag;
  }
}

languageSelect.addEventListener("change", () => {
  currentLang = languageSelect.value;
  applyTranslations(currentLang);
});
applyTranslations(currentLang);

function clearScanTimeout() {
  if (scanTimeoutId) {
    clearTimeout(scanTimeoutId);
    scanTimeoutId = null;
  }
}

function startScanTimeout() {
  clearScanTimeout();
  scanTimeoutId = setTimeout(() => {
    if (currentJob && currentJob.printed && !currentJob.confirming) {
      setUIState("timeout", "uiTimeout");
    }
  }, SCAN_TIMEOUT_MS);
}

function setUIState(state, i18nKey) {
  const statusEl = document.getElementById("printStatus");
  const btnPrint = document.getElementById("printLabel");
  const btnSave = document.getElementById("saveToDatabase");
  const btnCancel = document.getElementById("cancelJob");

  if (!statusEl) return;

  statusEl.dataset.status = state;
  statusEl.classList.remove("success", "error", "warning", "info");

  if (state === "saved") statusEl.classList.add("success");
  else if (state === "timeout") statusEl.classList.add("warning");
  else if (state === "error") statusEl.classList.add("error");
  else statusEl.classList.add("info");

  if (i18nKey && translations[currentLang][i18nKey]) {
    statusEl.innerText = translations[currentLang][i18nKey];
    statusEl.dataset.i18nKey = i18nKey;
  } else {
    statusEl.dataset.i18nKey = "";
  }

  if (btnPrint) btnPrint.disabled = (state === "printing" || state === "saving");
  if (btnSave) btnSave.disabled = (state === "printing" || state === "saving" || !currentJob);
  if (btnCancel) {
    btnCancel.style.display = currentJob ? "inline-block" : "none";
    btnCancel.disabled = (state === "printing" || state === "saving");
  }
}

function formatDisplayTime(isoString) {
  if (!isoString) return "—";
  const dt = new Date(isoString);
  return currentLang === "fi"
    ? dt.toLocaleDateString("fi-FI") + " klo " + dt.toLocaleTimeString("fi-FI")
    : dt.toLocaleDateString("en-GB") + " " + dt.toLocaleTimeString("en-GB");
}

function setRFIDInfo(epc, isoString) {
  document.getElementById("latestEPC").innerText = epc || translations[currentLang].noTag;
  document.getElementById("lastUpdated").innerText = isoString ? formatDisplayTime(isoString) : "—";
}

function isPlaceholderEpc(epc) {
  if (!epc) return true;
  const bad = [
    translations.en.noTag, translations.fi.noTag,
    translations.en.connectionError, translations.fi.connectionError,
    translations.en.noActiveSession, translations.fi.noActiveSession,
    "No tag detected", "Connection error",
    "No active session",
    "Ei tunnistetta", "Yhteysvirhe",
    "Ei aktiivista istuntoa",
    "UNKNOWN_EPC"
  ];
  return bad.includes(epc);
}

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok || data.status === "error") {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

function collectFormValues() {
  return {
    item_name: document.getElementById("itemName").value.trim(),
    project_name: document.getElementById("project").value.trim(),
    responsible: document.getElementById("responsible").value.trim(),
    organization: document.getElementById("organization").value.trim(),
    storage_location: document.getElementById("storage").value.trim(),
    checkby_date: document.getElementById("checkbyDate").value,
    image_filename: document.getElementById("itemImage").files[0]?.name || ""
  };
}

function populateLabelPreview(formValues, barcodeNumber) {
  const today = new Date();
  const checkby = formValues.checkby_date ? new Date(formValues.checkby_date) : null;

  document.getElementById("lblItemName").innerText = formValues.item_name;
  document.getElementById("lblProject").innerText = formValues.project_name;
  document.getElementById("lblResponsible").innerText = formValues.responsible;
  document.getElementById("lblOrganization").innerText = formValues.organization;
  document.getElementById("lblStorage").innerText = formValues.storage_location;
  document.getElementById("lblPrinted").innerText = today.toLocaleDateString(currentLang === "fi" ? "fi-FI" : "en-GB");
  document.getElementById("lblCheckby").innerText = checkby
    ? checkby.toLocaleDateString(currentLang === "fi" ? "fi-FI" : "en-GB")
    : "—";

  JsBarcode("#barcodeSVG", String(barcodeNumber), {
    format: "CODE128",
    width: 2,
    height: 40,
    displayValue: false,
    background: "none",
    margin: 0
  });

  const barcodeSVG = document.querySelector("#barcodeSVG");
  barcodeSVG.setAttribute("data-barcode", String(barcodeNumber));
  barcodeSVG.style.display = "block";
  barcodeSVG.style.width = "auto";
  barcodeSVG.style.height = "auto";
  barcodeSVG.style.maxWidth = "none";
  barcodeSVG.style.maxHeight = "none";

  document.getElementById("barcodeInput").value = String(barcodeNumber);
}

function resetForNextItem({ clearCheckDate = false } = {}) {
  const itemNameEl = document.getElementById("itemName");
  if (itemNameEl) itemNameEl.value = "";

  if (clearCheckDate) {
    const checkEl = document.getElementById("checkbyDate");
    if (checkEl) checkEl.value = "";
  }

  const fileEl = document.getElementById("itemImage");
  if (fileEl) fileEl.value = "";

  const previewEl = document.getElementById("itemPreview");
  if (previewEl) {
    previewEl.src = "";
    previewEl.style.display = "none";
  }
}

function clearCurrentJob() {
  currentJob = null;
  clearScanTimeout();
}

async function createSession(formValues) {
  return fetchJSON("/rfid/session/start/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formValues)
  });
}

async function markSessionPrinted(sessionId) {
  return fetchJSON(`/rfid/session/${sessionId}/printed/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });
}

async function getSession(sessionId) {
  return fetchJSON(`/rfid/session/${sessionId}/`);
}

async function confirmSession(sessionId, epc = "") {
  return fetchJSON(`/rfid/session/${sessionId}/confirm/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ epc })
  });
}

async function cancelSession(sessionId) {
  return fetchJSON(`/rfid/session/${sessionId}/cancel/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });
}

async function fetchLatestRFID() {
  try {
    const data = await fetchJSON("/rfid/read/");
    if (!data || typeof data !== "object" || Object.keys(data).length === 0) {
      setRFIDInfo(translations[currentLang].noTag, null);
      return;
    }

    const entries = Object.entries(data).filter(([_, v]) => v && v.latest_timestamp);
    entries.sort((a, b) => new Date(a[1].latest_timestamp) - new Date(b[1].latest_timestamp));
    const [latestEPC, latestInfo] = entries.length ? entries[entries.length - 1] : [null, null];

    if (latestEPC && latestInfo) {
      setRFIDInfo(latestEPC, latestInfo.latest_timestamp);
    } else {
      setRFIDInfo(translations[currentLang].noTag, null);
    }
  } catch (err) {
    console.error("RFID fetch error:", err);
    document.getElementById("latestEPC").innerText = translations[currentLang].connectionError;
    document.getElementById("lastUpdated").innerText = "—";
  }
}

async function confirmCurrentSession(epc = "") {
  if (!currentJob || currentJob.confirming) return;

  currentJob.confirming = true;
  clearScanTimeout();
  setUIState("saving", "uiSaving");

  try {
    const data = await confirmSession(currentJob.sessionId, epc);
    const session = data.session;

    setRFIDInfo(session.confirmed_epc || session.candidate_epc, session.updated_at);
    setUIState("saved", "uiSaved");

    clearCurrentJob();
    resetForNextItem({ clearCheckDate: false });

    setTimeout(() => {
      setUIState("ready", "uiReady");
    }, 2500);
  } catch (err) {
    console.error("Confirm failed:", err);
    currentJob.confirming = false;
    setUIState("error", "labelError");
    if (currentJob && currentJob.printed) startScanTimeout();
  }
}

async function pollStatus() {
  if (pollInFlight) return;
  pollInFlight = true;

  try {
    if (currentJob) {
      const data = await getSession(currentJob.sessionId);
      const session = data.session;

      const shownEpc = session.confirmed_epc || session.candidate_epc || translations[currentLang].noTag;
      setRFIDInfo(shownEpc, session.updated_at || session.printed_at);

      if (session.status === "saved") {
        setUIState("saved", "uiSaved");
        clearCurrentJob();
        resetForNextItem({ clearCheckDate: false });
        setTimeout(() => setUIState("ready", "uiReady"), 2500);
      } else if (session.status === "cancelled") {
        clearCurrentJob();
        setUIState("ready", "uiCancelled");
      } else if (session.status === "expired") {
        setUIState("timeout", "uiTimeout");
      } else if (
        session.status === "epc_captured" &&
        session.candidate_epc &&
        !currentJob.confirming
      ) {
        setUIState("ready", "uiEpcCaptured");
        }
      
    } else {
      await setRFIDInfo(translations[currentLang].noActiveSession, null);
    }
  } catch (err) {
    console.error("Polling error:", err);
  } finally {
    pollInFlight = false;
  }
}

// Logo handling
const logoRadios = document.querySelectorAll('input[name="logoChoice"]');
const logoInput = document.getElementById("logoImage");
const labelLogo = document.getElementById("labelLogo");

logoRadios.forEach(radio => {
  radio.addEventListener("change", e => {
    labelLogo.src = e.target.value;
    labelLogo.style.display = "block";
  });
});

logoInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (file) {
    labelLogo.src = URL.createObjectURL(file);
    labelLogo.style.display = "block";
  } else {
    labelLogo.src = "";
    labelLogo.style.display = "none";
  }
});

// Item image preview
const itemImageInput = document.getElementById("itemImage");
const itemPreview = document.getElementById("itemPreview");

itemImageInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (file) {
    itemPreview.src = URL.createObjectURL(file);
    itemPreview.style.display = "block";
  } else {
    itemPreview.src = "";
    itemPreview.style.display = "none";
  }
});

document.getElementById("cancelJob").addEventListener("click", async () => {
  if (!currentJob) {
    setUIState("ready", "uiReady");
    return;
  }

  try {
    await cancelSession(currentJob.sessionId);
  } catch (err) {
    console.error("Cancel failed:", err);
  }

  clearCurrentJob();
  setUIState("ready", "uiCancelled");
});

const rfidForm = document.getElementById("rfidForm");
console.log("rfidForm found:", !!rfidForm);

rfidForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  console.log("FORM SUBMIT INTERCEPTED");

  if (currentJob) {
    setUIState("error", "uiBusy");
    return;
  }

  try {
    const formValues = collectFormValues();
    const data = await createSession(formValues);
    const session = data.session;

    currentJob = {
      sessionId: session.session_id,
      barcodeNumber: session.barcode_number,
      printed: false,
      confirming: false
    };

    populateLabelPreview(formValues, session.barcode_number);
    setRFIDInfo(session.candidate_epc || translations[currentLang].noTag, session.updated_at);
    setUIState("ready", "uiPrepared");
  } catch (err) {
    console.error("Session start failed:", err);
    setUIState("error", "labelError");
  }
});

document.getElementById("printLabel").addEventListener("click", async () => {
  if (!currentJob) {
    setUIState("error", "uiNeedPrepare");
    return;
  }

  if (currentJob.printed) {
    setUIState("waiting_scan", "uiWaitingScan");
    return;
  }

  const label = document.getElementById("labelPreview").cloneNode(true);
  const printWindow = window.open("", "", "width=400,height=200");

  if (!printWindow) {
    setUIState("error", "labelError");
    return;
  }

printWindow.document.write(`
  <html>
  <head>
    <title>Print Label</title>
    <style>
      @page {
        size: 82mm 38mm;
        margin: 0;
      }

      html, body {
        width: 82mm;
        height: 38mm;
        margin: 0;
        padding: 0;
        overflow: hidden;
      }

      body {
        font-family: "Montserrat", sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .label-preview {
        width: 78mm;
        height: 33mm;
        padding: 1mm;
        margin: 0;
        box-sizing: border-box;
        position: relative;
        background: white;
        color: black;
        display: flex;
        flex-direction: column;
        gap: 0;
        line-height: 1;
        overflow: hidden;
        font-size: 14px;
      }

      .label-preview p {
        margin: 0;
        padding: 0;
        line-height: 1;
        
      }

      .item-name {
        font-weight: bold;
        font-size: 22px;
        margin: 0 0 1mm 0;
        line-height: 1;
        max-width: 58mm;
      }

      img.logo {
        width: 12mm;
        height: 12mm;
        object-fit: contain;
        position: absolute;
        top: 1mm;
        right: 1.5mm;
      }
      
      .barcode-row {
        margin-top: 0.5mm;
        width: fit-content;
      }

      svg#barcodeSVG {
        margin: 0;
        display: block;
        width: auto;
        height: auto;
        max-width: none;
        max-height: none;
      }
    </style>
  </head>
  <body></body>
  </html>
`);

  printWindow.document.body.appendChild(label);
  printWindow.document.close();

  setUIState("printing", "uiPrinting");

  setTimeout(async () => {
    try {
      printWindow.focus();
      printWindow.print();
      printWindow.close();

      await markSessionPrinted(currentJob.sessionId);
      currentJob.printed = true;

      setUIState("waiting_scan", "uiWaitingScan");
      startScanTimeout();
    } catch (err) {
      console.error("Print failed:", err);
      setUIState("error", "labelError");
    }
  }, 300);
});

document.getElementById("downloadLabel").addEventListener("click", () => {
  html2canvas(document.getElementById("labelPreview"), { scale: 3 }).then(canvas => {
    const link = document.createElement("a");
    link.download = "label.png";
    link.href = canvas.toDataURL();
    link.click();
  });
});

document.getElementById("saveToDatabase").addEventListener("click", async () => {
  if (!currentJob) {
    setUIState("error", "uiNeedPrepare");
    return;
  }

  const epc = document.getElementById("latestEPC").innerText;
  if (isPlaceholderEpc(epc)) {
    setUIState("error", "uiNeedEpc");
    return;
  }

  await confirmCurrentSession(epc);
});

setInterval(pollStatus, 1000);
pollStatus();
setUIState("ready", "uiReady");