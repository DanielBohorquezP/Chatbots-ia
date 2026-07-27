import * as XLSX from "xlsx";

export type FilaEstado = "ok" | "duplicado" | "error";

export interface FilaLead {
  nombre: string;
  empresa: string | null;
  telefono: string;
  estado: FilaEstado;
  motivo?: string;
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
  existingPhones?: string[]
): Promise<ParseResult> {
  const existingSet = new Set(existingPhones ?? []);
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

  if (idxNombre === -1 || idxTelefono === -1) {
    return {
      filas: [],
      error:
        "No encontramos las columnas 'nombre' y 'telefono' en la primera fila del Excel. Verifica los encabezados.",
    };
  }

  const telefonosVistos = new Set<string>();
  const resultado: FilaLead[] = [];

  for (const filaCruda of filasCrudas.slice(1)) {
    const celdas = filaCruda as unknown[];
    const nombre = String(celdas[idxNombre] ?? "").trim();
    const empresa =
      idxEmpresa !== -1 ? String(celdas[idxEmpresa] ?? "").trim() || null : null;
    const telefono = String(celdas[idxTelefono] ?? "").trim();

    if (!nombre && !telefono && !empresa) continue;

    if (!nombre || !telefono) {
      resultado.push({
        nombre,
        empresa,
        telefono,
        estado: "error",
        motivo: !nombre ? "Falta el nombre" : "Falta el teléfono",
      });
      continue;
    }

    if (telefonosVistos.has(telefono)) {
      resultado.push({
        nombre,
        empresa,
        telefono,
        estado: "duplicado",
        motivo: "Teléfono repetido en el archivo",
      });
    } else if (existingSet.has(telefono)) {
      telefonosVistos.add(telefono);
      resultado.push({
        nombre,
        empresa,
        telefono,
        estado: "duplicado",
        motivo: "Ya existe en esta campaña",
      });
    } else {
      telefonosVistos.add(telefono);
      resultado.push({ nombre, empresa, telefono, estado: "ok" });
    }
  }

  return { filas: resultado };
}
