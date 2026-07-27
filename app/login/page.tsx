"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [loadingIn, setLoadingIn] = useState(false);
  const [loadingUp, setLoadingUp] = useState(false);
  const [errorIn, setErrorIn] = useState<string | null>(null);
  const [errorUp, setErrorUp] = useState<string | null>(null);

  async function iniciarSesion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorIn(null);
    setLoadingIn(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoadingIn(false);

    if (error) {
      setErrorIn("Correo o contraseña incorrectos.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function crearCuenta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorUp(null);
    setLoadingUp(true);

    const formData = new FormData(event.currentTarget);
    const nombre = String(formData.get("nombre"));
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre } },
    });

    setLoadingUp(false);

    if (error) {
      setErrorUp(
        error.message.includes("already registered")
          ? "Ese correo ya tiene una cuenta. Inicia sesión."
          : "No se pudo crear la cuenta. Intenta de nuevo."
      );
      return;
    }

    toast.success("Cuenta creada. Ya puedes usar el dashboard.");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader className="text-center">
            <CardTitle className="font-heading text-xl">
              Equipo comercial
            </CardTitle>
            <CardDescription>
              Gestiona campañas, leads y conversaciones.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="ingresar">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="ingresar">Iniciar sesión</TabsTrigger>
                <TabsTrigger value="crear">Crear cuenta</TabsTrigger>
              </TabsList>

              <TabsContent value="ingresar" className="mt-5">
                <form onSubmit={iniciarSesion} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="in-email">Correo</Label>
                    <Input
                      id="in-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="nombre@dqcsas.com"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="in-password">Contraseña</Label>
                    <Input
                      id="in-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      placeholder="••••••••"
                    />
                  </div>
                  {errorIn && (
                    <p className="text-sm text-destructive">{errorIn}</p>
                  )}
                  <Button type="submit" className="mt-1" disabled={loadingIn}>
                    {loadingIn ? "Ingresando…" : "Iniciar sesión"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="crear" className="mt-5">
                <form onSubmit={crearCuenta} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="up-nombre">Nombre completo</Label>
                    <Input
                      id="up-nombre"
                      name="nombre"
                      type="text"
                      autoComplete="name"
                      required
                      placeholder="Laura Gómez"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="up-email">Correo</Label>
                    <Input
                      id="up-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="nombre@dqcsas.com"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="up-password">Contraseña</Label>
                    <Input
                      id="up-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      placeholder="Mínimo 6 caracteres"
                    />
                  </div>
                  {errorUp && (
                    <p className="text-sm text-destructive">{errorUp}</p>
                  )}
                  <Button type="submit" className="mt-1" disabled={loadingUp}>
                    {loadingUp ? "Creando cuenta…" : "Crear cuenta"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          DQC SAS · Dotaciones Químico Clínicas
        </p>
      </div>
    </div>
  );
}
