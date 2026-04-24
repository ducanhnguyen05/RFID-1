const API_BASE = "";

export type RfidReadResponse = Record<
  string,
  {
    latest_timestamp: string;
    count?: number;
    details?: Array<{
      antenna?: string;
      reader_name?: string;
      mac_address?: string;
      rssi?: number | null;
      timestamp?: string;
    }>;
  }
>;

export type SaveJobPayload = {
  epc: string;
  barcode?: string;
  itemName?: string;
  projectName?: string;
  responsiblePerson?: string;
  organization?: string;
  storageLocation?: string;
  checkbyDate?: string;
  itemImageFilename?: string | null;
};

export type StartSessionPayload = {
  item_name?: string;
  project_name?: string;
  responsible?: string;
  organization?: string;
  storage_location?: string;
  checkby_date?: string;
  printed_by?: string;
  image_filename?: string;
  description?: string;
  secondary_responsible_person?: string;
};

export type BindingSessionStatus =
  | "created"
  | "printed"
  | "epc_captured"
  | "saved"
  | "cancelled"
  | "expired";

export type BindingSession = {
  session_id: number;
  barcode_number: string;
  status: BindingSessionStatus;
  label_purpose: string;
  display_name: string;
  description: string | null;
  primary_responsible_person: string;
  secondary_responsible_person: string | null;
  organization: string | null;
  storage_location: string | null;
  check_by_date: string | null;
  printed_by: string | null;
  printed_at: string | null;
  expires_at: string | null;
  candidate_epc: string | null;
  candidate_read_count: number;
  candidate_best_rssi: number | null;
  confirmed_epc: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type StorageLocationRecord = {
  id: number;
  name: string;
};

type ApiSuccess<T> = {
  status: "success";
  message?: string;
} & T;

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, options);
  const data = await res.json();

  if (!res.ok || data.status === "error") {
    throw new Error(data.message || "Request failed");
  }

  return data as T;
}

export async function fetchLatestRfid(): Promise<RfidReadResponse> {
  const res = await fetch(`${API_BASE}/rfid/read/`);

  if (!res.ok) {
    throw new Error("Failed to read RFID data");
  }

  return (await res.json()) as RfidReadResponse;
}

/**
 * Legacy fallback save.
 * Keep temporarily so current App still runs until next step.
 */
export async function saveLabel(payload: SaveJobPayload) {
  const formData = new FormData();

  formData.append("epc", payload.epc);
  formData.append("barcode", payload.barcode || "N/A");
  formData.append("item_name", payload.itemName || "");
  formData.append("project_name", payload.projectName || "");
  formData.append("responsible", payload.responsiblePerson || "");
  formData.append("organization", payload.organization || "");
  formData.append("storage_location", payload.storageLocation || "");
  formData.append("checkby_date", payload.checkbyDate || "");

  if (payload.itemImageFilename) {
    formData.append("image_filename", payload.itemImageFilename);
  }

  const res = await fetch(`${API_BASE}/rfid/save/`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();

  if (!res.ok || data.status !== "success") {
    throw new Error(data.message || "Save failed");
  }

  return data;
}

export async function fetchNextBarcode() {
  const data = await fetchJSON<ApiSuccess<{ next_barcode: string }>>(
    `/rfid/next-barcode/`
  );

  return data.next_barcode;
}

export async function startBindingSession(payload: StartSessionPayload) {
  const data = await fetchJSON<ApiSuccess<{ session: BindingSession }>>(
    `/rfid/session/start/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  return data.session;
}

export async function markBindingSessionPrinted(sessionId: number) {
  const data = await fetchJSON<ApiSuccess<{ session: BindingSession }>>(
    `/rfid/session/${sessionId}/printed/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }
  );

  return data.session;
}

export async function getBindingSession(sessionId: number) {
  const data = await fetchJSON<ApiSuccess<{ session: BindingSession }>>(
    `/rfid/session/${sessionId}/`
  );

  return data.session;
}

export async function confirmBindingSession(sessionId: number, epc = "") {
  const data = await fetchJSON<
    ApiSuccess<{
      session: BindingSession;
      item_id?: number;
      tag_id?: number;
      assignment_id?: number;
    }>
  >(`/rfid/session/${sessionId}/confirm/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ epc }),
  });

  return data;
}

export async function cancelBindingSession(sessionId: number) {
  const data = await fetchJSON<ApiSuccess<{ session: BindingSession }>>(
    `/rfid/session/${sessionId}/cancel/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }
  );

  return data.session;
}

export async function fetchStorageLocations(): Promise<StorageLocationRecord[]> {
  const data = await fetchJSON<
    ApiSuccess<{ storage_locations: StorageLocationRecord[] }>
  >(`/rfid/storage-locations/`);

  return data.storage_locations;
}