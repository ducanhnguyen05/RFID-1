import { useEffect, useState, useRef } from "react";
import JsBarcode from "jsbarcode";
import {
  fetchLatestRfid,
  fetchStorageLocations,
  startBindingSession,
  markBindingSessionPrinted,
  getBindingSession,
  confirmBindingSession,
  cancelBindingSession,
} from "./lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { printLabelFromHtml } from "./services/printService";

import PrintPurposeSelector from "./components/PrintPurposeSelector";
import SchemaForm from "./components/SchemaForm";
import TagPreview from "./components/TagPreview";
import TagInfoPanel from "./components/TagInfoPanel";
import { downloadElementAsPng } from "./services/downloadService";
import {
  createInitialValues,
  resolveStorageLocation,
  type LabelFormValues,
  validateForm,
} from "./utils/schema";
import {
  buildCurrentJobFromValues,
  isPlaceholderEpc,
  type CurrentJob,
} from "./services/jobService";

import { t, type Language } from "./lib/translations";

import { renderToStaticMarkup } from "react-dom/server";
import PrintLabel from "./components/PrintLabel";

type UiState =
  | "ready"
  | "prepared"
  | "printing"
  | "print_confirmation"
  | "waiting_scan"
  | "epc_captured"
  | "saving"
  | "saved"
  | "timeout"
  | "error";

type WindowWithInitialSerialNumber = Window & {
  initialSerialNumber?: number;
};

function getInitialSerialNumber() {
  if (typeof window === "undefined") return 0;

  const raw = (window as WindowWithInitialSerialNumber).initialSerialNumber;

  if (raw === undefined || raw === null || raw === "") return 0;

  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function getUiStateText(lang: Language): Record<UiState, string> {
  const tx = t(lang);

  return {
    ready: tx.ready,
    prepared: tx.prepared,
    printing: tx.printing,
    print_confirmation: tx.printConfirmation,
    waiting_scan: tx.waitingScan,
    epc_captured: tx.epcCaptured,
    saving: tx.saving,
    saved: tx.saved,
    timeout: tx.timeout,
    error: tx.error,
  };
}

export default function App() {
  const [serialNumber] = useState<number>(() =>
    getInitialSerialNumber()
  );

  const [values, setValues] = useState<LabelFormValues>(() => ({
    ...createInitialValues(),
    barcodeNumber: getInitialSerialNumber() > 0 ? String(getInitialSerialNumber()) : "",
  }));

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uiState, setUiState] = useState<UiState>("ready");
  const [currentJob, setCurrentJob] = useState<CurrentJob | null>(null);
  const [dbStorageOptions, setDbStorageOptions] = useState<string[]>([]);

  const previewRef = useRef<HTMLDivElement | null>(null);



  const buildBarcodeDataUrl = (value: string) => {
    if (!value?.trim()) return "";

    const canvas = document.createElement("canvas");

    JsBarcode(canvas, value, {
      format: "CODE128",
      width: 2,
      height: 34,
      displayValue: false,
      margin: 0,
      background: "#ffffff",
    });

    return canvas.toDataURL("image/png");
  };

  const [lang, setLang] = useState<Language>(() => {
  const saved = window.localStorage.getItem("rfid-ui-language");
    return saved === "fi" ? "fi" : "en";
  });

  useEffect(() => {
    window.localStorage.setItem("rfid-ui-language", lang);
  }, [lang]);

  const tx = t(lang);
  const uiStateText = getUiStateText(lang);

  useEffect(() => {
    let mounted = true;

    const loadStorageLocations = async () => {
      try {
        const rows = await fetchStorageLocations();
        if (!mounted) return;

        setDbStorageOptions(rows.map((row) => row.name));
      } catch (error) {
        console.error("Failed to load storage locations:", error);
      }
    };

    loadStorageLocations();

    return () => {
      mounted = false;
    };
  }, []);

  const storageOptions = Array.from(
    new Set([...dbStorageOptions, tx.storageOther])
  );


  const handleDownloadLabel = async () => {
    if (!previewRef.current) {
      setUiState("error");
      return;
    }

    try {
      await downloadElementAsPng(previewRef.current, "label.png");
    } catch (error) {
      console.error("Download failed:", error);
      setUiState("error");
    }
  };

  const setRfidInfoFromSession = (session: {
    confirmed_epc: string | null;
    candidate_epc: string | null;
    updated_at: string | null;
    printed_at: string | null;
  }) => {
    setValues((prev) => ({
      ...prev,
      epc: session.confirmed_epc || session.candidate_epc || prev.epc,
      lastUpdated: session.updated_at || session.printed_at || prev.lastUpdated,
    }));
  };

  //TIMEOUT 60s
  const SCAN_TIMEOUT_MS = 60000;
  const scanTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;

    const poll = async () => {
      try {
        if (currentJob?.sessionId) {
          const session = await getBindingSession(currentJob.sessionId);

          if (!mounted) return;

          const shouldShowEpc =
            session.status === "printed" ||
            session.status === "epc_captured" ||
            session.status === "saved";

          setValues((prev) => ({
            ...prev,
            epc: shouldShowEpc
              ? session.confirmed_epc || session.candidate_epc || ""
              : "",
            lastUpdated: shouldShowEpc
              ? session.updated_at || session.printed_at || ""
              : "",
            barcodeNumber: session.barcode_number || prev.barcodeNumber,
          }));

          if (session.status === "saved") {
            clearScanTimeout();
            setUiState("saved");
            setCurrentJob(null);
            setValues((prev) => ({
              ...prev,
              epc: "",
              lastUpdated: "",
            }));

            window.setTimeout(() => {
              setUiState("ready");
            }, 2500);

            return;
          }

          if (session.status === "cancelled") {
            clearScanTimeout();
            setCurrentJob(null);
            setUiState("ready");
            return;
          }

          if (session.status === "expired") {
            setUiState("timeout");
            return;
          }

          if (session.status === "epc_captured") {
            setUiState("epc_captured");
            return;
          }

          return;
        }

        setValues((prev) => ({
          ...prev,
          epc: "",
          lastUpdated: "",
        }));
        return;



      

        const entries = Object.entries(data || {}).filter(
          ([, value]) => value && value.latest_timestamp
        );

        entries.sort(
          (a, b) =>
            new Date(a[1].latest_timestamp).getTime() -
            new Date(b[1].latest_timestamp).getTime()
        );

        const latest = entries.at(-1);

        if (!mounted) return;

        if (!latest) {
          setValues((prev) => ({
            ...prev,
            epc: "No tag detected",
            lastUpdated: "-",
          }));
          return;
        }

        const [latestEpc, latestInfo] = latest;

        setValues((prev) => ({
          ...prev,
          epc: latestEpc,
          lastUpdated: latestInfo.latest_timestamp,
        }));
      } catch (error) {
        if (!mounted) return;

        setValues((prev) => ({
          ...prev,
          epc: "Connection error",
          lastUpdated: "-",
        }));
      }
    };

    poll();
    const intervalId = window.setInterval(poll, 1000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [currentJob]);


  
    useEffect(() => {
      return () => {
        clearScanTimeout();
      };
    }, []);



  const updateField = (key: keyof LabelFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleModeChange = (mode: "general" | "project") => {
    setValues((prev) => ({ ...prev, mode }));
  };

  const buildStartSessionPayload = (values: LabelFormValues) => {
    const isProject = values.mode === "project";

    return {
      item_name: isProject ? "" : values.name.trim(),
      project_name: isProject ? values.name.trim() : "",
      responsible: values.responsiblePerson.trim(),
      organization: values.organizationLogo,
      storage_location: resolveStorageLocation(values, lang),
      checkby_date: values.checkByDate,
      printed_by: values.printedBy.trim(),
      description: values.description.trim(),
      secondary_responsible_person: values.secondResponsiblePerson.trim(),
    };
  };

  const handleValidate = async () => {
    const validationErrors = validateForm(values, lang);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setUiState("error");
      return;
    }

    if (currentJob) {
      setUiState("prepared");
      return;
    }

    try {
      const session = await startBindingSession(buildStartSessionPayload(values, lang));

      setValues((prev) => ({
        ...prev,
        barcodeNumber: session.barcode_number,
      }));

      const job = buildCurrentJobFromValues(
        {
          ...values,
          barcodeNumber: session.barcode_number,
        },
        session.session_id,
        session.barcode_number
      );

      setCurrentJob(job);
      setUiState("prepared");
    } catch (error) {
      console.error("Prepare session failed:", error);
      setUiState("error");
    }
  };
  const handleReset = () => {
    clearScanTimeout();

    setValues({
      ...createInitialValues(),
      barcodeNumber: "",
      epc: "",
      lastUpdated: "",
    });

    setErrors({});
    setCurrentJob(null);
    setUiState("ready");
  };

  const handleManualSave = async () => {
    if (!currentJob) {
      setUiState("error");
      return;
    }

    const epc = (values.epc ?? "").trim();

    if (isPlaceholderEpc(epc)) {
      setUiState("error");
      return;
    }

    clearScanTimeout();
    setUiState("saving");

    try {
      await confirmBindingSession(currentJob.sessionId, epc);

      setUiState("saved");
      setCurrentJob(null);

      window.setTimeout(() => {
        setUiState("ready");
      }, 2500);
    } catch (error) {
      console.error("Manual confirm failed:", error);
      setUiState("error");
    }
  };


  

  const handleStartPrintJob = async () => {
    if (!currentJob) {
      setUiState("error");
      return;
    }

    setUiState("printing");

    try {
      const printHtml = renderToStaticMarkup(
        <PrintLabel
          values={values}
          lang={lang}
          barcodeDataUrl={buildBarcodeDataUrl(values.barcodeNumber)}
        />
      );

      const didPrint = await printLabelFromHtml(printHtml);

      if (!didPrint) {
        setUiState("prepared");
        return;
      }

      // Do NOT call markBindingSessionPrinted here anymore.
      // Only move to confirmation step.
      setUiState("print_confirmation");
    } catch (error) {
      console.error("Print job failed:", error);
      setUiState("error");
    }
  };

  const handleConfirmPrinted = async () => {
    if (!currentJob) {
      setUiState("error");
      return;
    }

    try {
      const printedSession = await markBindingSessionPrinted(currentJob.sessionId);

      setCurrentJob((prev) =>
        prev
          ? {
              ...prev,
              printedAtISO: printedSession.printed_at || new Date().toISOString(),
            }
          : prev
      );

      setRfidInfoFromSession(printedSession);
      setUiState("waiting_scan");
      startScanTimeout();
    } catch (error) {
      console.error("Confirm printed failed:", error);
      setUiState("error");
    }
  };

  const handleCancelJob = async () => {
    clearScanTimeout();

    if (currentJob?.sessionId) {
      try {
        await cancelBindingSession(currentJob.sessionId);
      } catch (error) {
        console.error("Cancel job failed:", error);
      }
    }

    setCurrentJob(null);
    setValues((prev) => ({
      ...prev,
      epc: "",
      lastUpdated: "",
    }));
    setUiState("ready");
  };

  const clearScanTimeout = () => {
  if (scanTimeoutRef.current !== null) {
    window.clearTimeout(scanTimeoutRef.current);
    scanTimeoutRef.current = null;
  }
};

  const startScanTimeout = () => {
    clearScanTimeout();

    scanTimeoutRef.current = window.setTimeout(() => {
      setCurrentJob((prev) => {
        if (!prev || prev._savingDone) return prev;
        setUiState("timeout");
        return prev;
      });
    }, SCAN_TIMEOUT_MS);
  };

  const showCancelButton = !!currentJob;

  const primaryButtonLabel = !currentJob
    ? tx.prepareLabel
    : uiState === "prepared"
    ? tx.printLabel
    : uiState === "print_confirmation"
    ? tx.confirmPrinted
    : tx.saveToDatabase;

  const primaryButtonDisabled = !currentJob
    ? uiState === "printing" || uiState === "saving"
    : uiState === "prepared"
    ? uiState === "printing" || uiState === "saving"
    : uiState === "print_confirmation"
    ? uiState === "printing" || uiState === "saving"
    : uiState !== "epc_captured" || uiState === "printing" || uiState === "saving";

  const onPrimaryButtonClick = !currentJob
    ? handleValidate
    : uiState === "prepared"
    ? handleStartPrintJob
    : uiState === "print_confirmation"
    ? handleConfirmPrinted
    : handleManualSave;

  const cancelButtonDisabled = uiState === "saving";

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 px-6 py-6">
      <div className="mx-auto w-full max-w-[1500px]">
        <div className="mb-4 flex items-center justify-end gap-3">
          <label className="text-sm font-medium text-slate-700">
            {tx.language}
          </label>

          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Language)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm"
          >
            <option value="en">{tx.english}</option>
            <option value="fi">{tx.finnish}</option>
          </select>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_520px]">
          <Card className="rounded-3xl border-blue-200 bg-white/90 shadow-xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-center text-2xl">
                {tx.appTitle}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">


              <PrintPurposeSelector
                value={values.mode}
                onChange={handleModeChange}
                tx={tx}
              />


              <SchemaForm
                values={values}
                errors={errors}
                onChange={updateField}
                tx={tx}
                lang={lang}
                onDownloadLabel={handleDownloadLabel}
                onReset={handleReset}
                downloadDisabled={uiState === "printing" || uiState === "saving"}
                storageOptions={storageOptions}
              />


            </CardContent>
          </Card>

          <div className="space-y-6 xl:sticky xl:top-6">
            <div ref={previewRef}>
              <TagPreview values={values} tx={tx} />
            </div>
            <TagInfoPanel
              values={values}
              uiState={uiState}
              statusText={uiStateText[uiState]}
              tx={tx}
              primaryButtonLabel={primaryButtonLabel}
              primaryButtonDisabled={primaryButtonDisabled}
              onPrimaryButtonClick={onPrimaryButtonClick}
              showCancelButton={showCancelButton}
              cancelButtonDisabled={cancelButtonDisabled}
              onCancelButtonClick={handleCancelJob}
            />
          </div>
        </div>
      </div>
    </div>
  );
}