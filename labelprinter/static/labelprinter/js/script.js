// Start from the value provided by Django (next free barcode in DB),
// or fall back to 1000 if not present.
let serialNumber = window.initialSerialNumber || 1000;

// Tommi added 13.12.2025 for saving label items to database when new tag EPC detected after
// printing. User forgot to save sometimes and numbering goes wrong.
let currentJob = null;          // { barcode, fields..., printedAtISO, prePrintEpc }
let lastRFID = { epc: null, ts: null };


const translations = {
  // English translations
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
    uiPrinting: "Printing…",
    uiWaitingScan: "Printed. Scan the tag at the antenna (waiting for EPC)…",
    uiSaving: "Saving to database…",
    uiSaved: "Saved to database ✅",
    uiTimeout: "Still waiting for EPC. Scan the tag again, or press Cancel job.",
    uiNeedEpc: "No valid EPC yet. Present the tag to the antenna first.",
    uiCancelled: "Job cancelled. Ready to print."
  },
  // Finnish translations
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
    uiPrinting: "Tulostetaan…",
    uiWaitingScan: "Tulostettu. Näytä tarra antennille (odottaa EPC:tä)…",
    uiSaving: "Tallennetaan tietokantaan…",
    uiSaved: "Tallennettu tietokantaan ✅",
    uiTimeout: "Odotetaan yhä EPC:tä. Näytä tarra antennille uudelleen tai paina Peruuta.",
    uiNeedEpc: "Ei kelvollista EPC:tä vielä. Näytä tarra antennille ensin.",
    uiCancelled: "Peruutettu. Valmis tulostamaan."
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

  // Handle the barcode number label/placeholder
  const barcodeLabel = document.querySelector('label[for="barcodeInput"]');
  const barcodeInput = document.getElementById("barcodeInput");
  if (barcodeLabel) barcodeLabel.innerText = translations[lang].barcodeNumber;
  if (barcodeInput) barcodeInput.placeholder = translations[lang].barcodeNumber;

  const printStatus = document.getElementById("printStatus");
  if (printStatus.dataset.status === "printed")
    printStatus.innerText = translations[lang].labelPrinted;
  else if (printStatus.dataset.status === "error")
    printStatus.innerText = translations[lang].labelError;

  //const printStatus = document.getElementById("printStatus"); TÄÄ voi olla ongelma
  if (printStatus && printStatus.dataset.i18nKey && translations[lang][printStatus.dataset.i18nKey]) {
    printStatus.innerText = translations[lang][printStatus.dataset.i18nKey];
  }


  const epcField = document.getElementById("latestEPC");
  if (epcField.innerText === translations[lang === "en" ? "fi" : "en"].noTag)
    epcField.innerText = translations[lang].noTag;
}

const SCAN_TIMEOUT_MS = 60000;  // 60 seconds
let scanTimeoutId = null;

function clearScanTimeout() {
  if (scanTimeoutId) {
    clearTimeout(scanTimeoutId);
    scanTimeoutId = null;
  }
}

function startScanTimeout() {
  clearScanTimeout();
  scanTimeoutId = setTimeout(() => {
    // Only show timeout if we are still waiting for scan
    if (typeof currentJob !== "undefined" && currentJob && !currentJob._savingDone) {
      setUIState("timeout", "uiTimeout");
    }
  }, SCAN_TIMEOUT_MS);
}

function setUIState(state, i18nKey) {
  const statusEl = document.getElementById("printStatus");
  const btnPrint = document.getElementById("printLabel");
  const btnSave  = document.getElementById("saveToDatabase");
  const btnCancel = document.getElementById("cancelJob");

  if (!statusEl) return;

  statusEl.dataset.status = state;

  // Reset classes (keep banner)
  statusEl.classList.remove("success", "error", "warning", "info");

  // Default banner color by state
  if (state === "saved") statusEl.classList.add("success");
  else if (state === "timeout") statusEl.classList.add("warning");
  else if (state === "error") statusEl.classList.add("error");
  else statusEl.classList.add("info");

  // Text (translated)
  if (i18nKey && translations[currentLang] && translations[currentLang][i18nKey]) {
    statusEl.innerText = translations[currentLang][i18nKey];
    statusEl.dataset.i18nKey = i18nKey;
  } else {
    statusEl.dataset.i18nKey = "";
  }

  // Button enable/disable rules (safe defaults)
  const disablePrint = (state === "printing" || state === "waiting_scan" || state === "saving" || state === "timeout");
  const disableSave  = (state === "printing" || state === "saving");

  if (btnPrint) btnPrint.disabled = disablePrint;
  if (btnSave)  btnSave.disabled  = disableSave;

  // Cancel button visible only when a job exists and we’re waiting/timed out
  const showCancel = (typeof currentJob !== "undefined" && currentJob) && (state === "waiting_scan" || state === "timeout" || state === "error");
  if (btnCancel) {
    btnCancel.style.display = showCancel ? "inline-block" : "none";
    btnCancel.disabled = (state === "saving" || state === "printing");
  }
}


languageSelect.addEventListener("change", () => {
  currentLang = languageSelect.value;
  applyTranslations(currentLang);
});
applyTranslations(currentLang);

// Logo handling
const logoRadios = document.querySelectorAll('input[name="logoChoice"]');
const logoInput = document.getElementById("logoImage");
const labelLogo = document.getElementById("labelLogo");

logoRadios.forEach(radio => {
  radio.addEventListener('change', e => {
    labelLogo.src = e.target.value;
    labelLogo.style.display = 'block';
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

document.getElementById("cancelJob")?.addEventListener("click", () => {
  clearScanTimeout();
  if (typeof currentJob !== "undefined") currentJob = null;
  setUIState("ready", "uiCancelled");
});


// Form submission for printing
document.getElementById("rfidForm").addEventListener("submit", e => {
  e.preventDefault();

  const itemName = document.getElementById("itemName").value;
  const project = document.getElementById("project").value;
  const responsible = document.getElementById("responsible").value;
  const organization = document.getElementById("organization").value;
  const storage = document.getElementById("storage").value;
  const checkbyDate = document.getElementById("checkbyDate").value;
  const barcodeInput = document.getElementById("barcodeInput");

  const today = new Date();
  const formattedPrintedDate = today.toLocaleDateString(currentLang === "fi" ? "fi-FI" : "en-GB");

  document.getElementById("lblItemName").innerText = itemName;
  document.getElementById("lblProject").innerText = project;
  document.getElementById("lblResponsible").innerText = responsible;
  document.getElementById("lblOrganization").innerText = organization;
  document.getElementById("lblStorage").innerText = storage;

  const checkby = new Date(checkbyDate);
  const formattedCheckbyDate = checkbyDate ? checkby.toLocaleDateString(currentLang === "fi" ? "fi-FI" : "en-GB") : "—";
  document.getElementById("lblCheckby").innerText = formattedCheckbyDate;
  document.getElementById("lblPrinted").innerText = formattedPrintedDate;

  JsBarcode("#barcodeSVG", serialNumber.toString(), {
    format: "CODE128",
    width: 1.1,
    height: 18,
    displayValue: false,
    background: "none",
    margin: 0
  });

  const barcodeSVG = document.querySelector("#barcodeSVG");
  barcodeSVG.removeAttribute("viewBox");
  barcodeSVG.setAttribute("width", "40mm");
  barcodeSVG.setAttribute("height", "6mm");
  barcodeSVG.setAttribute("data-barcode", serialNumber);
  barcodeSVG.style.width = "40mm";
  barcodeSVG.style.height = "6mm";
  barcodeInput.value = serialNumber;
  serialNumber++; // Increment serial number for the next item
});

// 13.12.2025 -> Tommi handler
function isPlaceholderEpc(epc) {
  if (!epc) return true;
  const bad = [
    translations.en.noTag, translations.fi.noTag,
    translations.en.connectionError, translations.fi.connectionError,
    "No tag detected", "Connection error",
    "Ei tunnistetta", "Yhteysvirhe",
    "UNKNOWN_EPC"
  ];
  return bad.includes(epc);
}

async function saveJobToDatabase(job) {
  const formData = new FormData();
  formData.append("epc", job.epc);
  formData.append("barcode", job.barcode || "N/A");
  formData.append("item_name", job.itemName || "");
  formData.append("project_name", job.projectName || "");
  formData.append("responsible", job.responsiblePerson || "");
  formData.append("organization", job.organization || "");
  formData.append("storage_location", job.storageLocation || "");
  formData.append("checkby_date", job.checkbyDate || "");
  if (job.itemImageFilename) formData.append("image_filename", job.itemImageFilename);

  const res = await fetch("http://10.80.26.210:5000/rfid/save/", {
    method: "POST",
    body: formData
  });

  const data = await res.json();
  if (!res.ok || data.status !== "success") {
    throw new Error(data.message || "Save failed");
  }
  return data;
}

function resetForNextItem({ clearCheckDate = false } = {}) {
  // Clear item name
  const itemNameEl = document.getElementById("itemName");
  if (itemNameEl) itemNameEl.value = "";

  // Optional: clear check-by date (disabled by default)
  if (clearCheckDate) {
    const checkEl = document.getElementById("checkbyDate");
    if (checkEl) checkEl.value = "";
  }

  // Clear image file input
  const fileEl = document.getElementById("itemImage");
  if (fileEl) fileEl.value = "";

  // Clear image preview (IF your UI uses it)
  const previewEl = document.getElementById("itemPreview");
  if (previewEl) {
    previewEl.src = "";
    previewEl.style.display = "none";
  }

  // NOTE: We intentionally do NOT clear:
  // project, responsible, organization, storageLocation, barcode, etc.
  // Those are your “same series” fields.
}

/* // Print
document.getElementById("printLabel").addEventListener("click", () => {
  const label = document.getElementById("labelPreview").cloneNode(true);
  const printWindow = window.open('', '', 'width=400,height=200');

  printWindow.document.write(`
    <html>
    <head>
      <title>Print Label</title>
      <style>
        @media print { body { margin: 0; } }
        body { font-family: "Montserrat", sans-serif; margin:0; padding:0; }
        .label-preview { width: 78mm; height: 33mm; padding: 1mm; font-size: 14px; color: black; display:flex; flex-direction:column; gap:0mm; line-height:1; background:white; position:relative; }
        .label-preview p { margin:0; padding:0; line-height:1; }
        .item-name { font-weight:bold; font-size:22px; margin:0 0 2mm 0; line-height:1; }
        img.logo { width:14mm; height:14mm; object-fit:contain; position:absolute; top:1mm; right:2mm; }
        svg#barcodeSVG { width:40mm; height:6mm; margin:0; display:block; }
      </style>
    </head>
    <body></body>
    </html>
  `);

  printWindow.document.body.appendChild(label);
  printWindow.document.close();

  //const printStatusEl = document.getElementById("printStatus");

  // 13.12.2025 -> Tommis handler
  const prePrintEpc = document.getElementById("latestEPC").innerText;
  const barcode = document.querySelector("#barcodeSVG").getAttribute("data-barcode") || document.getElementById("barcodeInput").value;

  currentJob = {
    barcode: barcode,
    prePrintEpc: prePrintEpc,
    printedAtISO: new Date().toISOString(),
    epc: null,
    itemName: document.getElementById("itemName").value,
    projectName: document.getElementById("project").value,
    responsiblePerson: document.getElementById("responsible").value,
    organization: document.getElementById("organization").value,
    storageLocation: document.getElementById("storage").value,
    checkbyDate: document.getElementById("checkbyDate").value,
    itemImageFilename: (document.getElementById("itemImage").files[0]?.name) || null
  };

  // UI nudge
  const printStatusEl = document.getElementById("printStatus");
  printStatusEl.classList.remove("success", "error");
  printStatusEl.innerText = currentLang === "fi"
    ? "Tulostettu. Näytä tarra antennille (odottaa EPC:tä)…"
    : "Printed. Now scan the tag at the antenna (waiting for EPC)…";


  setTimeout(() => {
    printWindow.focus();
    printWindow.print();
    printWindow.close();
    printStatusEl.innerText = translations[currentLang].labelPrinted;
    printStatusEl.classList.remove("error");
    printStatusEl.classList.add("success");
    printStatusEl.dataset.status = "printed";
  }, 500);
}); */

// Print
/* document.getElementById("printLabel").addEventListener("click", () => {
  const printStatusEl = document.getElementById("printStatus");

  // Prevent starting a new print while previous job is waiting for scan/save
  if (typeof currentJob !== "undefined" && currentJob) {
    if (printStatusEl) {
      printStatusEl.classList.remove("success", "error");
      printStatusEl.innerText = currentLang === "fi"
        ? "Edellinen tuloste odottaa vielä EPC-lukua. Näytä tarra antennille."
        : "Previous print is still waiting for an EPC scan. Present the tag to the antenna.";
      printStatusEl.dataset.status = "waiting_scan";
    }
    return;
  }

  const label = document.getElementById("labelPreview").cloneNode(true);
  const printWindow = window.open("", "", "width=400,height=200");

  if (!printWindow) {
    if (printStatusEl) {
      printStatusEl.classList.remove("success");
      printStatusEl.classList.add("error");
      printStatusEl.innerText = currentLang === "fi"
        ? "Pop-up estetty. Salli ponnahdusikkunat tulostusta varten."
        : "Pop-up blocked. Allow pop-ups to print.";
      printStatusEl.dataset.status = "error";
    }
    return;
  }

  printWindow.document.write(`
    <html>
    <head>
      <title>Print Label</title>
      <style>
        @media print { body { margin: 0; } }
        body { font-family: "Montserrat", sans-serif; margin:0; padding:0; }
        .label-preview { width: 78mm; height: 33mm; padding: 1mm; font-size: 14px; color: black; display:flex; flex-direction:column; gap:0mm; line-height:1; background:white; position:relative; }
        .label-preview p { margin:0; padding:0; line-height:1; }
        .item-name { font-weight:bold; font-size:22px; margin:0 0 2mm 0; line-height:1; }
        img.logo { width:14mm; height:14mm; object-fit:contain; position:absolute; top:1mm; right:2mm; }
        svg#barcodeSVG { width:40mm; height:6mm; margin:0; display:block; }
      </style>
    </head>
    <body></body>
    </html>
  `);

  printWindow.document.body.appendChild(label);
  printWindow.document.close();

  // Capture "before print" EPC + barcode
  const prePrintEpc = document.getElementById("latestEPC").innerText;
  const barcode =
    document.querySelector("#barcodeSVG")?.getAttribute("data-barcode") ||
    document.getElementById("barcodeInput")?.value ||
    "";

  // Create the job NOW; printedAtISO updated right after actual print() below
  currentJob = {
    barcode: barcode,
    prePrintEpc: prePrintEpc,
    printedAtISO: new Date().toISOString(),
    epc: null,
    _savingDone: false,

    itemName: document.getElementById("itemName").value,
    projectName: document.getElementById("project").value,
    responsiblePerson: document.getElementById("responsible").value,
    organization: document.getElementById("organization").value,
    storageLocation: document.getElementById("storage").value,
    checkbyDate: document.getElementById("checkbyDate").value,
    itemImageFilename: (document.getElementById("itemImage").files[0]?.name) || null
  };

  // UI: show printing state
  if (printStatusEl) {
    printStatusEl.classList.remove("success", "error");
    printStatusEl.innerText = currentLang === "fi"
      ? "Tulostetaan…"
      : "Printing…";
    printStatusEl.dataset.status = "printing";
  }

  setTimeout(() => {
    try {
      printWindow.focus();
      printWindow.print();
      printWindow.close();

      // More accurate print timestamp for comparing reader timestamps
      if (currentJob) currentJob.printedAtISO = new Date().toISOString();

      // UI: DO NOT mark success yet — we still need the EPC scan
      if (printStatusEl) {
        printStatusEl.classList.remove("success", "error");
        printStatusEl.innerText = currentLang === "fi"
          ? "Tulostettu. Näytä tarra antennille (odottaa EPC:tä)…"
          : "Printed. Now scan the tag at the antenna (waiting for EPC)…";
        printStatusEl.dataset.status = "waiting_scan";
      }
    } catch (e) {
      console.error("Print failed:", e);

      // If printing fails, cancel the job so user can retry
      currentJob = null;

      if (printStatusEl) {
        printStatusEl.classList.remove("success");
        printStatusEl.classList.add("error");
        printStatusEl.innerText = currentLang === "fi"
          ? "Tulostus epäonnistui."
          : "Printing failed.";
        printStatusEl.dataset.status = "error";
      }
    }
  }, 300);
}); */

// Print
document.getElementById("printLabel").addEventListener("click", () => {
  // Prevent starting a new print while previous job is waiting for scan/save
  if (typeof currentJob !== "undefined" && currentJob) {
    setUIState("waiting_scan", "uiWaitingScan");
    return;
  }

  const label = document.getElementById("labelPreview").cloneNode(true);
  const printWindow = window.open("", "", "width=400,height=200");

  if (!printWindow) {
    setUIState("error", "labelError"); // or create a dedicated popup-blocked message if you want
    return;
  }

  printWindow.document.write(`
    <html>
    <head>
      <title>Print Label</title>
      <style>
        @page { size: 82mm 38mm; margin: 0; }
        html, body { width: 82mm; height: 38mm; margin: 0; padding: 0; }
        body { font-family: "Montserrat", sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

        .label-preview {
          width: 78mm;
          height: 36mm;
          padding: 0.5mm;
          margin: 0;
          position: fixed;
          top: 0;
          left: 0;
          font-size: 14px;
          color: black;
          display: flex;
          flex-direction: column;
          gap: 0mm;
          line-height: 1;
          background: white;
        }

        .label-preview p { margin:0; padding:0; line-height:1; }
        .item-name { font-weight:bold; font-size:22px; margin:0 0 2mm 0; line-height:1; }
        img.logo { width:14mm; height:14mm; object-fit:contain; position:absolute; top:1mm; right:1mm; }
        svg#barcodeSVG { width:50mm; height:8mm; margin:0; display:block; }
      </style>

    </head>
    <body></body>
    </html>
  `);

/*   <style>
        @media print { body { margin: 0; } }
        body { font-family: "Montserrat", sans-serif; margin:0; padding:0; }
        .label-preview { width: 78mm; height: 33mm; padding: 1mm; font-size: 14px; color: black; display:flex; flex-direction:column; gap:0mm; line-height:1; background:white; position:relative; }
        .label-preview p { margin:0; padding:0; line-height:1; }
        .item-name { font-weight:bold; font-size:22px; margin:0 0 2mm 0; line-height:1; }
        img.logo { width:14mm; height:14mm; object-fit:contain; position:absolute; top:1mm; right:2mm; }
        svg#barcodeSVG { width:40mm; height:6mm; margin:0; display:block; }
      </style> */

  printWindow.document.body.appendChild(label);
  printWindow.document.close();

  // Capture "before print" EPC + barcode
  const prePrintEpc = document.getElementById("latestEPC").innerText;
  const barcode =
    document.querySelector("#barcodeSVG")?.getAttribute("data-barcode") ||
    document.getElementById("barcodeInput")?.value ||
    "";

  // Create the job now
  currentJob = {
    barcode: barcode,
    prePrintEpc: prePrintEpc,
    printedAtISO: new Date().toISOString(),
    epc: null,
    _savingDone: false,

    itemName: document.getElementById("itemName").value,
    projectName: document.getElementById("project").value,
    responsiblePerson: document.getElementById("responsible").value,
    organization: document.getElementById("organization").value,
    storageLocation: document.getElementById("storage").value,
    checkbyDate: document.getElementById("checkbyDate").value,
    itemImageFilename: (document.getElementById("itemImage").files[0]?.name) || null
  };

  // ✅ NEW: banner/state (instead of direct printStatusEl edits)
  setUIState("printing", "uiPrinting");

  setTimeout(() => {
    try {
      printWindow.focus();
      printWindow.print();
      printWindow.close();

      // Update printed timestamp for the scan-time comparison
      if (currentJob) currentJob.printedAtISO = new Date().toISOString();

      // ✅ NEW: switch to "waiting for scan" + start timeout
      setUIState("waiting_scan", "uiWaitingScan");
      startScanTimeout();
    } catch (e) {
      console.error("Print failed:", e);

      // Cancel job so user can try again
      currentJob = null;
      clearScanTimeout();

      // ✅ NEW: error state
      setUIState("error", "labelError");
    }
  }, 300);
});


// Download label
document.getElementById("downloadLabel").addEventListener("click", () => {
  html2canvas(document.getElementById("labelPreview"), { scale: 3 }).then(canvas => {
    const link = document.createElement('a');
    link.download = 'label.png';
    link.href = canvas.toDataURL();
    link.click();
  });
});

// Save to database 
/* document.getElementById("saveToDatabase").addEventListener("click", () => {
  const epc = document.getElementById("latestEPC").innerText;
  const barcode = document.querySelector("#barcodeSVG").getAttribute("data-barcode") || "N/A";
  const itemName = document.getElementById("itemName").value;
  const projectName = document.getElementById("project").value;
  const responsiblePerson = document.getElementById("responsible").value;
  const organization = document.getElementById("organization").value;
  const storageLocation = document.getElementById("storage").value;
  const checkbyDate = document.getElementById("checkbyDate").value;
  const itemImageFile = document.getElementById("itemImage").files[0];

  // Construct FormData for the POST request to the API
  const formData = new FormData();
  formData.append("epc", epc);
  formData.append("barcode", barcode);
  formData.append("item_name", itemName);
  formData.append("project_name", projectName);
  formData.append("responsible", responsiblePerson);
  formData.append("organization", organization);
  formData.append("storage_location", storageLocation);
  formData.append("checkby_date", checkbyDate);
  if (itemImageFile) formData.append("image_filename", itemImageFile.name);

  // Send data to the backend API endpoint
  fetch("http://10.80.26.210:5000/rfid/save/", {
    method: "POST",
    body: formData
  })
  .then(res => res.json())
  .then(data => {
    // Provide success/failure feedback using alerts.
    if (data.status === "success") {
      alert(currentLang === "fi" ? "Tallennettu tietokantaan!" : "Saved to database!");
    } else {
      alert(currentLang === "fi" ? "Tallennus epäonnistui!" : "Failed to save: " + (data.message || "Unknown error"));
    }
  })
  .catch(err => {
    console.error("Error:", err);
    alert(currentLang === "fi" ? "Virhe tallennuksessa!" : "Error saving data!");
  });
}); */

/* document.getElementById("saveToDatabase").addEventListener("click", async () => {
  const printStatusEl = document.getElementById("printStatus");

  // If we have an active print job, save THAT (prevents barcode/fields mismatch)
  let job = (typeof currentJob !== "undefined" && currentJob) ? { ...currentJob } : null;

  // Otherwise, build a one-off job from current UI state
  if (!job) {
    const epcNow = document.getElementById("latestEPC").innerText;

    job = {
      epc: epcNow,
      barcode: document.querySelector("#barcodeSVG")?.getAttribute("data-barcode") || "N/A",
      itemName: document.getElementById("itemName").value,
      projectName: document.getElementById("project").value,
      responsiblePerson: document.getElementById("responsible").value,
      organization: document.getElementById("organization").value,
      storageLocation: document.getElementById("storage").value,
      checkbyDate: document.getElementById("checkbyDate").value,
      itemImageFilename: (document.getElementById("itemImage").files[0]?.name) || null
    };
  } else {
    // For a print job, EPC may not be set yet — use current screen EPC
    if (!job.epc) job.epc = document.getElementById("latestEPC").innerText;
  }

  // Validate EPC
  if (isPlaceholderEpc(job.epc)) {
    const msg = currentLang === "fi"
      ? "Ei kelvollista EPC:tä. Näytä tarra antennille ensin."
      : "No valid EPC yet. Present the tag to the antenna first.";

    if (printStatusEl) {
      printStatusEl.classList.remove("success");
      printStatusEl.classList.add("error");
      printStatusEl.innerText = msg;
      printStatusEl.dataset.status = "error";
    } else {
      alert(msg);
    }
    return;
  }

  // UI feedback
  if (printStatusEl) {
    printStatusEl.classList.remove("success", "error");
    printStatusEl.innerText = currentLang === "fi" ? "Tallennetaan…" : "Saving…";
    printStatusEl.dataset.status = "saving";
  }

  try {
    await saveJobToDatabase(job);

    if (printStatusEl) {
      printStatusEl.classList.remove("error");
      printStatusEl.classList.add("success");
      printStatusEl.innerText = currentLang === "fi"
        ? "Tallennettu tietokantaan ✅"
        : "Saved to database ✅";
      printStatusEl.dataset.status = "saved";
    } else {
      alert(currentLang === "fi" ? "Tallennettu tietokantaan!" : "Saved to database!");
    }

    // If we saved a currentJob manually, clear it so user can print next label
    if (typeof currentJob !== "undefined" && currentJob) {
      currentJob = null;
    }

    // Optional: clear only per-item fields
    if (typeof resetForNextItem === "function") {
      resetForNextItem({ clearCheckDate: false });

    }

  } catch (err) {
    console.error("Error saving:", err);

    const msg = currentLang === "fi"
      ? `Tallennus epäonnistui: ${err.message}`
      : `Save failed: ${err.message}`;

    if (printStatusEl) {
      printStatusEl.classList.remove("success");
      printStatusEl.classList.add("error");
      printStatusEl.innerText = msg;
      printStatusEl.dataset.status = "error";
    } else {
      alert(msg);
    }
  }
}); */

document.getElementById("saveToDatabase").addEventListener("click", async () => {
  // If we have an active print job, save THAT (prevents barcode/fields mismatch)
  let job = (typeof currentJob !== "undefined" && currentJob) ? { ...currentJob } : null;

  // Otherwise, build a one-off job from current UI state
  if (!job) {
    const epcNow = document.getElementById("latestEPC").innerText;

    job = {
      epc: epcNow,
      barcode: document.querySelector("#barcodeSVG")?.getAttribute("data-barcode") || "N/A",
      itemName: document.getElementById("itemName").value,
      projectName: document.getElementById("project").value,
      responsiblePerson: document.getElementById("responsible").value,
      organization: document.getElementById("organization").value,
      storageLocation: document.getElementById("storage").value,
      checkbyDate: document.getElementById("checkbyDate").value,
      itemImageFilename: (document.getElementById("itemImage").files[0]?.name) || null
    };
  } else {
    // For a print job, EPC may not be set yet — use current screen EPC
    if (!job.epc) job.epc = document.getElementById("latestEPC").innerText;
  }

  // Validate EPC
  if (isPlaceholderEpc(job.epc)) {
    // Banner/state-based message (no manual class edits)
    setUIState("error", "uiNeedEpc");
    return;
  }

  // UI feedback: saving
  clearScanTimeout();
  setUIState("saving", "uiSaving");

  try {
    await saveJobToDatabase(job);

    // Success banner
    setUIState("saved", "uiSaved");

    // If we saved a currentJob manually, clear it so user can print next label
    if (typeof currentJob !== "undefined" && currentJob) {
      currentJob = null;
    }

    // Clear only per-item fields (name + image; keep batch fields)
    if (typeof resetForNextItem === "function") {
      resetForNextItem({ clearCheckDate: false });
    }

    // Return to ready after a short pause (nice UX)
    setTimeout(() => setUIState("ready", "uiReady"), 2500);

  } catch (err) {
    console.error("Error saving:", err);

    // Show error in banner. Keep job so user can retry.
    setUIState("error", "labelError");

    // If we were in the middle of a print job, keep nudging with timeout behavior
    if (typeof currentJob !== "undefined" && currentJob) {
      startScanTimeout();
    }
  }
});


// 13.12.2025 -> Tommis save to database when new EPC detected.
/* async function saveJobToDatabase(job) {
  const formData = new FormData();
  formData.append("epc", job.epc);
  formData.append("barcode", job.barcode);
  formData.append("item_name", job.itemName);
  formData.append("project_name", job.projectName);
  formData.append("responsible", job.responsiblePerson);
  formData.append("organization", job.organization);
  formData.append("storage_location", job.storageLocation);
  formData.append("checkby_date", job.checkbyDate || "");

  if (job.itemImageFilename) formData.append("image_filename", job.itemImageFilename);

  const res = await fetch("http://10.80.26.210:5000/rfid/save/", {
    method: "POST",
    body: formData
  });

  const data = await res.json();
  if (data.status !== "success") {
    throw new Error(data.message || "Save failed");
  }
  return data;
} */


// Update RFID display — pick the newest tag by timestamp
/* async function updateRFIDDisplay() {
  try {
    const response = await fetch("http://10.80.26.210:5000/rfid/read/");
    if (!response.ok) throw new Error("Network error");

    const data = await response.json();

    if (!data || typeof data !== "object" || Object.keys(data).length === 0) {
      document.getElementById("latestEPC").innerText = translations[currentLang].noTag;
      document.getElementById("lastUpdated").innerText = "—";
      return;
    }

    // Filter and sort tags by latest timestamp to find the most recently read tag
    const entries = Object.entries(data).filter(([_, v]) => v && v.latest_timestamp);
    entries.sort((a, b) => new Date(a[1].latest_timestamp) - new Date(b[1].latest_timestamp));
    const [latestEPC, latestInfo] = entries.length ? entries[entries.length - 1] : [null, null];

    const epcField = document.getElementById("latestEPC");
    const timeField = document.getElementById("lastUpdated");

    if (latestEPC && latestInfo) {
      epcField.innerText = latestEPC;
      const ts = new Date(latestInfo.latest_timestamp);
      timeField.innerText = currentLang === "fi"
        ? ts.toLocaleDateString("fi-FI") + " klo " + ts.toLocaleTimeString("fi-FI")
        : ts.toLocaleDateString("en-GB") + " " + ts.toLocaleTimeString("en-GB");
    } else {
      epcField.innerText = translations[currentLang].noTag;
      timeField.innerText = "—";
    }
  } catch (err) {
    console.error("RFID fetch error:", err);
    document.getElementById("latestEPC").innerText = translations[currentLang].connectionError;
    document.getElementById("lastUpdated").innerText = "—";
  }
} */

// Update RFID display — pick the newest tag by timestamp + auto-save after print
async function updateRFIDDisplay() {
  try {
    const response = await fetch("http://10.80.26.210:5000/rfid/read/");
    if (!response.ok) throw new Error("Network error");

    const data = await response.json();

    const epcField = document.getElementById("latestEPC");
    const timeField = document.getElementById("lastUpdated");

    // Helper: detect placeholder values shown when no real tag is present
    const isPlaceholderEpc = (epc) => {
      if (!epc) return true;
      const bad = [
        translations.en.noTag, translations.fi.noTag,
        translations.en.connectionError, translations.fi.connectionError,
        "No tag detected", "Connection error",
        "Ei tunnistetta", "Yhteysvirhe",
        "UNKNOWN_EPC"
      ];
      return bad.includes(epc);
    };

    if (!data || typeof data !== "object" || Object.keys(data).length === 0) {
      epcField.innerText = translations[currentLang].noTag;
      timeField.innerText = "—";
      return;
    }

    // Filter and sort tags by latest timestamp to find the most recently read tag
    const entries = Object.entries(data).filter(([_, v]) => v && v.latest_timestamp);
    entries.sort((a, b) => new Date(a[1].latest_timestamp) - new Date(b[1].latest_timestamp));
    const [latestEPC, latestInfo] = entries.length ? entries[entries.length - 1] : [null, null];

    if (latestEPC && latestInfo) {
      epcField.innerText = latestEPC;

      const tsDate = new Date(latestInfo.latest_timestamp);
      timeField.innerText = currentLang === "fi"
        ? tsDate.toLocaleDateString("fi-FI") + " klo " + tsDate.toLocaleTimeString("fi-FI")
        : tsDate.toLocaleDateString("en-GB") + " " + tsDate.toLocaleTimeString("en-GB");

      // Optional tracking (only if you created lastRFID)
      if (typeof lastRFID !== "undefined") {
        lastRFID.epc = latestEPC;
        lastRFID.ts = latestInfo.latest_timestamp;
      }

      // =========================
      // AUTO-SAVE AFTER PRINT
      // =========================
      // This only runs if you created `currentJob` when printing
      if (typeof currentJob !== "undefined" && currentJob) {
        const printStatusEl = document.getElementById("printStatus");

        const printedAt = new Date(currentJob.printedAtISO);

        const isAfterPrint = tsDate > printedAt;
        const isNewEpc = latestEPC !== currentJob.prePrintEpc;

        // Only save once, only for a real EPC, only after printing
        if (!isPlaceholderEpc(latestEPC) && isAfterPrint && isNewEpc && !currentJob._savingDone) {
          currentJob._savingDone = true;   // prevents repeat saves while polling
          currentJob.epc = latestEPC;

          if (printStatusEl) {
            printStatusEl.classList.remove("error", "success");
            printStatusEl.innerText = currentLang === "fi"
              ? "Uusi EPC havaittu — tallennetaan…"
              : "New EPC detected — saving…";
          }

          try {
            clearScanTimeout();
            setUIState("saving", "uiSaving");

            // You must implement this helper (I gave it earlier)
            await saveJobToDatabase(currentJob);

            if (printStatusEl) {
              /* printStatusEl.classList.remove("error");
              printStatusEl.classList.add("success");
              printStatusEl.innerText = currentLang === "fi"
                ? "Tallennettu tietokantaan ✅"
                : "Saved to database ✅"; */
              setUIState("saved", "uiSaved");
              currentJob = null;
              resetForNextItem({ clearCheckDate: false });
              setTimeout(() => setUIState("ready", "uiReady"), 2500);

            }

            currentJob = null;

            // Optional: clear only per-item fields
            if (typeof resetForNextItem === "function") {
              resetForNextItem({ clearCheckDate: false });

            }
          } catch (e) {
            console.error("Auto-save failed:", e);

            if (printStatusEl) {
              /* printStatusEl.classList.remove("success");
              printStatusEl.classList.add("error");
              printStatusEl.innerText = currentLang === "fi"
                ? "Automaattinen tallennus epäonnistui! Paina 'Tallenna tietokantaan'."
                : "Auto-save failed! Click 'Save to Database'."; */
              setUIState("error", "labelError");
              startScanTimeout(); // optional: keep nudging user to scan again

            }

            // Keep currentJob so manual Save-to-Database can still be used
          }
        }
      }
      // =========================

    } else {
      epcField.innerText = translations[currentLang].noTag;
      timeField.innerText = "—";
    }
  } catch (err) {
    console.error("RFID fetch error:", err);
    document.getElementById("latestEPC").innerText = translations[currentLang].connectionError;
    document.getElementById("lastUpdated").innerText = "—";
  }
}


setInterval(updateRFIDDisplay, 1000);
updateRFIDDisplay();
setUIState("ready", "uiReady");

