export type Language = "en" | "fi";

export const translations = {
  en: {
    appTitle: "Tag information",
    prepareLabel: "Submit",
    printLabel: "Print Label",
    downloadLabel: "Download Label",
    saveToDatabase: "Save to Database",
    cancelJob: "Cancel Job",
    reset: "Reset",

    printedTagDetails: "Printed tag details",
    printedTagDetailsHelp: "These fields appear on the physical printed label.",
    databaseDetails: "Database details",
    databaseDetailsHelp: "Saved in the system for traceability and RFID tracking.",
    notPrintedOnTag: "Not printed on the tag",

    rfidTagInfo: "RFID Tag Info",
    epc: "EPC",
    barcodeNumber: "Barcode number",
    printedBy: "Printed by",
    secondResponsiblePerson: "Second responsible person",
    lastUpdated: "Last updated",

    ready: "Ready to print.",
    prepared: "Label prepared. You can print now.",
    printing: "Printing…",
    waitingScan: "Printed. Scan the tag at the antenna (waiting for EPC)…",
    epcCaptured: "EPC captured. Click Save to Database.",
    saving: "Saving to database…",
    saved: "Saved to database ✅",
    timeout: "Still waiting for EPC. Scan the tag again, or cancel the job.",
    error: "Something went wrong.",

    printingPurpose: "Printing purpose",
    generalOrganizing: "General organizing",
    generalOrganizingDesc: "For shelves, loose items, boxes, and general storage.",
    project: "Project",
    projectDesc: "For project boxes, grouped materials, and kits.",

    livePrintedTagPreview: "Live printed tag preview",

    name: "Name",
    person: "Person",
    storage: "Storage",
    datePrinted: "Date printed",
    checkBy: "Check-by",

    language: "Language",
    english: "English",
    finnish: "Suomi",
    fieldName: "Name",
    fieldNamePlaceholderGeneral: "Example: Erikoisteipit",
    fieldNameHelperGeneral: "Describe what is in the box or item as clearly as possible.",
    fieldProjectName: "Project name",
    fieldProjectNamePlaceholder: "Example: RoboArm V2",
    fieldProjectNameHelper: "Use the project name that the team will immediately recognize.",

    fieldResponsiblePerson: "Responsible person",
    fieldResponsiblePersonPlaceholder: "Who is responsible for this box/item?",
    fieldResponsiblePersonHelper: "This person is responsible for the item and its check-by date.",

    fieldProjectResponsiblePerson: "Project responsible person",
    fieldProjectResponsiblePersonPlaceholder: "Who is doing the project?",
    fieldProjectResponsiblePersonHelper: "Main person responsible for the project items.",

    fieldStorageLocation: "Storage location",
    fieldStorageLocationHelper: "Choose where the item is stored. Select Other if the location is not listed.",
    fieldOtherStorageLocation: "Other storage location",
    fieldOtherStorageLocationPlaceholder: "Enter storage location manually",
    fieldOtherStorageLocationHelper: "Fill this only if you selected Other.",

    fieldPrintedDate: "Printed date",
    fieldPrintedDateHelper: "Auto-filled with today's date.",
    fieldCheckByDate: "Check-by date",
    fieldCheckByDateHelper: "Set the date when this item should be checked again.",

    fieldOrganizationLogo: "Organization logo",
    fieldOrganizationLogoHelper: "Default logo is preselected.",

    fieldPrintedBy: "Printed by",
    fieldPrintedByPlaceholder: "Who printed this label?",
    fieldPrintedByHelper: "Saved in the database only. Not printed on the tag.",

    fieldSecondResponsiblePerson: "Second responsible person",
    fieldSecondResponsiblePersonPlaceholder: "Example: Backup responsible person",
    fieldSecondResponsiblePersonHelper: "Optional. Saved in the database only. Not printed on the tag.",

    fieldProjectSecondResponsiblePerson: "Lab engineer / second responsible person",
    fieldProjectSecondResponsiblePersonPlaceholder: "Example: Lab engineer name",

    fieldDescription: "Description",
    fieldDescriptionPlaceholder: "Write a short description of contents, purpose, serial numbers, origin, or project details.",
    fieldDescriptionHelper: "Optional. Saved in the database only. Not printed on the tag.",

    fieldEpc: "EPC",
    fieldEpcPlaceholder: "Read from RFID tag",
    fieldEpcHelper: "Read automatically from the RFID tag.",

    fieldBarcodeNumber: "Barcode number",
    fieldBarcodeNumberPlaceholder: "Generated automatically by the system",
    fieldBarcodeNumberHelper: "Generated automatically from the backend when the print job starts.",

    fieldLastUpdated: "Last updated",
    fieldLastUpdatedHelper: "Auto-filled by the system.",

    selectPrefix: "Select",
    storageOther: "Other",
    storageLabShelfA: "Lab Shelf A",
    storageLabShelfB: "Lab Shelf B",
    storageLabShelfC: "Lab Shelf C",
    storageProjectRackA: "Project Rack A",
    storageProjectRackB: "Project Rack B",
    storageStorageRoom: "Storage Room",
    storageOffice: "Office",

    logoRoboAI: "RoboAI",
    logoEU: "EU",
    logoSAMK: "SAMK",
    logoCustom: "Custom",

    errorRequiredSuffix: "is required.",
    errorStorageOtherRequired: "Please enter the manual storage location.",
    confirmPrinted: "Confirm Printed",
    printConfirmation: "If the label printed successfully, click Confirm Printed. Otherwise, cancel the job.",
  },

  fi: {
    appTitle: "Tarran tiedot",
    prepareLabel: "Lähetä",
    printLabel: "Tulosta tarra",
    downloadLabel: "Lataa tarra",
    saveToDatabase: "Tallenna tietokantaan",
    cancelJob: "Peruuta työ",
    reset: "Tyhjennä",

    printedTagDetails: "Tulostettavan tarran tiedot",
    printedTagDetailsHelp: "Nämä kentät näkyvät fyysisessä tulostetussa tarrassa.",
    databaseDetails: "Tietokannan tiedot",
    databaseDetailsHelp: "Tallennetaan järjestelmään jäljitettävyyttä ja RFID-seurantaa varten.",
    notPrintedOnTag: "Ei tulosteta tarraan",

    rfidTagInfo: "RFID-tagin tiedot",
    epc: "EPC",
    barcodeNumber: "Viivakoodinumero",
    printedBy: "Tulostanut",
    secondResponsiblePerson: "Toinen vastuuhenkilö",
    lastUpdated: "Viimeksi päivitetty",

    ready: "Valmis tulostamaan.",
    prepared: "Tarra valmisteltu. Voit tulostaa nyt.",
    printing: "Tulostetaan…",
    waitingScan: "Tulostettu. Skannaa tagi antennilla (odottaa EPC:tä)…",
    epcCaptured: "EPC luettu. Paina Tallenna tietokantaan.",
    saving: "Tallennetaan tietokantaan…",
    saved: "Tallennettu tietokantaan ✅",
    timeout: "Odotetaan yhä EPC:tä. Skannaa tagi uudelleen tai peruuta työ.",
    error: "Jokin meni pieleen.",

    printingPurpose: "Tulostuksen tarkoitus",
    generalOrganizing: "Yleinen järjestely",
    generalOrganizingDesc: "Hyllyille, irrallisille tavaroille, laatikoille ja yleiseen säilytykseen.",
    project: "Projekti",
    projectDesc: "Projektien laatikoille, materiaaliryhmille ja kiteille.",
    
    livePrintedTagPreview: "Tulostettavan tarran esikatselu",

    name: "Nimi",
    person: "Henkilö",
    storage: "Säilytyspaikka",
    datePrinted: "Tulostuspäivä",
    checkBy: "Tarkistuspäivä",

    language: "Kieli",
    english: "English",
    finnish: "Suomi",



    fieldName: "Nimi",
    fieldNamePlaceholderGeneral: "Esimerkki: Erikoisteipit",
    fieldNameHelperGeneral: "Kuvaa laatikon tai tuotteen sisältö mahdollisimman selkeästi.",
    fieldProjectName: "Projektin nimi",
    fieldProjectNamePlaceholder: "Esimerkki: RoboArm V2",
    fieldProjectNameHelper: "Käytä projektin nimeä, jonka tiimi tunnistaa heti.",

    fieldResponsiblePerson: "Vastuuhenkilö",
    fieldResponsiblePersonPlaceholder: "Kuka vastaa tästä laatikosta tai tuotteesta?",
    fieldResponsiblePersonHelper: "Tämä henkilö vastaa tuotteesta ja sen tarkistuspäivästä.",

    fieldProjectResponsiblePerson: "Projektin vastuuhenkilö",
    fieldProjectResponsiblePersonPlaceholder: "Kuka tekee projektia?",
    fieldProjectResponsiblePersonHelper: "Projektitarvikkeiden päävastuuhenkilö.",

    fieldStorageLocation: "Säilytyspaikka",
    fieldStorageLocationHelper: "Valitse missä tuote säilytetään. Valitse Muu, jos paikkaa ei ole listassa.",
    fieldOtherStorageLocation: "Muu säilytyspaikka",
    fieldOtherStorageLocationPlaceholder: "Syötä säilytyspaikka käsin",
    fieldOtherStorageLocationHelper: "Täytä tämä vain jos valitsit vaihtoehdon Muu.",

    fieldPrintedDate: "Tulostuspäivä",
    fieldPrintedDateHelper: "Täytetään automaattisesti tämän päivän päivämäärällä.",
    fieldCheckByDate: "Tarkistuspäivä",
    fieldCheckByDateHelper: "Aseta päivä, jolloin tämä tuote pitää tarkistaa uudelleen.",

    fieldOrganizationLogo: "Organisaation logo",
    fieldOrganizationLogoHelper: "Oletuslogo on valittu valmiiksi.",

    fieldPrintedBy: "Tulostanut",
    fieldPrintedByPlaceholder: "Kuka tulosti tämän tarran?",
    fieldPrintedByHelper: "Tallennetaan vain tietokantaan. Ei tulosteta tarraan.",

    fieldSecondResponsiblePerson: "Toinen vastuuhenkilö",
    fieldSecondResponsiblePersonPlaceholder: "Esimerkki: Varavastuuhenkilö",
    fieldSecondResponsiblePersonHelper: "Valinnainen. Tallennetaan vain tietokantaan. Ei tulosteta tarraan.",

    fieldProjectSecondResponsiblePerson: "Lab engineer / toinen vastuuhenkilö",
    fieldProjectSecondResponsiblePersonPlaceholder: "Esimerkki: Lab engineerin nimi",

    fieldDescription: "Kuvaus",
    fieldDescriptionPlaceholder: "Kirjoita lyhyt kuvaus sisällöstä, tarkoituksesta, sarjanumeroista, alkuperästä tai projektin tiedoista.",
    fieldDescriptionHelper: "Valinnainen. Tallennetaan vain tietokantaan. Ei tulosteta tarraan.",

    fieldEpc: "EPC",
    fieldEpcPlaceholder: "Luetaan RFID-tagista",
    fieldEpcHelper: "Luetaan automaattisesti RFID-tagista.",

    fieldBarcodeNumber: "Viivakoodinumero",
    fieldBarcodeNumberPlaceholder: "Järjestelmä luo automaattisesti",
    fieldBarcodeNumberHelper: "Luodaan automaattisesti backendistä, kun tulostustyö aloitetaan.",

    fieldLastUpdated: "Viimeksi päivitetty",
    fieldLastUpdatedHelper: "Järjestelmä täyttää automaattisesti.",

    selectPrefix: "Valitse",
    storageOther: "Muu",
    storageLabShelfA: "Lab Shelf A",
    storageLabShelfB: "Lab Shelf B",
    storageLabShelfC: "Lab Shelf C",
    storageProjectRackA: "Project Rack A",
    storageProjectRackB: "Project Rack B",
    storageStorageRoom: "Storage Room",
    storageOffice: "Office",

    logoRoboAI: "RoboAI",
    logoEU: "EU",
    logoSAMK: "SAMK",
    logoCustom: "Mukautettu",

    errorRequiredSuffix: "on pakollinen.",
    errorStorageOtherRequired: "Anna muu säilytyspaikka.",
    confirmPrinted: "Vahvista tulostus",
    printConfirmation: "Jos tarra tulostui oikein, paina Vahvista tulostus. Muuten peruuta työ.",
  },
} as const;

export function t(lang: Language) {
  return translations[lang];
}