import * as XLSX from "xlsx";

export type FilaEstado = "ok" | "duplicado" | "error" | "vincular";

export interface FilaLead {
  nombre: string;
  empresa: string | null;
  telefono: string;
  telegramId: string | null;
  estado: FilaEstado;
  motivo?: string;
  /** Id del lead ya existente a vincular a esta campaña (solo cuando estado === "vincular"). No se crea una fila nueva ni se mueve su campaña de origen. */
  existingLeadId?: string;
}

export interface LeadExistentePorTelegram {
  id: string;
  optOut: boolean;
}

export interface ParseResult {
  filas: FilaLead[];
  error?: string;
}

function normalizar(valor: unknown) {
  return String(valor ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export async function parseLeadsExcel(
  file: File,
  existingPhones?: string[],
  existingByTelegramId?: Record<string, LeadExistentePorTelegram>
): Promise<ParseResult> {
  const existingSet = new Set(existingPhones ?? []);
  const existingTelegramMap = existingByTelegramId ?? {};
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const hoja = workbook.Sheets[workbook.SheetNames[0]];

  if (!hoja) {
    return { filas: [], error: "El archivo no tiene hojas legibles." };
  }

  const filasCrudas = XLSX.utils.sheet_to_json<unknown[]>(hoja, {
    header: 1,
    blankrows: false,
  });

  if (!filasCrudas.length) {
    return { filas: [], error: "El archivo está vacío." };
  }

  const encabezados = (filasCrudas[0] as unknown[]).map(normalizar);
  const idxNombre = encabezados.indexOf("nombre");
  const idxEmpresa = encabezados.indexOf("empresa");
  const idxTelefono = encabezados.indexOf("telefono");
  const idxTelegramId =
    encabezados.indexOf("telegram_id") !== -1
      ? encabezados.indexOf("telegram_id")
      : encabezados.indexOf("telegramid");

  if (idxNombre === -1 || idxTelefono === -1) {
    return {
      filas: [],
      error:
        "No encontramos las columnas 'nombre' y 'telefono' en la primera fila del Excel. Verifica los encabezados.",
    };
  }

  const telefonosVistos = new Set<string>();
  const telegramIdsVistos = new Set<string>();
  const resultado: FilaLead[] = [];

  for (const filaCruda of filasCrudas.slice(1)) {
    const celdas = filaCruda as unknown[];
    const nombre = String(celdas[idxNombre] ?? "").trim();
    const empresa =
      idxEmpresa !== -1 ? String(celdas[idxEmpresa] ?? "").trim() || null : null;
    const telefono = String(celdas[idxTelefono] ?? "").trim();
    const telegramId =
      idxTelegramId !== -1 ? String(celdas[idxTelegramId] ?? "").trim() || null : null;

    if (!nombre && !telefono && !empresa) continue;

    if (!nombre || !telefono) {
      resultado.push({
        nombre,
        empresa,
        telefono,
        telegramId,
        estado: "error",
        motivo: !nombre ? "Falta el nombre" : "Falta el teléfono",
      });
      continue;
    }

    // El chat_id de Telegram es único en toda la tabla de leads (columna UNIQUE),
    // sin importar la campaña: si ya está en uso, el insert falla en Supabase.
    // Lo marcamos como duplicado aquí para no romper la carga completa.
    if (telegramId && telegramIdsVistos.has(telegramId)) {
      resultado.push({
        nombre,
        empresa,
        telefono,
        telegramId,
        estado: "duplicado",
        motivo: "Telegram repetido en el archivo",
      });
      continue;
    }

    if (telegramId && existingTelegramMap[telegramId]) {
      const existente = existingTelegramMap[telegramId];
      telegramIdsVistos.add(telegramId);

      if (existente.optOut) {
        resultado.push({
          nombre,
          empresa,
          telefono,
          telegramId,
          estado: "error",
          motivo: "Pidió no ser contactado (opt-out): no se vincula ni se le envía nada",
        });
      } else {
        resultado.push({
          nombre,
          empresa,
          telefono,
          telegramId,
          estado: "vincular",
          motivo: "Ya es un lead: se vinculará también a esta campaña (sin duplicarlo)",
          existingLeadId: existente.id,
        });
      }
      continue;
    }

    if (telefonosVistos.has(telefono)) {
      resultado.push({
        nombre,
        empresa,
        telefono,
        telegramId,
        estado: "duplicado",
        motivo: "Teléfono repetido en el archivo",
      });
    } else if (existingSet.has(telefono)) {
      telefonosVistos.add(telefono);
      resultado.push({
        nombre,
        empresa,
        telefono,
        telegramId,
        estado: "duplicado",
        motivo: "Ya existe en esta campaña",
      });
    } else {
      telefonosVistos.add(telefono);
      if (telegramId) telegramIdsVistos.add(telegramId);
      resultado.push({ nombre, empresa, telefono, telegramId, estado: "ok" });
    }
  }

  return { filas: resultado };
}
