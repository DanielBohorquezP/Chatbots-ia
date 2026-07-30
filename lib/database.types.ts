export type EstadoCampana = "borrador" | "activa" | "pausada" | "finalizada";

export type EstadoLead =
  | "sin_contactar"
  | "contactado"
  | "en_conversacion"
  | "no_responde"
  | "cita_agendada"
  | "no_interesado_por_ahora"
  | "opt_out";

export type RemitenteMensaje = "bot" | "lead" | "agente";

export type EstadoCita = "agendada" | "cancelada" | "completada";

export type Rol = "comercial" | "admin";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nombre: string;
          email: string;
          rol: Rol;
          creado_en: string;
        };
        Insert: {
          id: string;
          nombre: string;
          email: string;
          rol?: Rol;
          creado_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      campanas: {
        Row: {
          id: string;
          nombre: string;
          mensaje_plantilla: string | null;
          archivo_origen: string | null;
          estado: EstadoCampana;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          mensaje_plantilla?: string | null;
          archivo_origen?: string | null;
          estado?: EstadoCampana;
          creado_por?: string | null;
          creado_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["campanas"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "campanas_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          id: string;
          campana_id: string;
          nombre: string;
          empresa: string | null;
          telefono: string;
          estado: EstadoLead;
          opt_out: boolean;
          resumen_conversacion: string | null;
          telegram_chat_id: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: {
          id?: string;
          campana_id: string;
          nombre: string;
          empresa?: string | null;
          telefono: string;
          estado?: EstadoLead;
          opt_out?: boolean;
          resumen_conversacion?: string | null;
          telegram_chat_id?: string | null;
          creado_en?: string;
          actualizado_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leads"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "leads_campana_id_fkey";
            columns: ["campana_id"];
            isOneToOne: false;
            referencedRelation: "campanas";
            referencedColumns: ["id"];
          },
        ];
      };
      campana_leads: {
        Row: {
          campana_id: string;
          lead_id: string;
          enviado: boolean;
          enviado_en: string | null;
          agregado_en: string;
        };
        Insert: {
          campana_id: string;
          lead_id: string;
          enviado?: boolean;
          enviado_en?: string | null;
          agregado_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["campana_leads"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "campana_leads_campana_id_fkey";
            columns: ["campana_id"];
            isOneToOne: false;
            referencedRelation: "campanas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campana_leads_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      mensajes: {
        Row: {
          id: string;
          lead_id: string;
          remitente: RemitenteMensaje;
          texto: string;
          enviado_en: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          remitente: RemitenteMensaje;
          texto: string;
          enviado_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["mensajes"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "mensajes_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      citas: {
        Row: {
          id: string;
          lead_id: string;
          fecha_hora: string | null;
          link_calendly: string | null;
          nombre_contacto: string | null;
          google_event_id: string | null;
          estado: EstadoCita;
          creado_en: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          fecha_hora?: string | null;
          link_calendly?: string | null;
          nombre_contacto?: string | null;
          google_event_id?: string | null;
          estado?: EstadoCita;
          creado_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["citas"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "citas_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: true;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
