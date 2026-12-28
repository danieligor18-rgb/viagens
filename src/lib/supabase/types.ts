
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "activities": {
                  Row: {
                    "created_at": string,"date": string,"id": string,"link": string,"location": string,"notes": string,"reservation_code": string,"status": string,"time": string | null,"timezone": string,"title": string,"trip_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"id"?: string,"link"?: string,"location"?: string,"notes"?: string,"reservation_code"?: string,"status": string,"time"?: string | null,"timezone": string,"title": string,"trip_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"id"?: string,"link"?: string,"location"?: string,"notes"?: string,"reservation_code"?: string,"status"?: string,"time"?: string | null,"timezone"?: string,"title"?: string,"trip_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"category_budgets": {
                  Row: {
                    "amount_cents": number,"category": string,"created_at": string,"trip_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"category": string,"created_at"?: string,"trip_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"category"?: string,"created_at"?: string,"trip_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_budgets_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"checklists": {
                  Row: {
                    "created_at": string,"id": string,"items": (string)[],"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"items": (string)[],"name": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"items"?: (string)[],"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"documents": {
                  Row: {
                    "activity_id": string | null,"created_at": string,"id": string,"lodging_id": string | null,"mime_type": string,"name": string,"path": string,"size_bytes": number,"transport_id": string | null,"trip_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"created_at"?: string,"id"?: string,"lodging_id"?: string | null,"mime_type": string,"name": string,"path": string,"size_bytes": number,"transport_id"?: string | null,"trip_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "activity_id"?: string | null,"created_at"?: string,"id"?: string,"lodging_id"?: string | null,"mime_type"?: string,"name"?: string,"path"?: string,"size_bytes"?: number,"transport_id"?: string | null,"trip_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_activity_id_trip_id_user_id_fkey"
      columns: ["activity_id","trip_id","user_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id","trip_id","user_id"]
    },{
      foreignKeyName: "documents_lodging_id_trip_id_user_id_fkey"
      columns: ["lodging_id","trip_id","user_id"]
isOneToOne: false
      referencedRelation: "lodgings"
      referencedColumns: ["id","trip_id","user_id"]
    },{
      foreignKeyName: "documents_transport_id_trip_id_user_id_fkey"
      columns: ["transport_id","trip_id","user_id"]
isOneToOne: false
      referencedRelation: "transports"
      referencedColumns: ["id","trip_id","user_id"]
    },{
      foreignKeyName: "documents_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "activity_id": string | null,"amount_minor": number,"category": string,"created_at": string,"currency": string,"date": string,"description": string,"exchange_rate": number,"id": string,"iof_percent": number,"lodging_id": string | null,"notes": string,"payment_method": string,"total_cents": number,"transport_id": string | null,"trip_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"amount_minor": number,"category": string,"created_at"?: string,"currency": string,"date": string,"description": string,"exchange_rate": number,"id"?: string,"iof_percent": number,"lodging_id"?: string | null,"notes"?: string,"payment_method": string,"total_cents": number,"transport_id"?: string | null,"trip_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "activity_id"?: string | null,"amount_minor"?: number,"category"?: string,"created_at"?: string,"currency"?: string,"date"?: string,"description"?: string,"exchange_rate"?: number,"id"?: string,"iof_percent"?: number,"lodging_id"?: string | null,"notes"?: string,"payment_method"?: string,"total_cents"?: number,"transport_id"?: string | null,"trip_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_activity_id_trip_id_user_id_fkey"
      columns: ["activity_id","trip_id","user_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id","trip_id","user_id"]
    },{
      foreignKeyName: "expenses_lodging_id_trip_id_user_id_fkey"
      columns: ["lodging_id","trip_id","user_id"]
isOneToOne: false
      referencedRelation: "lodgings"
      referencedColumns: ["id","trip_id","user_id"]
    },{
      foreignKeyName: "expenses_transport_id_trip_id_user_id_fkey"
      columns: ["transport_id","trip_id","user_id"]
isOneToOne: false
      referencedRelation: "transports"
      referencedColumns: ["id","trip_id","user_id"]
    },{
      foreignKeyName: "expenses_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"installments": {
                  Row: {
                    "amount_cents": number,"created_at": string,"due_date": string,"expense_id": string,"id": string,"number": number,"paid_on": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"due_date": string,"expense_id": string,"id"?: string,"number": number,"paid_on"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"due_date"?: string,"expense_id"?: string,"id"?: string,"number"?: number,"paid_on"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "installments_expense_id_user_id_fkey"
      columns: ["expense_id","user_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"lodgings": {
                  Row: {
                    "address": string,"check_in_at": string,"check_out_at": string,"contact": string,"created_at": string,"free_cancel_until": string | null,"id": string,"name": string,"notes": string,"reservation_code": string,"status": string,"timezone": string,"trip_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string,"check_in_at": string,"check_out_at": string,"contact"?: string,"created_at"?: string,"free_cancel_until"?: string | null,"id"?: string,"name": string,"notes"?: string,"reservation_code"?: string,"status": string,"timezone": string,"trip_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "address"?: string,"check_in_at"?: string,"check_out_at"?: string,"contact"?: string,"created_at"?: string,"free_cancel_until"?: string | null,"id"?: string,"name"?: string,"notes"?: string,"reservation_code"?: string,"status"?: string,"timezone"?: string,"trip_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lodgings_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"default_currency": string,"default_iof_percent": number,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_currency"?: string,"default_iof_percent"?: number,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_currency"?: string,"default_iof_percent"?: number,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tasks": {
                  Row: {
                    "created_at": string,"done": boolean,"due_date": string | null,"id": string,"title": string,"trip_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"done"?: boolean,"due_date"?: string | null,"id"?: string,"title": string,"trip_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"done"?: boolean,"due_date"?: string | null,"id"?: string,"title"?: string,"trip_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"transports": {
                  Row: {
                    "arrival_at": string,"arrival_tz": string,"baggage": string,"company": string,"created_at": string,"departure_at": string,"departure_tz": string,"destination": string,"id": string,"locator": string,"notes": string,"number": string,"origin": string,"seat": string,"status": string,"trip_id": string,"type": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arrival_at": string,"arrival_tz": string,"baggage"?: string,"company"?: string,"created_at"?: string,"departure_at": string,"departure_tz": string,"destination": string,"id"?: string,"locator"?: string,"notes"?: string,"number"?: string,"origin": string,"seat"?: string,"status": string,"trip_id": string,"type": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "arrival_at"?: string,"arrival_tz"?: string,"baggage"?: string,"company"?: string,"created_at"?: string,"departure_at"?: string,"departure_tz"?: string,"destination"?: string,"id"?: string,"locator"?: string,"notes"?: string,"number"?: string,"origin"?: string,"seat"?: string,"status"?: string,"trip_id"?: string,"type"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transports_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"travelers": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"trip_travelers": {
                  Row: {
                    "traveler_id": string,"trip_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "traveler_id": string,"trip_id": string,"user_id"?: string
                  }
                  Update: {
                    "traveler_id"?: string,"trip_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_travelers_traveler_id_user_id_fkey"
      columns: ["traveler_id","user_id"]
isOneToOne: false
      referencedRelation: "travelers"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "trip_travelers_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"trips": {
                  Row: {
                    "budget_cents": number | null,"created_at": string,"destinations": (string)[],"end_date": string,"id": string,"name": string,"notes": string,"purpose": string,"start_date": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget_cents"?: number | null,"created_at"?: string,"destinations"?: (string)[],"end_date": string,"id"?: string,"name": string,"notes"?: string,"purpose": string,"start_date": string,"status": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "budget_cents"?: number | null,"created_at"?: string,"destinations"?: (string)[],"end_date"?: string,"id"?: string,"name"?: string,"notes"?: string,"purpose"?: string,"start_date"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "save_category_budgets":
{ Args: { "p_budgets": Json,"p_trip_id": string }; Returns: undefined
                           },
"save_expense":
{ Args: { "p_expense": Json,"p_first_paid_on"?: string,"p_id"?: string,"p_installments": Json }; Returns: string
                           },
"save_trip":
{ Args: { "p_budget_cents": number,"p_destinations": (string)[],"p_end_date": string,"p_id"?: string,"p_name": string,"p_notes": string,"p_purpose": string,"p_start_date": string,"p_status": string,"p_traveler_ids": (string)[] }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
