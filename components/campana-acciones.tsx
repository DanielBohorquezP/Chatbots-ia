"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { EstadoCampana } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/client";

export function CampanaAcciones({
  campanaId,
  campanaNombre,
  estado,
}: {
  campanaId: string;
  campanaNombre: string;
  estado: EstadoCampana;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [finalizarOpen, setFinalizarOpen] = useState(false);

  async function cambiarEstado(
    nuevoEstado: EstadoCampana,
    mensajeExito: string
  ) {
    setPending(true);
    const supabase = createClient();

    const { error } = await supabase
      .from("campanas")
      .update({ estado: nuevoEstado })
      .eq("id", campanaId);

    setPending(false);

    if (error) {
      toast.error("No se pudo actualizar la campaña. Intenta de nuevo.");
      return;
    }

    router.refresh();
    toast.success(mensajeExito);
  }

  async function finalizarCampana() {
    setPending(true);
    const supabase = createClient();

    const { error } = await supabase
      .from("campanas")
      .update({ estado: "finalizada" })
      .eq("id", campanaId);

    setPending(false);
    setFinalizarOpen(false);

    if (error) {
      toast.error("No se pudo finalizar la campaña. Intenta de nuevo.");
      return;
    }

    router.refresh();
    toast.success(`"${campanaNombre}" quedó finalizada.`);
  }

  if (estado === "finalizada") {
    return null;
  }

  return (
    <div className="flex justify-end gap-2">
      {estado === "activa" && (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() =>
            cambiarEstado("pausada", `"${campanaNombre}" quedó pausada.`)
          }
        >
          <Pause className="h-3.5 w-3.5" />
          Pausar
        </Button>
      )}

      {estado === "pausada" && (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() =>
            cambiarEstado("activa", `"${campanaNombre}" está activa de nuevo.`)
          }
        >
          <Play className="h-3.5 w-3.5" />
          Reanudar
        </Button>
      )}

      <Dialog open={finalizarOpen} onOpenChange={setFinalizarOpen}>
        <DialogTrigger
          render={<Button size="sm" variant="outline" disabled={pending} />}
        >
          <Square className="h-3.5 w-3.5" />
          Finalizar
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Finalizar &quot;{campanaNombre}&quot;?</DialogTitle>
            <DialogDescription>
              La campaña quedará finalizada y no se podrá reactivar. Los leads
              conservan su estado actual.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              variant="destructive"
              onClick={finalizarCampana}
              disabled={pending}
            >
              {pending ? "Finalizando…" : "Finalizar campaña"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
