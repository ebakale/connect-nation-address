// Kept by hand until the live database has migrations 20261220120000 (SMS) and
// 20261221120000 (incident merges): their tables, columns and functions were
// copied back from the previous types so the app builds. Types regenerated
// after applying those migrations include them.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      account_downloads: {
        Row: {
          downloaded_at: string
          downloaded_by: string
          downloaded_by_name: string | null
          id: string
          list: string
          people: number
          reason: string
        }
        Insert: {
          downloaded_at?: string
          downloaded_by: string
          downloaded_by_name?: string | null
          id?: string
          list: string
          people: number
          reason: string
        }
        Update: {
          downloaded_at?: string
          downloaded_by?: string
          downloaded_by_name?: string | null
          id?: string
          list?: string
          people?: number
          reason?: string
        }
        Relationships: []
      }
      sms_outbox: {
        Row: {
          attempts: number
          body: string | null
          claimed_at: string | null
          created_at: string
          event: string
          id: string
          language: string
          last_error: string | null
          order_id: string
          phone: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: string
        }
        Insert: {
          attempts?: number
          body?: string | null
          claimed_at?: string | null
          created_at?: string
          event: string
          id?: string
          language?: string
          last_error?: string | null
          order_id: string
          phone?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          body?: string | null
          claimed_at?: string | null
          created_at?: string
          event?: string
          id?: string
          language?: string
          last_error?: string | null
          order_id?: string
          phone?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_incident_merges: {
        Row: {
          duplicate_id: string
          id: string
          main_id: string
          merged_at: string
          merged_by: string
          moved_units: string[]
          previous_status: string
          previous_units: string[]
          reason: string | null
          undone_at: string | null
          undone_by: string | null
        }
        Insert: {
          duplicate_id: string
          id?: string
          main_id: string
          merged_at?: string
          merged_by: string
          moved_units?: string[]
          previous_status: string
          previous_units?: string[]
          reason?: string | null
          undone_at?: string | null
          undone_by?: string | null
        }
        Update: {
          duplicate_id?: string
          id?: string
          main_id?: string
          merged_at?: string
          merged_by?: string
          moved_units?: string[]
          previous_status?: string
          previous_units?: string[]
          reason?: string | null
          undone_at?: string | null
          undone_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "emergency_incident_merges_duplicate_id_fkey"
            columns: ["duplicate_id"]
            isOneToOne: false
            referencedRelation: "emergency_incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_incident_merges_main_id_fkey"
            columns: ["main_id"]
            isOneToOne: false
            referencedRelation: "emergency_incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      address_audit_log: {
        Row: {
          action: string
          address_id: string | null
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          timestamp: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          address_id?: string | null
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          timestamp?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          address_id?: string | null
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "address_audit_log_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      address_requests: {
        Row: {
          approved_building_uac: string | null
          approved_unit: string | null
          address_type: string
          approved_address_id: string | null
          auto_verification_analysis: Json | null
          auto_verification_score: number | null
          auto_verified_at: string | null
          building: string | null
          city: string
          claimant_type: string
          country: string
          created_at: string
          description: string | null
          field_visit_at: string | null
          field_visit_by: string | null
          field_visit_latitude: number | null
          field_visit_longitude: number | null
          field_visit_photo_url: string | null
          field_visit_question: string | null
          field_visit_report: string | null
          field_visit_requested_at: string | null
          field_visit_requested_by: string | null
          field_visit_result: string | null
          field_visit_status: string | null
          flag_reason: string | null
          flagged: boolean
          flagged_at: string | null
          flagged_by: string | null
          id: string
          intended_occupant_id: string | null
          justification: string
          landmark: string | null
          latitude: number | null
          longitude: number | null
          neighbourhood: string | null
          photo_url: string | null
          proof_of_ownership_url: string | null
          proof_path: string | null
          requested_building_uac: string | null
          requested_unit: string | null
          region: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_notes: string | null
          rejection_reason: string | null
          request_type: string | null
          requester_id: string
          requires_manual_review: boolean | null
          resubmission_count: number | null
          resubmission_of: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          street: string | null
          updated_at: string
          verification_analysis: Json | null
          verification_recommendations: string[] | null
        }
        ComputedFields: never
        Insert: {
          approved_building_uac?: string | null
          approved_unit?: string | null
          address_type?: string
          approved_address_id?: string | null
          auto_verification_analysis?: Json | null
          auto_verification_score?: number | null
          auto_verified_at?: string | null
          building?: string | null
          city: string
          claimant_type?: string
          country: string
          created_at?: string
          description?: string | null
          field_visit_at?: string | null
          field_visit_by?: string | null
          field_visit_latitude?: number | null
          field_visit_longitude?: number | null
          field_visit_photo_url?: string | null
          field_visit_question?: string | null
          field_visit_report?: string | null
          field_visit_requested_at?: string | null
          field_visit_requested_by?: string | null
          field_visit_result?: string | null
          field_visit_status?: string | null
          flag_reason?: string | null
          flagged?: boolean
          flagged_at?: string | null
          flagged_by?: string | null
          id?: string
          intended_occupant_id?: string | null
          justification: string
          landmark?: string | null
          latitude?: number | null
          longitude?: number | null
          neighbourhood?: string | null
          photo_url?: string | null
          proof_of_ownership_url?: string | null
          proof_path?: string | null
          requested_building_uac?: string | null
          requested_unit?: string | null
          region: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          request_type?: string | null
          requester_id: string
          requires_manual_review?: boolean | null
          resubmission_count?: number | null
          resubmission_of?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          street?: string | null
          updated_at?: string
          verification_analysis?: Json | null
          verification_recommendations?: string[] | null
        }
        Update: {
          approved_building_uac?: string | null
          approved_unit?: string | null
          address_type?: string
          approved_address_id?: string | null
          auto_verification_analysis?: Json | null
          auto_verification_score?: number | null
          auto_verified_at?: string | null
          building?: string | null
          city?: string
          claimant_type?: string
          country?: string
          created_at?: string
          description?: string | null
          field_visit_at?: string | null
          field_visit_by?: string | null
          field_visit_latitude?: number | null
          field_visit_longitude?: number | null
          field_visit_photo_url?: string | null
          field_visit_question?: string | null
          field_visit_report?: string | null
          field_visit_requested_at?: string | null
          field_visit_requested_by?: string | null
          field_visit_result?: string | null
          field_visit_status?: string | null
          flag_reason?: string | null
          flagged?: boolean
          flagged_at?: string | null
          flagged_by?: string | null
          id?: string
          intended_occupant_id?: string | null
          justification?: string
          landmark?: string | null
          latitude?: number | null
          longitude?: number | null
          neighbourhood?: string | null
          photo_url?: string | null
          proof_of_ownership_url?: string | null
          proof_path?: string | null
          requested_building_uac?: string | null
          requested_unit?: string | null
          region?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          request_type?: string | null
          requester_id?: string
          requires_manual_review?: boolean | null
          resubmission_count?: number | null
          resubmission_of?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          street?: string | null
          updated_at?: string
          verification_analysis?: Json | null
          verification_recommendations?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "address_requests_approved_address_id_fkey"
            columns: ["approved_address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "address_requests_intended_occupant_id_fkey"
            columns: ["intended_occupant_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "address_requests_intended_occupant_id_fkey"
            columns: ["intended_occupant_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "address_requests_resubmission_of_fkey"
            columns: ["resubmission_of"]
            isOneToOne: false
            referencedRelation: "address_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      address_search_audit: {
        Row: {
          accessed_person_ids: string[] | null
          accessed_uacs: string[] | null
          id: string
          ip_address: unknown
          metadata: Json | null
          purpose_details: string | null
          results_count: number
          search_purpose: Database["public"]["Enums"]["search_purpose_type"]
          search_query: string
          searched_at: string
          searcher_user_id: string
          session_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accessed_person_ids?: string[] | null
          accessed_uacs?: string[] | null
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          purpose_details?: string | null
          results_count?: number
          search_purpose: Database["public"]["Enums"]["search_purpose_type"]
          search_query: string
          searched_at?: string
          searcher_user_id: string
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          accessed_person_ids?: string[] | null
          accessed_uacs?: string[] | null
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          purpose_details?: string | null
          results_count?: number
          search_purpose?: Database["public"]["Enums"]["search_purpose_type"]
          search_query?: string
          searched_at?: string
          searcher_user_id?: string
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      address_short_codes: {
        Row: {
          code: string
          created_at: string
          uac: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          uac: string
        }
        Update: {
          code?: string
          created_at?: string
          uac?: string
        }
        Relationships: []
      }
      address_units: {
        Row: {
          created_at: string
          id: string
          proposed_by: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          uac: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proposed_by?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          uac: string
          unit: string
        }
        Update: {
          created_at?: string
          id?: string
          proposed_by?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          uac?: string
          unit?: string
        }
        Relationships: []
      }
      addresses: {
        Row: {
          address_type: string
          authority_type: string | null
          building: string | null
          business_address_type:
            | Database["public"]["Enums"]["business_address_type"]
            | null
          city: string
          completeness_score: number | null
          country: string
          created_at: string
          created_by_authority: string | null
          creation_source: string | null
          description: string | null
          flag_reason: string | null
          flagged: boolean
          flagged_at: string | null
          flagged_by: string | null
          format_validation: Json | null
          id: string
          iso_compliance_score: number | null
          landmark: string | null
          latitude: number
          longitude: number
          neighbourhood: string | null
          photo_url: string | null
          public: boolean
          region: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_notes: string | null
          rejection_reason: string | null
          short_code: string | null
          street: string | null
          uac: string
          updated_at: string
          user_id: string | null
          verification_analysis: Json | null
          verification_recommendations: string[] | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          address_type?: string
          authority_type?: string | null
          building?: string | null
          business_address_type?:
            | Database["public"]["Enums"]["business_address_type"]
            | null
          city: string
          completeness_score?: number | null
          country: string
          created_at?: string
          created_by_authority?: string | null
          creation_source?: string | null
          description?: string | null
          flag_reason?: string | null
          flagged?: boolean
          flagged_at?: string | null
          flagged_by?: string | null
          format_validation?: Json | null
          id?: string
          iso_compliance_score?: number | null
          landmark?: string | null
          latitude: number
          longitude: number
          neighbourhood?: string | null
          photo_url?: string | null
          public?: boolean
          region: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          short_code?: string | null
          street?: string | null
          uac: string
          updated_at?: string
          user_id?: string | null
          verification_analysis?: Json | null
          verification_recommendations?: string[] | null
          verified?: boolean
        }
        Update: {
          address_type?: string
          authority_type?: string | null
          building?: string | null
          business_address_type?:
            | Database["public"]["Enums"]["business_address_type"]
            | null
          city?: string
          completeness_score?: number | null
          country?: string
          created_at?: string
          created_by_authority?: string | null
          creation_source?: string | null
          description?: string | null
          flag_reason?: string | null
          flagged?: boolean
          flagged_at?: string | null
          flagged_by?: string | null
          format_validation?: Json | null
          id?: string
          iso_compliance_score?: number | null
          landmark?: string | null
          latitude?: number
          longitude?: number
          neighbourhood?: string | null
          photo_url?: string | null
          public?: boolean
          region?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          short_code?: string | null
          street?: string | null
          uac?: string
          updated_at?: string
          user_id?: string | null
          verification_analysis?: Json | null
          verification_recommendations?: string[] | null
          verified?: boolean
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          service: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          service: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          service?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      authorized_verifiers: {
        Row: {
          authority_name: string
          authority_type: string
          authorization_document_url: string | null
          authorized_at: string | null
          authorized_by: string | null
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          jurisdiction: string
          license_number: string | null
          user_id: string
          verification_scope: string[]
        }
        ComputedFields: never
        Insert: {
          authority_name: string
          authority_type: string
          authorization_document_url?: string | null
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          jurisdiction?: string
          license_number?: string | null
          user_id: string
          verification_scope?: string[]
        }
        Update: {
          authority_name?: string
          authority_type?: string
          authorization_document_url?: string | null
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          jurisdiction?: string
          license_number?: string | null
          user_id?: string
          verification_scope?: string[]
        }
        Relationships: []
      }
      backup_acknowledgments: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string
          acknowledgment_type: string
          estimated_arrival_minutes: number | null
          id: string
          incident_id: string
          metadata: Json | null
          notes: string | null
          notification_id: string | null
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by: string
          acknowledgment_type: string
          estimated_arrival_minutes?: number | null
          id?: string
          incident_id: string
          metadata?: Json | null
          notes?: string | null
          notification_id?: string | null
          unit_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string
          acknowledgment_type?: string
          estimated_arrival_minutes?: number | null
          id?: string
          incident_id?: string
          metadata?: Json | null
          notes?: string | null
          notification_id?: string | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "backup_acknowledgments_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "emergency_incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "backup_acknowledgments_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "emergency_notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "backup_acknowledgments_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "emergency_units"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_metadata: {
        Row: {
          backup_id: string
          created_at: string | null
          format: string | null
          id: string
          record_counts: Json | null
          size_bytes: number | null
          status: string | null
          tables_included: string[]
          timestamp: string | null
        }
        ComputedFields: never
        Insert: {
          backup_id: string
          created_at?: string | null
          format?: string | null
          id?: string
          record_counts?: Json | null
          size_bytes?: number | null
          status?: string | null
          tables_included: string[]
          timestamp?: string | null
        }
        Update: {
          backup_id?: string
          created_at?: string | null
          format?: string | null
          id?: string
          record_counts?: Json | null
          size_bytes?: number | null
          status?: string | null
          tables_included?: string[]
          timestamp?: string | null
        }
        Relationships: []
      }
      bulk_import_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_count: number
          error_summary: Json | null
          file_name: string
          file_url: string | null
          id: string
          job_number: string
          processed_rows: number
          started_at: string | null
          status: Database["public"]["Enums"]["import_status"]
          success_count: number
          total_rows: number
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_count?: number
          error_summary?: Json | null
          file_name: string
          file_url?: string | null
          id?: string
          job_number: string
          processed_rows?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["import_status"]
          success_count?: number
          total_rows?: number
          uploaded_by: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_count?: number
          error_summary?: Json | null
          file_name?: string
          file_url?: string | null
          id?: string
          job_number?: string
          processed_rows?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["import_status"]
          success_count?: number
          total_rows?: number
          uploaded_by?: string
        }
        Relationships: []
      }
      bulk_import_orders: {
        Row: {
          error_message: string | null
          id: string
          import_job_id: string
          order_id: string | null
          processed_at: string | null
          raw_data: NonNullable<Json>
          row_number: number
          status: string
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          id?: string
          import_job_id: string
          order_id?: string | null
          processed_at?: string | null
          raw_data: NonNullable<Json>
          row_number: number
          status?: string
        }
        Update: {
          error_message?: string | null
          id?: string
          import_job_id?: string
          order_id?: string | null
          processed_at?: string | null
          raw_data?: NonNullable<Json>
          row_number?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulk_import_orders_import_job_id_fkey"
            columns: ["import_job_id"]
            isOneToOne: false
            referencedRelation: "bulk_import_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_import_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      car_permissions: {
        Row: {
          can_access_address_history: boolean | null
          can_manage_person_records: boolean | null
          can_merge_duplicate_persons: boolean | null
          can_review_citizen_addresses: boolean | null
          can_update_address_status: boolean | null
          can_verify_residency: boolean | null
          created_at: string | null
          created_by: string | null
          geographic_scope: string[] | null
          id: string
          jurisdiction_scope: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_access_address_history?: boolean | null
          can_manage_person_records?: boolean | null
          can_merge_duplicate_persons?: boolean | null
          can_review_citizen_addresses?: boolean | null
          can_update_address_status?: boolean | null
          can_verify_residency?: boolean | null
          created_at?: string | null
          created_by?: string | null
          geographic_scope?: string[] | null
          id?: string
          jurisdiction_scope?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          can_access_address_history?: boolean | null
          can_manage_person_records?: boolean | null
          can_merge_duplicate_persons?: boolean | null
          can_review_citizen_addresses?: boolean | null
          can_update_address_status?: boolean | null
          can_verify_residency?: boolean | null
          created_at?: string | null
          created_by?: string | null
          geographic_scope?: string[] | null
          id?: string
          jurisdiction_scope?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      car_quality_metrics: {
        Row: {
          address_coverage_by_region: Json | null
          average_verification_time_hours: number | null
          confirmed_addresses: number | null
          created_at: string | null
          date_measured: string | null
          duplicate_person_records: number | null
          id: string
          pending_verification_addresses: number | null
          quality_score_distribution: Json | null
          rejected_addresses: number | null
          total_citizen_addresses: number | null
        }
        ComputedFields: never
        Insert: {
          address_coverage_by_region?: Json | null
          average_verification_time_hours?: number | null
          confirmed_addresses?: number | null
          created_at?: string | null
          date_measured?: string | null
          duplicate_person_records?: number | null
          id?: string
          pending_verification_addresses?: number | null
          quality_score_distribution?: Json | null
          rejected_addresses?: number | null
          total_citizen_addresses?: number | null
        }
        Update: {
          address_coverage_by_region?: Json | null
          average_verification_time_hours?: number | null
          confirmed_addresses?: number | null
          created_at?: string | null
          date_measured?: string | null
          duplicate_person_records?: number | null
          id?: string
          pending_verification_addresses?: number | null
          quality_score_distribution?: Json | null
          rejected_addresses?: number | null
          total_citizen_addresses?: number | null
        }
        Relationships: []
      }
      cities: {
        Row: {
          created_at: string | null
          id: string
          name: string
          province_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          province_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          province_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cities_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
        ]
      }
      citizen_address: {
        Row: {
          address_kind: Database["public"]["Enums"]["address_kind"]
          created_at: string | null
          created_by: string | null
          declared_by_guardian: boolean
          dependent_id: string | null
          effective_from: string
          effective_to: string | null
          guardian_person_id: string | null
          household_group_id: string | null
          id: string
          notes: string | null
          occupant: Database["public"]["Enums"]["occupant_type"] | null
          person_id: string | null
          privacy_level: Database["public"]["Enums"]["address_privacy_level"]
          privacy_updated_at: string | null
          privacy_updated_by: string | null
          scope: Database["public"]["Enums"]["address_scope"]
          searchable_by_public: boolean
          source: string | null
          status: Database["public"]["Enums"]["address_status"] | null
          uac: string
          unit_uac: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address_kind?: Database["public"]["Enums"]["address_kind"]
          created_at?: string | null
          created_by?: string | null
          declared_by_guardian?: boolean
          dependent_id?: string | null
          effective_from?: string
          effective_to?: string | null
          guardian_person_id?: string | null
          household_group_id?: string | null
          id?: string
          notes?: string | null
          occupant?: Database["public"]["Enums"]["occupant_type"] | null
          person_id?: string | null
          privacy_level?: Database["public"]["Enums"]["address_privacy_level"]
          privacy_updated_at?: string | null
          privacy_updated_by?: string | null
          scope: Database["public"]["Enums"]["address_scope"]
          searchable_by_public?: boolean
          source?: string | null
          status?: Database["public"]["Enums"]["address_status"] | null
          uac: string
          unit_uac?: string | null
          updated_at?: string | null
        }
        Update: {
          address_kind?: Database["public"]["Enums"]["address_kind"]
          created_at?: string | null
          created_by?: string | null
          declared_by_guardian?: boolean
          dependent_id?: string | null
          effective_from?: string
          effective_to?: string | null
          guardian_person_id?: string | null
          household_group_id?: string | null
          id?: string
          notes?: string | null
          occupant?: Database["public"]["Enums"]["occupant_type"] | null
          person_id?: string | null
          privacy_level?: Database["public"]["Enums"]["address_privacy_level"]
          privacy_updated_at?: string | null
          privacy_updated_by?: string | null
          scope?: Database["public"]["Enums"]["address_scope"]
          searchable_by_public?: boolean
          source?: string | null
          status?: Database["public"]["Enums"]["address_status"] | null
          uac?: string
          unit_uac?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "citizen_address_dependent_id_fkey"
            columns: ["dependent_id"]
            isOneToOne: false
            referencedRelation: "household_dependents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_guardian_person_id_fkey"
            columns: ["guardian_person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_guardian_person_id_fkey"
            columns: ["guardian_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_household_group_id_fkey"
            columns: ["household_group_id"]
            isOneToOne: false
            referencedRelation: "household_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      citizen_address_event: {
        Row: {
          actor_id: string | null
          at: string | null
          citizen_address_id: string | null
          event_type: string
          id: string
          payload: Json | null
          person_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          at?: string | null
          citizen_address_id?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          person_id: string
        }
        Update: {
          actor_id?: string | null
          at?: string | null
          citizen_address_id?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "citizen_address_event_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "citizen_address"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_event_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "citizen_address_manual_review_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_event_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "citizen_address_with_details"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_event_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "current_citizen_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_event_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_event_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      cleanup_audit_log: {
        Row: {
          cleanup_type: string
          details: Json | null
          executed_at: string | null
          executed_by: string | null
          id: string
          records_anonymized: number | null
          records_archived: number | null
          records_deleted: number | null
        }
        ComputedFields: never
        Insert: {
          cleanup_type: string
          details?: Json | null
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          records_anonymized?: number | null
          records_archived?: number | null
          records_deleted?: number | null
        }
        Update: {
          cleanup_type?: string
          details?: Json | null
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          records_anonymized?: number | null
          records_archived?: number | null
          records_deleted?: number | null
        }
        Relationships: []
      }
      cod_transactions: {
        Row: {
          amount: number
          collected_at: string | null
          collected_by: string | null
          collection_status: Database["public"]["Enums"]["cod_status"]
          created_at: string
          currency: string
          id: string
          notes: string | null
          order_id: string
          payment_method: string | null
          receipt_number: string | null
          remittance_date: string | null
          remittance_reference: string | null
          remitted_to: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          collected_at?: string | null
          collected_by?: string | null
          collection_status?: Database["public"]["Enums"]["cod_status"]
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          order_id: string
          payment_method?: string | null
          receipt_number?: string | null
          remittance_date?: string | null
          remittance_reference?: string | null
          remitted_to?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          collected_at?: string | null
          collected_by?: string | null
          collection_status?: Database["public"]["Enums"]["cod_status"]
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          order_id?: string
          payment_method?: string | null
          receipt_number?: string | null
          remittance_date?: string | null
          remittance_reference?: string | null
          remitted_to?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cod_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      counter_payments: {
        Row: {
          amount: number
          currency: string
          id: string
          kind: string
          method: string
          order_id: string | null
          paid_until_after: string | null
          paid_until_before: string | null
          payer_name: string | null
          po_box_id: string | null
          post_office_id: string
          price: number
          receipt_number: string
          received_at: string
          received_by: string
          reference: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          waiver_reason: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          currency?: string
          id?: string
          kind: string
          method: string
          order_id?: string | null
          paid_until_after?: string | null
          paid_until_before?: string | null
          payer_name?: string | null
          po_box_id?: string | null
          post_office_id: string
          price: number
          receipt_number: string
          received_at?: string
          received_by: string
          reference?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          waiver_reason?: string | null
        }
        Update: {
          amount?: number
          currency?: string
          id?: string
          kind?: string
          method?: string
          order_id?: string | null
          paid_until_after?: string | null
          paid_until_before?: string | null
          payer_name?: string | null
          po_box_id?: string | null
          post_office_id?: string
          price?: number
          receipt_number?: string
          received_at?: string
          received_by?: string
          reference?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          waiver_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "counter_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "counter_payments_po_box_id_fkey"
            columns: ["po_box_id"]
            isOneToOne: false
            referencedRelation: "po_boxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "counter_payments_post_office_id_fkey"
            columns: ["post_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
        ]
      }
      counter_receipt_sequences: {
        Row: {
          last_number: number
          post_office_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          last_number?: number
          post_office_id: string
          year: number
        }
        Update: {
          last_number?: number
          post_office_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "counter_receipt_sequences_post_office_id_fkey"
            columns: ["post_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
        ]
      }
      coverage_analytics: {
        Row: {
          addresses_published: number | null
          addresses_registered: number | null
          addresses_verified: number | null
          city: string
          coverage_percentage: number | null
          created_at: string | null
          id: string
          last_updated: string | null
          publication_rate: number | null
          region: string
          total_buildings_estimated: number | null
          updated_at: string | null
          verification_rate: number | null
        }
        ComputedFields: never
        Insert: {
          addresses_published?: number | null
          addresses_registered?: number | null
          addresses_verified?: number | null
          city: string
          coverage_percentage?: number | null
          created_at?: string | null
          id?: string
          last_updated?: string | null
          publication_rate?: number | null
          region: string
          total_buildings_estimated?: number | null
          updated_at?: string | null
          verification_rate?: number | null
        }
        Update: {
          addresses_published?: number | null
          addresses_registered?: number | null
          addresses_verified?: number | null
          city?: string
          coverage_percentage?: number | null
          created_at?: string | null
          id?: string
          last_updated?: string | null
          publication_rate?: number | null
          region?: string
          total_buildings_estimated?: number | null
          updated_at?: string | null
          verification_rate?: number | null
        }
        Relationships: []
      }
      delivery_assignments: {
        Row: {
          acknowledged_at: string | null
          agent_id: string
          assigned_at: string
          assigned_by: string
          estimated_delivery_time: string | null
          id: string
          notes: string | null
          order_id: string
          route_sequence: number | null
          started_at: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          agent_id: string
          assigned_at?: string
          assigned_by: string
          estimated_delivery_time?: string | null
          id?: string
          notes?: string | null
          order_id: string
          route_sequence?: number | null
          started_at?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          agent_id?: string
          assigned_at?: string
          assigned_by?: string
          estimated_delivery_time?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          route_sequence?: number | null
          started_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_orders: {
        Row: {
          recipient_unit: string | null
          alternate_recipient_name: string | null
          alternate_recipient_phone: string | null
          cod_amount: number | null
          cod_required: boolean | null
          postage_paid_by: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          declared_value: number | null
          delivery_deadline: string | null
          delivery_office_id: string | null
          dimensions_cm: string | null
          id: string
          label_generated: boolean | null
          notes: string | null
          notification_count: number | null
          order_number: string
          origin_office_id: string | null
          package_type: Database["public"]["Enums"]["package_type"]
          preferred_time_window:
            | Database["public"]["Enums"]["time_window"]
            | null
          priority_level: number
          recipient_address_uac: string | null
          recipient_email: string | null
          recipient_name: string
          recipient_phone: string | null
          recipient_po_box_id: string | null
          requires_id_verification: boolean | null
          requires_signature: boolean | null
          safe_drop_authorized: boolean | null
          safe_drop_location: string | null
          scheduled_date: string | null
          sender_address_uac: string | null
          sender_branch: string | null
          sender_name: string
          sender_phone: string | null
          special_instructions: string | null
          status: Database["public"]["Enums"]["delivery_status"]
          updated_at: string
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          recipient_unit?: string | null
          alternate_recipient_name?: string | null
          alternate_recipient_phone?: string | null
          cod_amount?: number | null
          cod_required?: boolean | null
          postage_paid_by?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by: string
          declared_value?: number | null
          delivery_deadline?: string | null
          delivery_office_id?: string | null
          dimensions_cm?: string | null
          id?: string
          label_generated?: boolean | null
          notes?: string | null
          notification_count?: number | null
          order_number?: string
          origin_office_id?: string | null
          package_type?: Database["public"]["Enums"]["package_type"]
          preferred_time_window?:
            | Database["public"]["Enums"]["time_window"]
            | null
          priority_level?: number
          recipient_address_uac?: string | null
          recipient_email?: string | null
          recipient_name: string
          recipient_phone?: string | null
          recipient_po_box_id?: string | null
          requires_id_verification?: boolean | null
          requires_signature?: boolean | null
          safe_drop_authorized?: boolean | null
          safe_drop_location?: string | null
          scheduled_date?: string | null
          sender_address_uac?: string | null
          sender_branch?: string | null
          sender_name: string
          sender_phone?: string | null
          special_instructions?: string | null
          status?: Database["public"]["Enums"]["delivery_status"]
          updated_at?: string
          weight_grams?: number | null
        }
        Update: {
          recipient_unit?: string | null
          alternate_recipient_name?: string | null
          alternate_recipient_phone?: string | null
          cod_amount?: number | null
          cod_required?: boolean | null
          postage_paid_by?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          declared_value?: number | null
          delivery_deadline?: string | null
          delivery_office_id?: string | null
          dimensions_cm?: string | null
          id?: string
          label_generated?: boolean | null
          notes?: string | null
          notification_count?: number | null
          order_number?: string
          origin_office_id?: string | null
          package_type?: Database["public"]["Enums"]["package_type"]
          preferred_time_window?:
            | Database["public"]["Enums"]["time_window"]
            | null
          priority_level?: number
          recipient_address_uac?: string | null
          recipient_email?: string | null
          recipient_name?: string
          recipient_phone?: string | null
          recipient_po_box_id?: string | null
          requires_id_verification?: boolean | null
          requires_signature?: boolean | null
          safe_drop_authorized?: boolean | null
          safe_drop_location?: string | null
          scheduled_date?: string | null
          sender_address_uac?: string | null
          sender_branch?: string | null
          sender_name?: string
          sender_phone?: string | null
          special_instructions?: string | null
          status?: Database["public"]["Enums"]["delivery_status"]
          updated_at?: string
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_orders_delivery_office_id_fkey"
            columns: ["delivery_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_orders_origin_office_id_fkey"
            columns: ["origin_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_orders_recipient_po_box_id_fkey"
            columns: ["recipient_po_box_id"]
            isOneToOne: false
            referencedRelation: "po_boxes"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_preferences: {
        Row: {
          address_uac: string
          allow_neighbor_delivery: boolean | null
          alternate_recipient_authorized: boolean | null
          alternate_recipient_name: string | null
          alternate_recipient_phone: string | null
          created_at: string
          hold_at_post_office: boolean | null
          id: string
          notification_email: boolean | null
          notification_push: boolean | null
          notification_sms: boolean | null
          preferred_post_office_id: string | null
          preferred_time_window:
            | Database["public"]["Enums"]["time_window"]
            | null
          safe_drop_authorized: boolean | null
          safe_drop_location: string | null
          special_instructions: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_uac: string
          allow_neighbor_delivery?: boolean | null
          alternate_recipient_authorized?: boolean | null
          alternate_recipient_name?: string | null
          alternate_recipient_phone?: string | null
          created_at?: string
          hold_at_post_office?: boolean | null
          id?: string
          notification_email?: boolean | null
          notification_push?: boolean | null
          notification_sms?: boolean | null
          preferred_post_office_id?: string | null
          preferred_time_window?:
            | Database["public"]["Enums"]["time_window"]
            | null
          safe_drop_authorized?: boolean | null
          safe_drop_location?: string | null
          special_instructions?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_uac?: string
          allow_neighbor_delivery?: boolean | null
          alternate_recipient_authorized?: boolean | null
          alternate_recipient_name?: string | null
          alternate_recipient_phone?: string | null
          created_at?: string
          hold_at_post_office?: boolean | null
          id?: string
          notification_email?: boolean | null
          notification_push?: boolean | null
          notification_sms?: boolean | null
          preferred_post_office_id?: string | null
          preferred_time_window?:
            | Database["public"]["Enums"]["time_window"]
            | null
          safe_drop_authorized?: boolean | null
          safe_drop_location?: string | null
          special_instructions?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_preferences_preferred_post_office_id_fkey"
            columns: ["preferred_post_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_proof: {
        Row: {
          captured_at: string
          captured_by: string
          id: string
          latitude: number | null
          longitude: number | null
          notes: string | null
          order_id: string
          photo_url: string | null
          proof_type: string
          received_by_name: string | null
          recipient_id_last_digits: string | null
          recipient_id_type: string | null
          relationship_to_recipient: string | null
          signature_data: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          captured_by: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          order_id: string
          photo_url?: string | null
          proof_type: string
          received_by_name?: string | null
          recipient_id_last_digits?: string | null
          recipient_id_type?: string | null
          relationship_to_recipient?: string | null
          signature_data?: string | null
        }
        Update: {
          captured_at?: string
          captured_by?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          order_id?: string
          photo_url?: string | null
          proof_type?: string
          received_by_name?: string | null
          recipient_id_last_digits?: string | null
          recipient_id_type?: string | null
          relationship_to_recipient?: string | null
          signature_data?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_proof_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_status_logs: {
        Row: {
          changed_at: string
          changed_by: string
          id: string
          latitude: number | null
          location_accuracy: number | null
          longitude: number | null
          new_status: Database["public"]["Enums"]["delivery_status"]
          notes: string | null
          order_id: string
          previous_status: Database["public"]["Enums"]["delivery_status"] | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by: string
          id?: string
          latitude?: number | null
          location_accuracy?: number | null
          longitude?: number | null
          new_status: Database["public"]["Enums"]["delivery_status"]
          notes?: string | null
          order_id: string
          previous_status?:
            | Database["public"]["Enums"]["delivery_status"]
            | null
          reason?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string
          id?: string
          latitude?: number | null
          location_accuracy?: number | null
          longitude?: number | null
          new_status?: Database["public"]["Enums"]["delivery_status"]
          notes?: string | null
          order_id?: string
          previous_status?:
            | Database["public"]["Enums"]["delivery_status"]
            | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_status_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      dependent_authorization_audit: {
        Row: {
          action: string
          dependent_id: string
          details: Json | null
          id: string
          ip_address: string | null
          performed_by: string
          timestamp: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          dependent_id: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          performed_by: string
          timestamp?: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          dependent_id?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          performed_by?: string
          timestamp?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dependent_authorization_audit_dependent_id_fkey"
            columns: ["dependent_id"]
            isOneToOne: false
            referencedRelation: "household_dependents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_verification_audit: {
        Row: {
          action: string
          document_hash: string
          id: string
          notes: string | null
          performed_by: string
          timestamp: string
          verification_details: Json | null
          verification_id: string | null
          verification_method: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          document_hash: string
          id?: string
          notes?: string | null
          performed_by: string
          timestamp?: string
          verification_details?: Json | null
          verification_id?: string | null
          verification_method?: string | null
        }
        Update: {
          action?: string
          document_hash?: string
          id?: string
          notes?: string | null
          performed_by?: string
          timestamp?: string
          verification_details?: Json | null
          verification_id?: string | null
          verification_method?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_verification_audit_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "residency_ownership_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_incident_logs: {
        Row: {
          service: string | null
          action: string
          details: Json | null
          id: string
          incident_id: string
          timestamp: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          service?: string | null
          action: string
          details?: Json | null
          id?: string
          incident_id: string
          timestamp?: string
          user_id: string
        }
        Update: {
          service?: string | null
          action?: string
          details?: Json | null
          id?: string
          incident_id?: string
          timestamp?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_incident_logs_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "emergency_incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_incidents: {
        Row: {
          backup_service: string | null
          hazards: string[]
          unit_progress: Json
          attended_services: string[]
          services: string[]
          incident_unit: string | null
          merged_at: string | null
          merged_by: string | null
          merged_into_id: string | null
          assigned_operator_id: string | null
          assigned_units: string[] | null
          backup_approved_at: string | null
          backup_approved_by: string | null
          backup_denied_reason: string | null
          backup_request_status: string | null
          backup_requested: boolean | null
          backup_requested_at: string | null
          backup_requesting_unit: string | null
          backup_urgency_level: number | null
          city: string | null
          closed_at: string | null
          country: string | null
          created_at: string
          dispatch_system_id: string | null
          dispatched_at: string | null
          dispatcher_notes: string | null
          emergency_type: string
          encrypted_address: string | null
          encrypted_contact_info: string | null
          encrypted_latitude: string | null
          encrypted_longitude: string | null
          encrypted_message: string
          external_case_id: string | null
          field_notes: string | null
          id: string
          incident_message: string | null
          incident_number: string
          incident_uac: string | null
          is_officer_down: boolean | null
          language_code: string | null
          location_accuracy: number | null
          location_address: string | null
          location_latitude: number | null
          location_longitude: number | null
          officer_down_at: string | null
          priority_level: number
          region: string | null
          reported_at: string
          reporter_contact_info: string | null
          reporter_id: string | null
          resolved_at: string | null
          responded_at: string | null
          status: string
          street: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          backup_service?: string | null
          hazards?: string[]
          unit_progress?: Json
          attended_services?: string[]
          services?: string[]
          incident_unit?: string | null
          merged_at?: string | null
          merged_by?: string | null
          merged_into_id?: string | null
          assigned_operator_id?: string | null
          assigned_units?: string[] | null
          backup_approved_at?: string | null
          backup_approved_by?: string | null
          backup_denied_reason?: string | null
          backup_request_status?: string | null
          backup_requested?: boolean | null
          backup_requested_at?: string | null
          backup_requesting_unit?: string | null
          backup_urgency_level?: number | null
          city?: string | null
          closed_at?: string | null
          country?: string | null
          created_at?: string
          dispatch_system_id?: string | null
          dispatched_at?: string | null
          dispatcher_notes?: string | null
          emergency_type: string
          encrypted_address?: string | null
          encrypted_contact_info?: string | null
          encrypted_latitude?: string | null
          encrypted_longitude?: string | null
          encrypted_message: string
          external_case_id?: string | null
          field_notes?: string | null
          id?: string
          incident_message?: string | null
          incident_number: string
          incident_uac?: string | null
          is_officer_down?: boolean | null
          language_code?: string | null
          location_accuracy?: number | null
          location_address?: string | null
          location_latitude?: number | null
          location_longitude?: number | null
          officer_down_at?: string | null
          priority_level?: number
          region?: string | null
          reported_at?: string
          reporter_contact_info?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          responded_at?: string | null
          status?: string
          street?: string | null
          updated_at?: string
        }
        Update: {
          backup_service?: string | null
          hazards?: string[]
          unit_progress?: Json
          attended_services?: string[]
          services?: string[]
          incident_unit?: string | null
          merged_at?: string | null
          merged_by?: string | null
          merged_into_id?: string | null
          assigned_operator_id?: string | null
          assigned_units?: string[] | null
          backup_approved_at?: string | null
          backup_approved_by?: string | null
          backup_denied_reason?: string | null
          backup_request_status?: string | null
          backup_requested?: boolean | null
          backup_requested_at?: string | null
          backup_requesting_unit?: string | null
          backup_urgency_level?: number | null
          city?: string | null
          closed_at?: string | null
          country?: string | null
          created_at?: string
          dispatch_system_id?: string | null
          dispatched_at?: string | null
          dispatcher_notes?: string | null
          emergency_type?: string
          encrypted_address?: string | null
          encrypted_contact_info?: string | null
          encrypted_latitude?: string | null
          encrypted_longitude?: string | null
          encrypted_message?: string
          external_case_id?: string | null
          field_notes?: string | null
          id?: string
          incident_message?: string | null
          incident_number?: string
          incident_uac?: string | null
          is_officer_down?: boolean | null
          language_code?: string | null
          location_accuracy?: number | null
          location_address?: string | null
          location_latitude?: number | null
          location_longitude?: number | null
          officer_down_at?: string | null
          priority_level?: number
          region?: string | null
          reported_at?: string
          reporter_contact_info?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          responded_at?: string | null
          status?: string
          street?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      emergency_notifications: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          incident_id: string | null
          message: string
          metadata: Json | null
          priority_level: number
          read: boolean
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          incident_id?: string | null
          message: string
          metadata?: Json | null
          priority_level?: number
          read?: boolean
          read_at?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          incident_id?: string | null
          message?: string
          metadata?: Json | null
          priority_level?: number
          read?: boolean
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      emergency_operator_sessions: {
        Row: {
          active_incidents: string[] | null
          created_at: string
          id: string
          operator_id: string
          session_end: string | null
          session_start: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_incidents?: string[] | null
          created_at?: string
          id?: string
          operator_id: string
          session_end?: string | null
          session_start?: string
          status?: string
          updated_at?: string
        }
        Update: {
          active_incidents?: string[] | null
          created_at?: string
          id?: string
          operator_id?: string
          session_end?: string | null
          session_start?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      emergency_unit_members: {
        Row: {
          id: string
          is_lead: boolean
          joined_at: string
          officer_id: string
          role: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_lead?: boolean
          joined_at?: string
          officer_id: string
          role?: string
          unit_id: string
        }
        Update: {
          id?: string
          is_lead?: boolean
          joined_at?: string
          officer_id?: string
          role?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_unit_members_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "emergency_unit_members_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "emergency_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_emergency_unit_members_officer_id"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      emergency_units: {
        Row: {
          service: string
          coverage_city: string | null
          coverage_region: string | null
          created_at: string
          current_location: string | null
          heading: number | null
          id: string
          location_accuracy: number | null
          location_latitude: number | null
          location_longitude: number | null
          location_updated_at: string | null
          radio_frequency: string | null
          status: string
          unit_code: string
          unit_name: string
          unit_type: string
          updated_at: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          service?: string
          coverage_city?: string | null
          coverage_region?: string | null
          created_at?: string
          current_location?: string | null
          heading?: number | null
          id?: string
          location_accuracy?: number | null
          location_latitude?: number | null
          location_longitude?: number | null
          location_updated_at?: string | null
          radio_frequency?: string | null
          status?: string
          unit_code: string
          unit_name: string
          unit_type?: string
          updated_at?: string
          vehicle_id?: string | null
        }
        Update: {
          service?: string
          coverage_city?: string | null
          coverage_region?: string | null
          created_at?: string
          current_location?: string | null
          heading?: number | null
          id?: string
          location_accuracy?: number | null
          location_latitude?: number | null
          location_longitude?: number | null
          location_updated_at?: string | null
          radio_frequency?: string | null
          status?: string
          unit_code?: string
          unit_name?: string
          unit_type?: string
          updated_at?: string
          vehicle_id?: string | null
        }
        Relationships: []
      }
      external_systems: {
        Row: {
          authentication: string
          configuration: Json | null
          created_at: string | null
          created_by: string | null
          enabled: boolean
          endpoint: string
          id: string
          last_sync: string | null
          name: string
          status: string
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          authentication: string
          configuration?: Json | null
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean
          endpoint: string
          id?: string
          last_sync?: string | null
          name: string
          status?: string
          type: string
          updated_at?: string | null
        }
        Update: {
          authentication?: string
          configuration?: Json | null
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean
          endpoint?: string
          id?: string
          last_sync?: string | null
          name?: string
          status?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      household_activity_audit: {
        Row: {
          action: string
          details: Json | null
          household_group_id: string
          id: string
          performed_by: string
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          action: string
          details?: Json | null
          household_group_id: string
          id?: string
          performed_by: string
          timestamp?: string
        }
        Update: {
          action?: string
          details?: Json | null
          household_group_id?: string
          id?: string
          performed_by?: string
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_activity_audit_household_group_id_fkey"
            columns: ["household_group_id"]
            isOneToOne: false
            referencedRelation: "household_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      home_visits: {
        Row: {
          id: string
          unit_id: string | null
          verification_id: string | null
          citizen_address_id: string | null
          question: string
          requested_by: string | null
          requested_at: string
          status: string
          visited_by: string | null
          visited_at: string | null
          result: string | null
          report: string | null
          latitude: number | null
          longitude: number | null
          photo_path: string | null
        }
        Insert: never
        Update: never
        Relationships: []
      }
      household_dependents: {
        Row: {
          birth_certificate_number: string | null
          claimed_account_user_id: string | null
          claimed_own_account: boolean
          created_at: string
          created_by: string
          date_of_birth: string
          dependency_reason: string | null
          dependent_type: Database["public"]["Enums"]["dependent_type_enum"]
          disability_certificate_number: string | null
          expected_dependency_end_date: string | null
          full_name: string
          gender: string | null
          guardian_person_id: string
          guardian_user_id: string
          health_card_number: string | null
          id: string
          is_active: boolean
          notes: string | null
          notified_at_18: string | null
          reached_majority_age: boolean
          relationship_to_guardian: Database["public"]["Enums"]["dependent_relationship"]
          school_id_number: string | null
          student_enrollment_number: string | null
          university_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_certificate_number?: string | null
          claimed_account_user_id?: string | null
          claimed_own_account?: boolean
          created_at?: string
          created_by: string
          date_of_birth: string
          dependency_reason?: string | null
          dependent_type?: Database["public"]["Enums"]["dependent_type_enum"]
          disability_certificate_number?: string | null
          expected_dependency_end_date?: string | null
          full_name: string
          gender?: string | null
          guardian_person_id: string
          guardian_user_id: string
          health_card_number?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          notified_at_18?: string | null
          reached_majority_age?: boolean
          relationship_to_guardian: Database["public"]["Enums"]["dependent_relationship"]
          school_id_number?: string | null
          student_enrollment_number?: string | null
          university_name?: string | null
          updated_at?: string
        }
        Update: {
          birth_certificate_number?: string | null
          claimed_account_user_id?: string | null
          claimed_own_account?: boolean
          created_at?: string
          created_by?: string
          date_of_birth?: string
          dependency_reason?: string | null
          dependent_type?: Database["public"]["Enums"]["dependent_type_enum"]
          disability_certificate_number?: string | null
          expected_dependency_end_date?: string | null
          full_name?: string
          gender?: string | null
          guardian_person_id?: string
          guardian_user_id?: string
          health_card_number?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          notified_at_18?: string | null
          reached_majority_age?: boolean
          relationship_to_guardian?: Database["public"]["Enums"]["dependent_relationship"]
          school_id_number?: string | null
          student_enrollment_number?: string | null
          university_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_dependents_guardian_person_id_fkey"
            columns: ["guardian_person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_dependents_guardian_person_id_fkey"
            columns: ["guardian_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      household_groups: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          household_head_person_id: string
          household_head_user_id: string
          household_name: string
          household_status: Database["public"]["Enums"]["household_status_enum"]
          household_succession_date: string | null
          id: string
          is_active: boolean
          previous_household_id: string | null
          primary_uac: string
          primary_unit_uac: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
          verified_by_car: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          household_head_person_id: string
          household_head_user_id: string
          household_name: string
          household_status?: Database["public"]["Enums"]["household_status_enum"]
          household_succession_date?: string | null
          id?: string
          is_active?: boolean
          previous_household_id?: string | null
          primary_uac: string
          primary_unit_uac?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
          verified_by_car?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          household_head_person_id?: string
          household_head_user_id?: string
          household_name?: string
          household_status?: Database["public"]["Enums"]["household_status_enum"]
          household_succession_date?: string | null
          id?: string
          is_active?: boolean
          previous_household_id?: string | null
          primary_uac?: string
          primary_unit_uac?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
          verified_by_car?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "household_groups_household_head_person_id_fkey"
            columns: ["household_head_person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_groups_household_head_person_id_fkey"
            columns: ["household_head_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_groups_previous_household_id_fkey"
            columns: ["previous_household_id"]
            isOneToOne: false
            referencedRelation: "household_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          added_at: string
          added_by: string
          custody_schedule: Json | null
          custody_type: Database["public"]["Enums"]["custody_type_enum"] | null
          dependent_id: string | null
          household_group_id: string
          household_role: Database["public"]["Enums"]["household_role_enum"]
          id: string
          is_primary_household: boolean
          is_primary_resident: boolean
          membership_status: Database["public"]["Enums"]["membership_status_enum"]
          moved_in_date: string | null
          moved_out_date: string | null
          notes: string | null
          person_id: string | null
          relationship_to_head: Database["public"]["Enums"]["household_member_role"]
          residence_percentage: number | null
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by: string
          custody_schedule?: Json | null
          custody_type?: Database["public"]["Enums"]["custody_type_enum"] | null
          dependent_id?: string | null
          household_group_id: string
          household_role?: Database["public"]["Enums"]["household_role_enum"]
          id?: string
          is_primary_household?: boolean
          is_primary_resident?: boolean
          membership_status?: Database["public"]["Enums"]["membership_status_enum"]
          moved_in_date?: string | null
          moved_out_date?: string | null
          notes?: string | null
          person_id?: string | null
          relationship_to_head: Database["public"]["Enums"]["household_member_role"]
          residence_percentage?: number | null
        }
        Update: {
          added_at?: string
          added_by?: string
          custody_schedule?: Json | null
          custody_type?: Database["public"]["Enums"]["custody_type_enum"] | null
          dependent_id?: string | null
          household_group_id?: string
          household_role?: Database["public"]["Enums"]["household_role_enum"]
          id?: string
          is_primary_household?: boolean
          is_primary_resident?: boolean
          membership_status?: Database["public"]["Enums"]["membership_status_enum"]
          moved_in_date?: string | null
          moved_out_date?: string | null
          notes?: string | null
          person_id?: string | null
          relationship_to_head?: Database["public"]["Enums"]["household_member_role"]
          residence_percentage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "household_members_dependent_id_fkey"
            columns: ["dependent_id"]
            isOneToOne: false
            referencedRelation: "household_dependents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_household_group_id_fkey"
            columns: ["household_group_id"]
            isOneToOne: false
            referencedRelation: "household_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      incident_evidence: {
        Row: {
          service: string | null
          captured_at: string
          created_at: string
          description: string | null
          file_path: string
          file_type: string | null
          id: string
          incident_id: string
          location_latitude: number | null
          location_longitude: number | null
          officer_id: string
        }
        ComputedFields: never
        Insert: {
          service?: string | null
          captured_at?: string
          created_at?: string
          description?: string | null
          file_path: string
          file_type?: string | null
          id?: string
          incident_id: string
          location_latitude?: number | null
          location_longitude?: number | null
          officer_id: string
        }
        Update: {
          service?: string | null
          captured_at?: string
          created_at?: string
          description?: string | null
          file_path?: string
          file_type?: string | null
          id?: string
          incident_id?: string
          location_latitude?: number | null
          location_longitude?: number | null
          officer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incident_evidence_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "emergency_incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_api_keys: {
        Row: {
          created_at: string | null
          created_by: string | null
          enabled: boolean
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used: string | null
          name: string
          permissions: Json | null
          rate_limit: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used?: string | null
          name: string
          permissions?: Json | null
          rate_limit?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used?: string | null
          name?: string
          permissions?: Json | null
          rate_limit?: number | null
        }
        Relationships: []
      }
      integration_health_metrics: {
        Row: {
          avg_response_time_ms: number | null
          created_at: string | null
          endpoint: string
          id: string
          last_check: string | null
          metadata: Json | null
          requests_last_24h: number | null
          status: string
          uptime_percentage: number | null
        }
        ComputedFields: never
        Insert: {
          avg_response_time_ms?: number | null
          created_at?: string | null
          endpoint: string
          id?: string
          last_check?: string | null
          metadata?: Json | null
          requests_last_24h?: number | null
          status?: string
          uptime_percentage?: number | null
        }
        Update: {
          avg_response_time_ms?: number | null
          created_at?: string | null
          endpoint?: string
          id?: string
          last_check?: string | null
          metadata?: Json | null
          requests_last_24h?: number | null
          status?: string
          uptime_percentage?: number | null
        }
        Relationships: []
      }
      international_items: {
        Row: {
          contents: string
          customs_decided_at: string | null
          customs_decided_by: string | null
          customs_note: string | null
          customs_reference: string | null
          customs_status: string
          declared_currency: string
          declared_value: number | null
          duty_amount: number | null
          order_id: string
          origin_country: string
          received_at: string
          received_by: string
          received_office_id: string
          tracking_number: string
        }
        ComputedFields: never
        Insert: {
          contents: string
          customs_decided_at?: string | null
          customs_decided_by?: string | null
          customs_note?: string | null
          customs_reference?: string | null
          customs_status: string
          declared_currency?: string
          declared_value?: number | null
          duty_amount?: number | null
          order_id: string
          origin_country: string
          received_at?: string
          received_by: string
          received_office_id: string
          tracking_number: string
        }
        Update: {
          contents?: string
          customs_decided_at?: string | null
          customs_decided_by?: string | null
          customs_note?: string | null
          customs_reference?: string | null
          customs_status?: string
          declared_currency?: string
          declared_value?: number | null
          duty_amount?: number | null
          order_id?: string
          origin_country?: string
          received_at?: string
          received_by?: string
          received_office_id?: string
          tracking_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "international_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "international_items_received_office_id_fkey"
            columns: ["received_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_compliance_framework: {
        Row: {
          applicable_laws: string[]
          consent_requirements: string[]
          created_at: string
          cross_border_restrictions: Json | null
          data_retention_period: number
          effective_from: string
          effective_until: string | null
          id: string
          is_active: boolean
          jurisdiction: string
          notification_requirements: string[]
          privacy_regulations: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicable_laws?: string[]
          consent_requirements?: string[]
          created_at?: string
          cross_border_restrictions?: Json | null
          data_retention_period?: number
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean
          jurisdiction?: string
          notification_requirements?: string[]
          privacy_regulations?: string[]
          updated_at?: string
        }
        Update: {
          applicable_laws?: string[]
          consent_requirements?: string[]
          created_at?: string
          cross_border_restrictions?: Json | null
          data_retention_period?: number
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean
          jurisdiction?: string
          notification_requirements?: string[]
          privacy_regulations?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      nar_authorities: {
        Row: {
          authority_level: string
          authorized_at: string | null
          authorized_by: string | null
          can_create_addresses: boolean | null
          can_update_addresses: boolean | null
          can_verify_addresses: boolean | null
          created_at: string | null
          id: string
          is_active: boolean | null
          jurisdiction_city: string | null
          jurisdiction_region: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          authority_level: string
          authorized_at?: string | null
          authorized_by?: string | null
          can_create_addresses?: boolean | null
          can_update_addresses?: boolean | null
          can_verify_addresses?: boolean | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          jurisdiction_city?: string | null
          jurisdiction_region?: string | null
          user_id: string
        }
        Update: {
          authority_level?: string
          authorized_at?: string | null
          authorized_by?: string | null
          can_create_addresses?: boolean | null
          can_update_addresses?: boolean | null
          can_verify_addresses?: boolean | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          jurisdiction_city?: string | null
          jurisdiction_region?: string | null
          user_id?: string
        }
        Relationships: []
      }
      nar_creation_log: {
        Row: {
          address_id: string
          approved_by: string | null
          created_at: string | null
          created_by: string
          creation_method: string
          id: string
          source_data: Json | null
          validation_results: Json | null
        }
        ComputedFields: never
        Insert: {
          address_id: string
          approved_by?: string | null
          created_at?: string | null
          created_by: string
          creation_method: string
          id?: string
          source_data?: Json | null
          validation_results?: Json | null
        }
        Update: {
          address_id?: string
          approved_by?: string | null
          created_at?: string | null
          created_by?: string
          creation_method?: string
          id?: string
          source_data?: Json | null
          validation_results?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "nar_creation_log_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_addresses: {
        Row: {
          address_unit: string | null
          address_id: string | null
          appointment_required: boolean | null
          authority_type: string | null
          business_address_type: Database["public"]["Enums"]["business_address_type"]
          business_category: Database["public"]["Enums"]["business_category"]
          business_registration_number: string | null
          business_status: string | null
          closure_date: string | null
          created_at: string | null
          created_by: string | null
          customer_capacity: number | null
          employee_count: number | null
          id: string
          is_public_service: boolean | null
          languages_spoken: string[] | null
          license_expiry_date: string | null
          operating_hours: Json | null
          organization_name: string
          parking_available: boolean | null
          parking_capacity: number | null
          primary_contact_email: string | null
          primary_contact_name: string | null
          primary_contact_phone: string | null
          public_transport_access: string[] | null
          publicly_visible: boolean | null
          relocation_address_id: string | null
          seasonal_hours: Json | null
          seasonal_operation: boolean | null
          secondary_contact_phone: string | null
          services_offered: string[] | null
          show_contact_info: boolean | null
          show_on_maps: boolean | null
          tax_identification_number: string | null
          updated_at: string | null
          verification_document_url: string | null
          verified_at: string | null
          verified_by_authority: string | null
          website_url: string | null
          wheelchair_accessible: boolean | null
        }
        ComputedFields: never
        Insert: {
          address_unit?: string | null
          address_id?: string | null
          appointment_required?: boolean | null
          authority_type?: string | null
          business_address_type?: Database["public"]["Enums"]["business_address_type"]
          business_category: Database["public"]["Enums"]["business_category"]
          business_registration_number?: string | null
          business_status?: string | null
          closure_date?: string | null
          created_at?: string | null
          created_by?: string | null
          customer_capacity?: number | null
          employee_count?: number | null
          id?: string
          is_public_service?: boolean | null
          languages_spoken?: string[] | null
          license_expiry_date?: string | null
          operating_hours?: Json | null
          organization_name: string
          parking_available?: boolean | null
          parking_capacity?: number | null
          primary_contact_email?: string | null
          primary_contact_name?: string | null
          primary_contact_phone?: string | null
          public_transport_access?: string[] | null
          publicly_visible?: boolean | null
          relocation_address_id?: string | null
          seasonal_hours?: Json | null
          seasonal_operation?: boolean | null
          secondary_contact_phone?: string | null
          services_offered?: string[] | null
          show_contact_info?: boolean | null
          show_on_maps?: boolean | null
          tax_identification_number?: string | null
          updated_at?: string | null
          verification_document_url?: string | null
          verified_at?: string | null
          verified_by_authority?: string | null
          website_url?: string | null
          wheelchair_accessible?: boolean | null
        }
        Update: {
          address_unit?: string | null
          address_id?: string | null
          appointment_required?: boolean | null
          authority_type?: string | null
          business_address_type?: Database["public"]["Enums"]["business_address_type"]
          business_category?: Database["public"]["Enums"]["business_category"]
          business_registration_number?: string | null
          business_status?: string | null
          closure_date?: string | null
          created_at?: string | null
          created_by?: string | null
          customer_capacity?: number | null
          employee_count?: number | null
          id?: string
          is_public_service?: boolean | null
          languages_spoken?: string[] | null
          license_expiry_date?: string | null
          operating_hours?: Json | null
          organization_name?: string
          parking_available?: boolean | null
          parking_capacity?: number | null
          primary_contact_email?: string | null
          primary_contact_name?: string | null
          primary_contact_phone?: string | null
          public_transport_access?: string[] | null
          publicly_visible?: boolean | null
          relocation_address_id?: string | null
          seasonal_hours?: Json | null
          seasonal_operation?: boolean | null
          secondary_contact_phone?: string | null
          services_offered?: string[] | null
          show_contact_info?: boolean | null
          show_on_maps?: boolean | null
          tax_identification_number?: string | null
          updated_at?: string | null
          verification_document_url?: string | null
          verified_at?: string | null
          verified_by_authority?: string | null
          website_url?: string | null
          wheelchair_accessible?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_addresses_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_addresses_relocation_address_id_fkey"
            columns: ["relocation_address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      person: {
        Row: {
          auth_user_id: string | null
          created_at: string | null
          id: string
          is_protected_class: boolean
          national_id: string | null
          protection_reason: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string | null
          id?: string
          is_protected_class?: boolean
          national_id?: string | null
          protection_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string | null
          id?: string
          is_protected_class?: boolean
          national_id?: string | null
          protection_reason?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pickup_requests: {
        Row: {
          assigned_agent_id: string | null
          assigned_at: string | null
          assigned_by: string | null
          completed_at: string | null
          contact_email: string | null
          contact_name: string
          contact_phone: string | null
          created_at: string
          estimated_weight_grams: number | null
          id: string
          package_count: number | null
          package_description: string | null
          pickup_address_uac: string
          pickup_notes: string | null
          preferred_date: string
          preferred_time_window:
            | Database["public"]["Enums"]["time_window"]
            | null
          proof_photo_url: string | null
          request_number: string
          requester_id: string
          status: Database["public"]["Enums"]["pickup_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_agent_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          completed_at?: string | null
          contact_email?: string | null
          contact_name: string
          contact_phone?: string | null
          created_at?: string
          estimated_weight_grams?: number | null
          id?: string
          package_count?: number | null
          package_description?: string | null
          pickup_address_uac: string
          pickup_notes?: string | null
          preferred_date: string
          preferred_time_window?:
            | Database["public"]["Enums"]["time_window"]
            | null
          proof_photo_url?: string | null
          request_number: string
          requester_id: string
          status?: Database["public"]["Enums"]["pickup_status"]
          updated_at?: string
        }
        Update: {
          assigned_agent_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          completed_at?: string | null
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          estimated_weight_grams?: number | null
          id?: string
          package_count?: number | null
          package_description?: string | null
          pickup_address_uac?: string
          pickup_notes?: string | null
          preferred_date?: string
          preferred_time_window?:
            | Database["public"]["Enums"]["time_window"]
            | null
          proof_photo_url?: string | null
          request_number?: string
          requester_id?: string
          status?: Database["public"]["Enums"]["pickup_status"]
          updated_at?: string
        }
        Relationships: []
      }
      po_box_collectors: {
        Row: {
          added_by: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          po_box_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          po_box_id: string
          user_id?: string | null
        }
        Update: {
          added_by?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          po_box_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "po_box_collectors_po_box_id_fkey"
            columns: ["po_box_id"]
            isOneToOne: false
            referencedRelation: "po_boxes"
            referencedColumns: ["id"]
          },
        ]
      }
      po_boxes: {
        Row: {
          sms_notifications: boolean
          box_number: string
          created_at: string
          holder_email: string | null
          holder_name: string | null
          holder_organization: string | null
          holder_phone: string | null
          holder_user_id: string | null
          id: string
          notes: string | null
          opened_at: string | null
          paid_until: string | null
          post_office_id: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          sms_notifications?: boolean
          box_number: string
          created_at?: string
          holder_email?: string | null
          holder_name?: string | null
          holder_organization?: string | null
          holder_phone?: string | null
          holder_user_id?: string | null
          id?: string
          notes?: string | null
          opened_at?: string | null
          paid_until?: string | null
          post_office_id: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          sms_notifications?: boolean
          box_number?: string
          created_at?: string
          holder_email?: string | null
          holder_name?: string | null
          holder_organization?: string | null
          holder_phone?: string | null
          holder_user_id?: string | null
          id?: string
          notes?: string | null
          opened_at?: string | null
          paid_until?: string | null
          post_office_id?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "po_boxes_post_office_id_fkey"
            columns: ["post_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
        ]
      }
      post_offices: {
        Row: {
          active: boolean
          address_uac: string | null
          city: string
          code: string
          created_at: string
          id: string
          name: string
          opening_hours: string | null
          phone: string | null
          region: string
          street_address: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address_uac?: string | null
          city: string
          code: string
          created_at?: string
          id?: string
          name: string
          opening_hours?: string | null
          phone?: string | null
          region: string
          street_address?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          address_uac?: string | null
          city?: string
          code?: string
          created_at?: string
          id?: string
          name?: string
          opening_hours?: string | null
          phone?: string | null
          region?: string
          street_address?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      postage_rates: {
        Row: {
          created_at: string
          id: string
          max_weight_grams: number | null
          package_type: Database["public"]["Enums"]["package_type"]
          price: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_weight_grams?: number | null
          package_type: Database["public"]["Enums"]["package_type"]
          price: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          max_weight_grams?: number | null
          package_type?: Database["public"]["Enums"]["package_type"]
          price?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      postal_fees: {
        Row: {
          code: string
          price: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          price: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          price?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      postal_labels: {
        Row: {
          barcode_data: string
          generated_at: string
          generated_by: string
          id: string
          label_pdf_url: string | null
          label_type: Database["public"]["Enums"]["label_type"]
          metadata: Json | null
          order_id: string | null
          printed_at: string | null
          printed_by: string | null
          qr_code_data: string | null
          return_order_id: string | null
          s10_tracking_number: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          barcode_data: string
          generated_at?: string
          generated_by: string
          id?: string
          label_pdf_url?: string | null
          label_type?: Database["public"]["Enums"]["label_type"]
          metadata?: Json | null
          order_id?: string | null
          printed_at?: string | null
          printed_by?: string | null
          qr_code_data?: string | null
          return_order_id?: string | null
          s10_tracking_number?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          barcode_data?: string
          generated_at?: string
          generated_by?: string
          id?: string
          label_pdf_url?: string | null
          label_type?: Database["public"]["Enums"]["label_type"]
          metadata?: Json | null
          order_id?: string | null
          printed_at?: string | null
          printed_by?: string | null
          qr_code_data?: string | null
          return_order_id?: string | null
          s10_tracking_number?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "postal_labels_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "postal_labels_return_order_id_fkey"
            columns: ["return_order_id"]
            isOneToOne: false
            referencedRelation: "return_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      postal_notifications: {
        Row: {
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          error_message: string | null
          id: string
          message_content: string
          message_subject: string | null
          metadata: Json | null
          notification_type: Database["public"]["Enums"]["notification_type"]
          order_id: string | null
          recipient_email: string | null
          recipient_phone: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          id?: string
          message_content: string
          message_subject?: string | null
          metadata?: Json | null
          notification_type: Database["public"]["Enums"]["notification_type"]
          order_id?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          id?: string
          message_content?: string
          message_subject?: string | null
          metadata?: Json | null
          notification_type?: Database["public"]["Enums"]["notification_type"]
          order_id?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "postal_notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      postal_staff_offices: {
        Row: {
          assigned_by: string | null
          created_at: string
          post_office_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          post_office_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          post_office_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "postal_staff_offices_post_office_id_fkey"
            columns: ["post_office_id"]
            isOneToOne: false
            referencedRelation: "post_offices"
            referencedColumns: ["id"]
          },
        ]
      }
      privacy_consent_log: {
        Row: {
          consent_details: Json | null
          consent_given: boolean
          consent_timestamp: string
          consent_type: string
          consent_withdrawn_at: string | null
          id: string
          ip_address: string | null
          legal_basis: string
          user_agent: string | null
          user_id: string
          verification_id: string | null
        }
        ComputedFields: never
        Insert: {
          consent_details?: Json | null
          consent_given: boolean
          consent_timestamp?: string
          consent_type: string
          consent_withdrawn_at?: string | null
          id?: string
          ip_address?: string | null
          legal_basis: string
          user_agent?: string | null
          user_id: string
          verification_id?: string | null
        }
        Update: {
          consent_details?: Json | null
          consent_given?: boolean
          consent_timestamp?: string
          consent_type?: string
          consent_withdrawn_at?: string | null
          id?: string
          ip_address?: string | null
          legal_basis?: string
          user_agent?: string | null
          user_id?: string
          verification_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "privacy_consent_log_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "residency_ownership_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string | null
          id: string
          national_id: string | null
          national_id_type: string | null
          nationality: string | null
          organization: string | null
          phone: string | null
          preferred_language: string | null
          role: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          national_id?: string | null
          national_id_type?: string | null
          nationality?: string | null
          organization?: string | null
          phone?: string | null
          preferred_language?: string | null
          role?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          national_id?: string | null
          national_id_type?: string | null
          nationality?: string | null
          organization?: string | null
          phone?: string | null
          preferred_language?: string | null
          role?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provinces: {
        Row: {
          area: number | null
          code: string
          created_at: string
          id: string
          name: string
          population: number | null
          region: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: number | null
          code: string
          created_at?: string
          id?: string
          name: string
          population?: number | null
          region: string
          updated_at?: string
        }
        Update: {
          area?: number | null
          code?: string
          created_at?: string
          id?: string
          name?: string
          population?: number | null
          region?: string
          updated_at?: string
        }
        Relationships: []
      }
      quality_metrics: {
        Row: {
          city: string | null
          created_at: string | null
          id: string
          measured_at: string | null
          metric_details: Json | null
          metric_type: string
          metric_value: number
          region: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string | null
          id?: string
          measured_at?: string | null
          metric_details?: Json | null
          metric_type: string
          metric_value: number
          region?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string | null
          id?: string
          measured_at?: string | null
          metric_details?: Json | null
          metric_type?: string
          metric_value?: number
          region?: string | null
        }
        Relationships: []
      }
      recent_searches: {
        Row: {
          id: string
          metadata: Json | null
          results_count: number | null
          search_query: string
          search_type: string
          searched_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          metadata?: Json | null
          results_count?: number | null
          search_query: string
          search_type?: string
          searched_at?: string
          user_id: string
        }
        Update: {
          id?: string
          metadata?: Json | null
          results_count?: number | null
          search_query?: string
          search_type?: string
          searched_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rejected_citizen_addresses_archive: {
        Row: {
          address_kind: Database["public"]["Enums"]["address_kind"] | null
          anonymized_at: string | null
          archived_at: string | null
          id: string
          notes: string | null
          original_created_at: string | null
          original_id: string
          person_id: string | null
          retention_metadata: Json | null
          scope: Database["public"]["Enums"]["address_scope"] | null
          uac: string | null
          unit_uac: string | null
        }
        ComputedFields: never
        Insert: {
          address_kind?: Database["public"]["Enums"]["address_kind"] | null
          anonymized_at?: string | null
          archived_at?: string | null
          id?: string
          notes?: string | null
          original_created_at?: string | null
          original_id: string
          person_id?: string | null
          retention_metadata?: Json | null
          scope?: Database["public"]["Enums"]["address_scope"] | null
          uac?: string | null
          unit_uac?: string | null
        }
        Update: {
          address_kind?: Database["public"]["Enums"]["address_kind"] | null
          anonymized_at?: string | null
          archived_at?: string | null
          id?: string
          notes?: string | null
          original_created_at?: string | null
          original_id?: string
          person_id?: string | null
          retention_metadata?: Json | null
          scope?: Database["public"]["Enums"]["address_scope"] | null
          uac?: string | null
          unit_uac?: string | null
        }
        Relationships: []
      }
      rejected_requests_archive: {
        Row: {
          address_type: string | null
          anonymized_at: string | null
          archived_at: string | null
          building: string | null
          city: string | null
          country: string | null
          id: string
          latitude: number | null
          longitude: number | null
          original_created_at: string | null
          original_id: string
          region: string | null
          rejected_at: string | null
          rejected_by: string | null
          rejection_notes: string | null
          rejection_reason: string | null
          request_type: string | null
          requester_id: string | null
          retention_metadata: Json | null
          street: string | null
        }
        ComputedFields: never
        Insert: {
          address_type?: string | null
          anonymized_at?: string | null
          archived_at?: string | null
          building?: string | null
          city?: string | null
          country?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          original_created_at?: string | null
          original_id: string
          region?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          request_type?: string | null
          requester_id?: string | null
          retention_metadata?: Json | null
          street?: string | null
        }
        Update: {
          address_type?: string | null
          anonymized_at?: string | null
          archived_at?: string | null
          building?: string | null
          city?: string | null
          country?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          original_created_at?: string | null
          original_id?: string
          region?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          request_type?: string | null
          requester_id?: string | null
          retention_metadata?: Json | null
          street?: string | null
        }
        Relationships: []
      }
      rejected_verifications_archive: {
        Row: {
          anonymized_at: string | null
          archived_at: string | null
          id: string
          original_created_at: string | null
          original_id: string
          rejected_at: string | null
          retention_metadata: Json | null
          uac: string | null
          user_id: string | null
          verification_notes: string | null
          verification_type: string | null
          verifier_notes: string | null
        }
        ComputedFields: never
        Insert: {
          anonymized_at?: string | null
          archived_at?: string | null
          id?: string
          original_created_at?: string | null
          original_id: string
          rejected_at?: string | null
          retention_metadata?: Json | null
          uac?: string | null
          user_id?: string | null
          verification_notes?: string | null
          verification_type?: string | null
          verifier_notes?: string | null
        }
        Update: {
          anonymized_at?: string | null
          archived_at?: string | null
          id?: string
          original_created_at?: string | null
          original_id?: string
          rejected_at?: string | null
          retention_metadata?: Json | null
          uac?: string | null
          user_id?: string | null
          verification_notes?: string | null
          verification_type?: string | null
          verifier_notes?: string | null
        }
        Relationships: []
      }
      residency_ownership_verifications: {
        Row: {
          address_request_id: string | null
          citizen_address_id: string | null
          claimant_relationship: string
          consent_given: boolean
          consent_timestamp: string | null
          created_at: string
          data_retention_consent: boolean
          expires_at: string | null
          field_verification_completed_at: string | null
          field_verification_notes: string | null
          field_verification_required: boolean | null
          field_verification_scheduled_at: string | null
          id: string
          legal_basis: string
          primary_document_hash: string | null
          primary_document_type: Database["public"]["Enums"]["legal_document_type"]
          primary_document_url: string | null
          privacy_level: Database["public"]["Enums"]["privacy_access_level"]
          processing_purpose: string
          retention_period: number | null
          status: Database["public"]["Enums"]["verification_status"]
          supporting_documents: Json | null
          updated_at: string
          user_id: string
          verification_history: Json | null
          verification_notes: string | null
          verification_type: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          address_request_id?: string | null
          citizen_address_id?: string | null
          claimant_relationship: string
          consent_given?: boolean
          consent_timestamp?: string | null
          created_at?: string
          data_retention_consent?: boolean
          expires_at?: string | null
          field_verification_completed_at?: string | null
          field_verification_notes?: string | null
          field_verification_required?: boolean | null
          field_verification_scheduled_at?: string | null
          id?: string
          legal_basis: string
          primary_document_hash?: string | null
          primary_document_type: Database["public"]["Enums"]["legal_document_type"]
          primary_document_url?: string | null
          privacy_level?: Database["public"]["Enums"]["privacy_access_level"]
          processing_purpose: string
          retention_period?: number | null
          status?: Database["public"]["Enums"]["verification_status"]
          supporting_documents?: Json | null
          updated_at?: string
          user_id: string
          verification_history?: Json | null
          verification_notes?: string | null
          verification_type: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          address_request_id?: string | null
          citizen_address_id?: string | null
          claimant_relationship?: string
          consent_given?: boolean
          consent_timestamp?: string | null
          created_at?: string
          data_retention_consent?: boolean
          expires_at?: string | null
          field_verification_completed_at?: string | null
          field_verification_notes?: string | null
          field_verification_required?: boolean | null
          field_verification_scheduled_at?: string | null
          id?: string
          legal_basis?: string
          primary_document_hash?: string | null
          primary_document_type?: Database["public"]["Enums"]["legal_document_type"]
          primary_document_url?: string | null
          privacy_level?: Database["public"]["Enums"]["privacy_access_level"]
          processing_purpose?: string
          retention_period?: number | null
          status?: Database["public"]["Enums"]["verification_status"]
          supporting_documents?: Json | null
          updated_at?: string
          user_id?: string
          verification_history?: Json | null
          verification_notes?: string | null
          verification_type?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "residency_ownership_verifications_address_request_id_fkey"
            columns: ["address_request_id"]
            isOneToOne: false
            referencedRelation: "address_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "residency_ownership_verifications_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "citizen_address"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "residency_ownership_verifications_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "citizen_address_manual_review_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "residency_ownership_verifications_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "citizen_address_with_details"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "residency_ownership_verifications_citizen_address_id_fkey"
            columns: ["citizen_address_id"]
            isOneToOne: false
            referencedRelation: "current_citizen_addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      return_orders: {
        Row: {
          created_at: string
          id: string
          initiated_by: string
          notes: string | null
          original_order_id: string | null
          pickup_request_id: string | null
          pickup_requested: boolean | null
          processed_at: string | null
          processed_by: string | null
          received_at: string | null
          return_label_url: string | null
          return_number: string
          return_reason: Database["public"]["Enums"]["return_reason"]
          return_reason_details: string | null
          return_tracking_number: string | null
          status: Database["public"]["Enums"]["return_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          initiated_by: string
          notes?: string | null
          original_order_id?: string | null
          pickup_request_id?: string | null
          pickup_requested?: boolean | null
          processed_at?: string | null
          processed_by?: string | null
          received_at?: string | null
          return_label_url?: string | null
          return_number: string
          return_reason: Database["public"]["Enums"]["return_reason"]
          return_reason_details?: string | null
          return_tracking_number?: string | null
          status?: Database["public"]["Enums"]["return_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          initiated_by?: string
          notes?: string | null
          original_order_id?: string | null
          pickup_request_id?: string | null
          pickup_requested?: boolean | null
          processed_at?: string | null
          processed_by?: string | null
          received_at?: string | null
          return_label_url?: string | null
          return_number?: string
          return_reason?: Database["public"]["Enums"]["return_reason"]
          return_reason_details?: string | null
          return_tracking_number?: string | null
          status?: Database["public"]["Enums"]["return_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_orders_original_order_id_fkey"
            columns: ["original_order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_orders_pickup_request_id_fkey"
            columns: ["pickup_request_id"]
            isOneToOne: false
            referencedRelation: "pickup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_locations: {
        Row: {
          address_components: Json | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          latitude: number
          longitude: number
          name: string
          tags: string[] | null
          uac: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_components?: Json | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          latitude: number
          longitude: number
          name: string
          tags?: string[] | null
          uac?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_components?: Json | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          tags?: string[] | null
          uac?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sms_fallback_queue: {
        Row: {
          attempts: number | null
          created_at: string
          id: string
          location_data: string | null
          max_attempts: number | null
          message_content: string
          phone_number: string
          priority: number
          processed_at: string | null
          provider_response: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          created_at?: string
          id?: string
          location_data?: string | null
          max_attempts?: number | null
          message_content: string
          phone_number: string
          priority?: number
          processed_at?: string | null
          provider_response?: Json | null
          status?: string
        }
        Update: {
          attempts?: number | null
          created_at?: string
          id?: string
          location_data?: string | null
          max_attempts?: number | null
          message_content?: string
          phone_number?: string
          priority?: number
          processed_at?: string | null
          provider_response?: Json | null
          status?: string
        }
        Relationships: []
      }
      sms_lookups: {
        Row: {
          created_at: string
          id: string
          language: string
          outcome: string
          phone: string
          query: string
          uac: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          language?: string
          outcome: string
          phone: string
          query: string
          uac?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          language?: string
          outcome?: string
          phone?: string
          query?: string
          uac?: string | null
        }
        Relationships: []
      }
      system_config: {
        Row: {
          category: string
          config_key: string
          config_value: string
          created_at: string | null
          description: string | null
          id: string
          is_encrypted: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          config_key: string
          config_value: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_encrypted?: boolean | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          config_key?: string
          config_value?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_encrypted?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      translation_fixes: {
        Row: {
          fixed_at: string
          fixed_by: string | null
          id: string
          key: string
          namespace: string
          status: string | null
          translation_en: string
          translation_es: string
          translation_fr: string
        }
        ComputedFields: never
        Insert: {
          fixed_at?: string
          fixed_by?: string | null
          id?: string
          key: string
          namespace: string
          status?: string | null
          translation_en: string
          translation_es: string
          translation_fr: string
        }
        Update: {
          fixed_at?: string
          fixed_by?: string | null
          id?: string
          key?: string
          namespace?: string
          status?: string | null
          translation_en?: string
          translation_es?: string
          translation_fr?: string
        }
        Relationships: []
      }
      uac_sequence_counters: {
        Row: {
          city_code: string
          country_code: string
          current_num: number
          region_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_code: string
          country_code: string
          current_num?: number
          region_code: string
          updated_at?: string
        }
        Update: {
          city_code?: string
          country_code?: string
          current_num?: number
          region_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      unit_communications: {
        Row: {
          acknowledged: boolean
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          from_unit_id: string | null
          from_user_id: string | null
          id: string
          is_radio_code: boolean
          message_content: string
          message_type: string
          metadata: Json | null
          priority_level: number
          radio_code: string | null
          to_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          from_unit_id?: string | null
          from_user_id?: string | null
          id?: string
          is_radio_code?: boolean
          message_content: string
          message_type?: string
          metadata?: Json | null
          priority_level?: number
          radio_code?: string | null
          to_user_id?: string | null
        }
        Update: {
          acknowledged?: boolean
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          from_unit_id?: string | null
          from_user_id?: string | null
          id?: string
          is_radio_code?: boolean
          message_content?: string
          message_type?: string
          metadata?: Json | null
          priority_level?: number
          radio_code?: string | null
          to_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_communications_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "unit_communications_from_unit_id_fkey"
            columns: ["from_unit_id"]
            isOneToOne: false
            referencedRelation: "emergency_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_communications_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "unit_communications_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      unit_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          priority_level: number | null
          read_by: string[] | null
          sender_id: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          priority_level?: number | null
          read_by?: string[] | null
          sender_id: string
          unit_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          priority_level?: number | null
          read_by?: string[] | null
          sender_id?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_messages_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "emergency_units"
            referencedColumns: ["id"]
          },
        ]
      }
      user_role_metadata: {
        Row: {
          created_at: string | null
          id: string
          scope_type: string
          scope_value: string
          updated_at: string | null
          user_role_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          scope_type: string
          scope_value: string
          updated_at?: string | null
          user_role_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          scope_type?: string
          scope_value?: string
          updated_at?: string | null
          user_role_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_role_metadata_user_role"
            columns: ["user_role_id"]
            isOneToOne: false
            referencedRelation: "user_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_role_metadata_user_role_id_fkey"
            columns: ["user_role_id"]
            isOneToOne: false
            referencedRelation: "user_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          service: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          service?: string | null
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          service?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_roles_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      webhook_configs: {
        Row: {
          created_at: string
          created_by: string | null
          events: string[]
          failure_count: number | null
          id: string
          last_triggered_at: string | null
          name: string
          secret_hash: string | null
          status: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          events?: string[]
          failure_count?: number | null
          id?: string
          last_triggered_at?: string | null
          name: string
          secret_hash?: string | null
          status?: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          events?: string[]
          failure_count?: number | null
          id?: string
          last_triggered_at?: string | null
          name?: string
          secret_hash?: string | null
          status?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      webhook_delivery: {
        Row: {
          attempts: number | null
          created_at: string | null
          delivered_at: string | null
          event_type: string
          id: string
          last_error: string | null
          max_attempts: number | null
          next_retry_at: string | null
          payload: NonNullable<Json>
          status: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          created_at?: string | null
          delivered_at?: string | null
          event_type: string
          id?: string
          last_error?: string | null
          max_attempts?: number | null
          next_retry_at?: string | null
          payload: NonNullable<Json>
          status?: string | null
          url: string
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          delivered_at?: string | null
          event_type?: string
          id?: string
          last_error?: string | null
          max_attempts?: number | null
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          status?: string | null
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      citizen_address_manual_review_queue: {
        Row: {
          address_description: string | null
          address_kind: Database["public"]["Enums"]["address_kind"] | null
          address_type: string | null
          building: string | null
          city: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          effective_from: string | null
          effective_to: string | null
          id: string | null
          latitude: number | null
          longitude: number | null
          nar_public: boolean | null
          nar_verified: boolean | null
          notes: string | null
          occupant: Database["public"]["Enums"]["occupant_type"] | null
          person_id: string | null
          region: string | null
          scope: Database["public"]["Enums"]["address_scope"] | null
          source: string | null
          status: Database["public"]["Enums"]["address_status"] | null
          street: string | null
          uac: string | null
          unit_uac: string | null
          updated_at: string | null
          verification_status: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      citizen_address_with_details: {
        Row: {
          address_description: string | null
          address_kind: Database["public"]["Enums"]["address_kind"] | null
          address_type: string | null
          building: string | null
          city: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          effective_from: string | null
          effective_to: string | null
          id: string | null
          landmark: string | null
          latitude: number | null
          longitude: number | null
          nar_public: boolean | null
          nar_verified: boolean | null
          neighbourhood: string | null
          notes: string | null
          occupant: Database["public"]["Enums"]["occupant_type"] | null
          person_id: string | null
          region: string | null
          scope: Database["public"]["Enums"]["address_scope"] | null
          source: string | null
          status: Database["public"]["Enums"]["address_status"] | null
          street: string | null
          uac: string | null
          unit_uac: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      current_citizen_addresses: {
        Row: {
          address_kind: Database["public"]["Enums"]["address_kind"] | null
          created_at: string | null
          created_by: string | null
          effective_from: string | null
          effective_to: string | null
          id: string | null
          notes: string | null
          occupant: Database["public"]["Enums"]["occupant_type"] | null
          person_id: string | null
          scope: Database["public"]["Enums"]["address_scope"] | null
          source: string | null
          status: Database["public"]["Enums"]["address_status"] | null
          uac: string | null
          unit_uac: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address_kind?: Database["public"]["Enums"]["address_kind"] | null
          created_at?: string | null
          created_by?: string | null
          effective_from?: string | null
          effective_to?: string | null
          id?: string | null
          notes?: string | null
          occupant?: Database["public"]["Enums"]["occupant_type"] | null
          person_id?: string | null
          scope?: Database["public"]["Enums"]["address_scope"] | null
          source?: string | null
          status?: Database["public"]["Enums"]["address_status"] | null
          uac?: string | null
          unit_uac?: string | null
          updated_at?: string | null
        }
        Update: {
          address_kind?: Database["public"]["Enums"]["address_kind"] | null
          created_at?: string | null
          created_by?: string | null
          effective_from?: string | null
          effective_to?: string | null
          id?: string | null
          notes?: string | null
          occupant?: Database["public"]["Enums"]["occupant_type"] | null
          person_id?: string | null
          scope?: Database["public"]["Enums"]["address_scope"] | null
          source?: string | null
          status?: Database["public"]["Enums"]["address_status"] | null
          uac?: string | null
          unit_uac?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "my_person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_address_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
        ]
      }
      my_person: {
        Row: {
          auth_user_id: string | null
          created_at: string | null
          id: string | null
          national_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string | null
          id?: string | null
          national_id?: string | null
          updated_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string | null
          id?: string | null
          national_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_address_unit: { Args: { p_uac: string; p_unit: string }; Returns: string }
      decide_address_unit: { Args: { p_unit_id: string; p_approve: boolean; p_reason?: string }; Returns: undefined }
      decide_home: { Args: { p_address_id: string; p_approve: boolean; p_reason?: string }; Returns: undefined }
      home_applicants_for_staff: {
        Args: never
        Returns: {
          id: string
          unit_id: string
          unit_status: string
          uac: string
          unit: string
          created_at: string
          person_name: string | null
          dependent_name: string | null
          living_there: number
          others_waiting: number
          building: string | null
          street: string | null
          neighbourhood: string | null
          landmark: string | null
          city: string
          region: string
          latitude: number | null
          longitude: number | null
          document_message: string | null
          document_requested_at: string | null
          document_path: string | null
          document_sent_at: string | null
        }[]
      }
      home_visits_for_agent: {
        Args: { p_team?: boolean }
        Returns: {
          id: string
          uac: string
          unit: string
          question: string
          requested_at: string
          people: string | null
          building: string | null
          street: string | null
          neighbourhood: string | null
          landmark: string | null
          city: string
          region: string
          latitude: number | null
          longitude: number | null
        }[]
      }
      request_residency_visit: { Args: { p_verification_id: string; p_question: string }; Returns: undefined }
      possible_duplicate_addresses: { Args: Record<PropertyKey, never>; Returns: { first: Json; second: Json; metres: number }[] }
      addresses_are_different: { Args: { p_first: string; p_second: string }; Returns: undefined }
      merge_addresses: { Args: { p_keep: string; p_remove: string }; Returns: Json }
      delete_unused_address: { Args: { p_id: string; p_reason: string }; Returns: undefined }
      set_address_public: { Args: { p_id: string; p_public: boolean }; Returns: undefined }
      request_home_visit: { Args: { p_unit_id: string; p_address_id: string | null; p_question: string }; Returns: undefined }
      record_home_visit: {
        Args: { p_visit_id: string; p_result: string; p_report?: string; p_latitude?: number; p_longitude?: number; p_photo_path?: string }
        Returns: undefined
      }
      request_home_document: { Args: { p_address_id: string; p_message: string }; Returns: undefined }
      send_home_document: { Args: { p_address_id: string; p_path: string }; Returns: undefined }
      my_home_documents: {
        Args: never
        Returns: { id: string; uac: string; unit: string; message: string; requested_at: string; sent_at: string | null }[]
      }
      approve_request_as_unit: { Args: { p_request_id: string; p_uac: string; p_unit: string | null }; Returns: Json }
      approve_organization_request: { Args: { p_request_id: string; p_ignore_duplicates?: boolean }; Returns: Json }
      buildings_on_map: {
        Args: { p_east: number; p_north: number; p_south: number; p_west: number }
        Returns: {
          building: string | null
          city: string
          landmark: string | null
          latitude: number
          longitude: number
          neighbourhood: string | null
          region: string
          street: string | null
          uac: string
        }[]
      }
      building_needs_unit: { Args: { p_uac: string }; Returns: boolean }
      building_has_units: { Args: { p_uac: string }; Returns: boolean }
      set_order_unit: { Args: { p_order_id: string; p_unit: string }; Returns: undefined }
      address_units_for_staff: {
        Args: { p_uac?: string }
        Returns: {
          id: string
          uac: string
          unit: string
          status: string
          rejection_reason: string | null
          created_at: string
          building: string | null
          street: string | null
          neighbourhood: string | null
          landmark: string | null
          city: string
          region: string
          latitude: number | null
          longitude: number | null
          waiting: number
        }[]
      }
      is_assigned_agent: { Args: { p_order_id: string }; Returns: boolean }
      postage_taken: { Args: { p_order_id: string }; Returns: boolean }
      unmerge_incident: { Args: { p_duplicate_id: string }; Returns: undefined }
      set_po_box_sms: { Args: { p_box_id: string; p_on: boolean }; Returns: undefined }
      possible_duplicate_incidents: {
        Args: { p_incident_id: string }
        Returns: {
          distance_m: number
          emergency_type: string
          id: string
          incident_number: string
          location_address: string | null
          priority_level: number
          reported_at: string
          status: string
        }[]
      }
      merge_incidents: {
        Args: { p_duplicate_id: string; p_main_id: string; p_reason?: string }
        Returns: undefined
      }
      backup_options: {
        Args: { p_incident: string }
        Returns: {
          service: string
          status: string
          requested_at: string | null
          can_decide: boolean
          can_send_now: boolean
        }[]
      }
      decide_backup: {
        Args: { p_incident: string; p_approve: boolean; p_reason?: string; p_title?: string; p_message?: string }
        Returns: undefined
      }
      escalate_backup: {
        Args: { p_incident: string; p_notes?: string; p_title?: string; p_message?: string }
        Returns: undefined
      }
      duty_heartbeat: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Tables"]["emergency_operator_sessions"]["Row"][]
      }
      unit_step: {
        Args: { p_incident: string; p_unit: string; p_step: string; p_note?: string | null; p_at?: string }
        Returns: { applied: boolean; incident_status: string; previous_status: string }[]
      }
      officer_alert: {
        Args: { p_latitude?: number | null; p_longitude?: number | null; p_title?: string | null }
        Returns: { incident_number: string; notified: number; dispatchers_on_duty: number }[]
      }
      end_duty: { Args: Record<PropertyKey, never>; Returns: undefined }
      centre_dispatchers: {
        Args: Record<PropertyKey, never>
        Returns: { user_id: string; full_name: string | null; places: string[]; duty: string; since: string | null; last_seen: string | null; open_incidents: number }[]
      }
      reassign_incidents: {
        Args: { p_incidents: string[]; p_dispatcher: string; p_title?: string; p_message?: string }
        Returns: number
      }
      send_dispatcher_message: { Args: { p_message: string; p_dispatcher?: string; p_title?: string }; Returns: number }
      centre_messages: {
        Args: Record<PropertyKey, never>
        Returns: { message_id: string; message: string; sent_at: string; to_all: boolean; recipients: string[]; unread: string[] }[]
      }
      centre_figures: { Args: { p_from: string }; Returns: Json }
      centre_access_log: {
        Args: { p_from: string }
        Returns: { user_id: string; full_name: string | null; role: string | null; service: string | null; incident_id: string; incident_number: string; city: string | null; last_at: string; times: number }[]
      }
      send_backup_now: {
        Args: { p_incident: string; p_unit_code: string; p_title?: string; p_message?: string }
        Returns: undefined
      }
      can_merge_incidents: { Args: Record<PropertyKey, never>; Returns: boolean }
      add_secondary_address: {
        Args: {
          p_person_id: string
          p_scope: Database["public"]["Enums"]["address_scope"]
          p_source?: string
          p_uac: string
          p_unit_uac?: string
        }
        Returns: string
      }
      address_code_letters: { Args: { p: string }; Returns: string }
      address_short_codes_for: {
        Args: { p_uacs: string[] }
        Returns: {
          short_code: string
          uac: string
        }[]
      }
      address_town_letters: {
        Args: { p_city: string; p_uac: string }
        Returns: string
      }
      anonymize_archived_records: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      approve_address_request: {
        Args: { p_approved_by?: string; p_request_id: string }
        Returns: string
      }
      approve_address_request_with_duplicate_check: {
        Args: {
          p_approved_by?: string
          p_ignore_duplicates?: boolean
          p_request_id: string
        }
        Returns: Json
      }
      approve_business_address_request: {
        Args: {
          p_approved_by?: string
          p_ignore_duplicates?: boolean
          p_request_id: string
        }
        Returns: Json
      }
      archive_old_rejected_citizen_addresses: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      archive_old_rejected_requests: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      archive_old_rejected_verifications: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      auto_approve_verified_citizen_addresses: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      calculate_completeness_score: {
        Args: {
          p_building: string
          p_city: string
          p_country: string
          p_description: string
          p_latitude: number
          p_longitude: number
          p_photo_url: string
          p_region: string
          p_street: string
        }
        Returns: number
      }
      calculate_coverage_analytics: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      can_approve_address_requests: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_manage_po_boxes: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_view_citizen_address: {
        Args: {
          p_privacy_level: Database["public"]["Enums"]["address_privacy_level"]
          p_searchable_by_public: boolean
          p_searcher_id: string
          p_target_person_id: string
        }
        Returns: boolean
      }
      canonical_place: { Args: { p_name: string }; Returns: string }
      check_address_duplicates: {
        Args: {
          p_city: string
          p_country: string
          p_exclude_id?: string
          p_latitude: number
          p_longitude: number
          p_region: string
          p_street: string
        }
        Returns: Json
      }
      check_counter_payment: {
        Args: { p_method: string; p_waiver_reason: string }
        Returns: undefined
      }
      close_current_primary:
        | { Args: { p_person_id: string; p_until: string }; Returns: undefined }
        | { Args: { p_person_id: string; p_until: string }; Returns: undefined }
      damm_check_digit: { Args: { p_digits: string }; Returns: number }
      debug_verification_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      delete_business_record: {
        Args: { p_organization_id: string; p_user_id?: string }
        Returns: Json
      }
      delete_rejected_citizen_address: {
        Args: { p_address_id: string }
        Returns: Json
      }
      delete_rejected_request: { Args: { p_request_id: string }; Returns: Json }
      field_agent_covers_area: {
        Args: { p_city: string; p_region: string }
        Returns: boolean
      }
      flag_address_for_review: {
        Args: { p_address_id: string; p_flagged_by?: string; p_reason: string }
        Returns: boolean
      }
      flag_address_request_for_review: {
        Args: { p_flagged_by?: string; p_reason: string; p_request_id: string }
        Returns: boolean
      }
      forget_old_sms_lookups: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      generate_delivery_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_import_job_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_incident_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_incident_uac: {
        Args: {
          p_city: string
          p_country: string
          p_incident_id: string
          p_region: string
        }
        Returns: string
      }
      generate_pickup_request_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_return_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_s10_tracking_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_uac: {
        Args: {
          p_city: string
          p_country: string
          p_latitude: number
          p_longitude: number
          p_region: string
        }
        Returns: string
      }
      generate_unified_uac_unique: {
        Args: {
          p_address_id: string
          p_city: string
          p_country: string
          p_region: string
        }
        Returns: string
      }
      get_available_officers: {
        Args: Record<PropertyKey, never>
        Returns: {
          assignment_status: string
          current_unit: string
          full_name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      get_flagged_addresses_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          address_type: string
          building: string
          city: string
          country: string
          created_at: string
          description: string
          flag_reason: string
          flagged: boolean
          flagged_at: string
          flagged_by: string
          id: string
          justification: string
          latitude: number
          longitude: number
          photo_url: string
          public: boolean
          region: string
          source_type: string
          status: string
          street: string
          uac: string
          updated_at: string
          user_id: string
          verification_analysis: Json
          verification_recommendations: string[]
          verified: boolean
        }[]
      }
      get_next_uac_sequence: {
        Args: {
          p_city_code: string
          p_country_code: string
          p_region_code: string
        }
        Returns: string
      }
      get_pending_verifications_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_registrar_scope: {
        Args: { _user_id: string }
        Returns: {
          scope_type: string
          scope_value: string
        }[]
      }
      get_rejected_addresses_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          address_type: string
          building: string
          city: string
          country: string
          created_at: string
          description: string
          id: string
          justification: string
          latitude: number
          longitude: number
          region: string
          rejected_at: string
          rejected_by: string
          rejection_notes: string
          rejection_reason: string
          street: string
          user_id: string
        }[]
      }
      get_residents_by_uac: {
        Args: { p_current_only?: boolean; p_uac: string }
        Returns: {
          address_id: string
          address_kind: Database["public"]["Enums"]["address_kind"]
          effective_from: string
          effective_to: string
          occupant: Database["public"]["Enums"]["occupant_type"]
          person_id: string
          scope: Database["public"]["Enums"]["address_scope"]
          status: Database["public"]["Enums"]["address_status"]
          unit_uac: string
        }[]
      }
      get_review_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          address_type: string
          building: string
          city: string
          country: string
          created_at: string
          description: string
          flag_reason: string
          flagged: boolean
          flagged_at: string
          flagged_by: string
          id: string
          justification: string
          latitude: number
          longitude: number
          photo_url: string
          public: boolean
          region: string
          requires_manual_review: boolean
          source_type: string
          status: string
          street: string
          uac: string
          updated_at: string
          user_id: string
          verification_analysis: Json
          verification_recommendations: string[]
          verified: boolean
        }[]
      }
      get_user_household_group_ids: {
        Args: { _user_id: string }
        Returns: string[]
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_car_permission: {
        Args: { _permission: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role_with_scope: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _scope_type?: string
          _scope_value?: string
          _user_id: string
        }
        Returns: boolean
      }
      import_google_maps_addresses: {
        Args: Record<PropertyKey, never>
        Returns: {
          details: Json
          error_count: number
          success_count: number
          total_imported: number
        }[]
      }
      initiate_residency_verification: {
        Args: {
          p_citizen_address_id: string
          p_claimant_relationship: string
          p_legal_basis: string
          p_primary_document_type: Database["public"]["Enums"]["legal_document_type"]
          p_processing_purpose: string
          p_user_id: string
          p_verification_type: string
        }
        Returns: string
      }
      is_household_member: {
        Args: { _household_id: string; _user_id: string }
        Returns: boolean
      }
      is_po_box_holder: { Args: { p_box_id: string }; Returns: boolean }
      is_po_box_member: { Args: { p_box_id: string }; Returns: boolean }
      is_postal_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_valid_s10: { Args: { p_code: string }; Returns: boolean }
      new_address_short_code: {
        Args: { p_city: string; p_uac: string }
        Returns: string
      }
      next_receipt_number: { Args: { p_office_id: string }; Returns: string }
      normalize_address_short_code: {
        Args: { p_text: string }
        Returns: string
      }
      normalize_place: { Args: { p_name: string }; Returns: string }
      order_hold_office: { Args: { p_order_id: string }; Returns: string }
      po_box_account_for_email: { Args: { p_email: string }; Returns: string }
      po_box_hand_over: {
        Args: {
          p_collected_by: string
          p_id_last_digits?: string
          p_order_id: string
        }
        Returns: undefined
      }
      po_box_receive_order: {
        Args: { p_keep_at_counter?: boolean; p_order_id: string }
        Returns: string
      }
      post_office_for_address: { Args: { p_uac: string }; Returns: string }
      postage_price: {
        Args: {
          p_package_type: Database["public"]["Enums"]["package_type"]
          p_weight_grams: number
        }
        Returns: number
      }
      receive_international_item: {
        Args: {
          p_contents: string
          p_declared_currency: string
          p_declared_value: number
          p_hold_for_customs: boolean
          p_origin_country: string
          p_package_type: Database["public"]["Enums"]["package_type"]
          p_recipient_address_uac: string
          p_recipient_name: string
          p_recipient_phone: string
          p_recipient_po_box_id: string
          p_sender_name: string
          p_tracking_number: string
          p_weight_grams: number
        }
        Returns: {
          alternate_recipient_name: string | null
          alternate_recipient_phone: string | null
          cod_amount: number | null
          cod_required: boolean | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          declared_value: number | null
          delivery_deadline: string | null
          delivery_office_id: string | null
          dimensions_cm: string | null
          id: string
          label_generated: boolean | null
          notes: string | null
          notification_count: number | null
          order_number: string
          origin_office_id: string | null
          package_type: Database["public"]["Enums"]["package_type"]
          preferred_time_window:
            | Database["public"]["Enums"]["time_window"]
            | null
          priority_level: number
          recipient_address_uac: string | null
          recipient_email: string | null
          recipient_name: string
          recipient_phone: string | null
          recipient_po_box_id: string | null
          requires_id_verification: boolean | null
          requires_signature: boolean | null
          safe_drop_authorized: boolean | null
          safe_drop_location: string | null
          scheduled_date: string | null
          sender_address_uac: string | null
          sender_branch: string | null
          sender_name: string
          sender_phone: string | null
          special_instructions: string | null
          status: Database["public"]["Enums"]["delivery_status"]
          updated_at: string
          weight_grams: number | null
        }
        SetofOptions: {
          from: "*"
          to: "delivery_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_customs_decision: {
        Args: {
          p_decision: string
          p_duty_amount?: number
          p_note?: string
          p_order_id: string
          p_reference?: string
        }
        Returns: undefined
      }
      record_field_visit: {
        Args: {
          p_latitude: number
          p_longitude: number
          p_photo_url: string
          p_report: string
          p_request_id: string
          p_result: string
        }
        Returns: undefined
      }
      record_privacy_consent: {
        Args: {
          p_consent_details?: Json
          p_consent_given: boolean
          p_consent_type: string
          p_legal_basis?: string
          p_user_id: string
          p_verification_id: string
        }
        Returns: string
      }
      reject_address_request_with_feedback: {
        Args: {
          p_rejected_by?: string
          p_rejection_notes?: string
          p_rejection_reason: string
          p_request_id: string
        }
        Returns: boolean
      }
      reject_flagged_address_with_feedback: {
        Args: {
          p_address_id: string
          p_rejected_by?: string
          p_rejection_notes?: string
          p_rejection_reason: string
        }
        Returns: boolean
      }
      request_field_visit: {
        Args: { p_question: string; p_request_id: string }
        Returns: undefined
      }
      report_progress: { Args: { p_report: string }; Returns: { incident_number: string; step: string }[] }
      resolve_address_code: { Args: { p_text: string }; Returns: string }
      resubmit_address_request: {
        Args: {
          p_address_type?: string
          p_building?: string
          p_city: string
          p_country: string
          p_description?: string
          p_justification?: string
          p_landmark?: string
          p_latitude: number
          p_longitude: number
          p_neighbourhood?: string
          p_original_request_id: string
          p_photo_url?: string
          p_region: string
          p_street: string
          p_user_id: string
        }
        Returns: string
      }
      retire_address: {
        Args: { p_address_id: string; p_reason?: string; p_when?: string }
        Returns: undefined
      }
      return_international_item: {
        Args: { p_order_id: string; p_reason: string }
        Returns: undefined
      }
      reviewer_covers_area: {
        Args: { p_city: string; p_region: string }
        Returns: boolean
      }
      reviewer_covers_verification: {
        Args: { p_address_request_id: string; p_citizen_address_id: string }
        Returns: boolean
      }
      same_place: { Args: { p_a: string; p_b: string }; Returns: boolean }
      search_addresses_safely: {
        Args: { search_query: string }
        Returns: {
          address_type: string
          building: string
          city: string
          completeness_score: number
          country: string
          created_at: string
          description: string
          landmark: string
          latitude: number
          longitude: number
          neighbourhood: string
          public: boolean
          region: string
          short_code: string
          street: string
          uac: string
          verified: boolean
        }[]
      }
      set_citizen_address_status: {
        Args: {
          p_actor_id?: string
          p_address_id: string
          p_status: Database["public"]["Enums"]["address_status"]
        }
        Returns: undefined
      }
      set_dependent_home_to_mine: {
        Args: { p_dependent_id: string }
        Returns: string
      }
      set_primary_address: {
        Args: {
          p_effective_from?: string
          p_person_id: string
          p_scope: Database["public"]["Enums"]["address_scope"]
          p_source?: string
          p_uac: string
          p_unit_uac?: string
        }
        Returns: string
      }
      sms_address_lookup: {
        Args: { p_phone: string; p_text: string }
        Returns: string
      }
      sms_language: { Args: { p_text: string }; Returns: string }
      sms_plain: { Args: { p: string }; Returns: string }
      accounts_with_name: {
        Args: { p_name: string }
        Returns: {
          email: string
          full_name: string
          phone: string
          user_id: string
        }[]
      }
      download_accounts: {
        Args: {
          p_list: string
          p_reason: string
          p_roles: string[]
          p_show: string
        }
        Returns: Json
      }
      list_accounts: {
        Args: { p_limit?: number; p_search?: string; p_show: string }
        Returns: Json
      }
      system_status: { Args: never; Returns: Json }
      take_customs_duty: {
        Args: {
          p_method: string
          p_order_id: string
          p_payer_name?: string
          p_reference?: string
        }
        Returns: {
          amount: number
          currency: string
          id: string
          kind: string
          method: string
          order_id: string | null
          paid_until_after: string | null
          paid_until_before: string | null
          payer_name: string | null
          po_box_id: string | null
          post_office_id: string
          price: number
          receipt_number: string
          received_at: string
          received_by: string
          reference: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          waiver_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "counter_payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      take_po_box_rent: {
        Args: {
          p_box_id: string
          p_method: string
          p_payer_name?: string
          p_reference?: string
          p_waiver_reason?: string
        }
        Returns: {
          amount: number
          currency: string
          id: string
          kind: string
          method: string
          order_id: string | null
          paid_until_after: string | null
          paid_until_before: string | null
          payer_name: string | null
          po_box_id: string | null
          post_office_id: string
          price: number
          receipt_number: string
          received_at: string
          received_by: string
          reference: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          waiver_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "counter_payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      take_postage: {
        Args: {
          p_method: string
          p_order_id: string
          p_payer_name?: string
          p_reference?: string
          p_waiver_reason?: string
        }
        Returns: {
          amount: number
          currency: string
          id: string
          kind: string
          method: string
          order_id: string | null
          paid_until_after: string | null
          paid_until_before: string | null
          payer_name: string | null
          po_box_id: string | null
          post_office_id: string
          price: number
          receipt_number: string
          received_at: string
          received_by: string
          reference: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          waiver_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "counter_payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unflag_address: {
        Args: { p_address_id: string; p_unflagged_by?: string }
        Returns: boolean
      }
      update_car_quality_metrics: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      void_counter_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: undefined
      }
    }
    Enums: {
      address_kind: "PRIMARY" | "SECONDARY" | "OTHER"
      address_privacy_level: "PRIVATE" | "REGION_ONLY" | "PUBLIC"
      address_scope: "BUILDING" | "UNIT"
      address_status: "SELF_DECLARED" | "CONFIRMED" | "REJECTED"
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "citizen"
        | "property_claimant"
        | "field_agent"
        | "verifier"
        | "registrar"
        | "ndaa_admin"
        | "partner"
        | "auditor"
        | "data_steward"
        | "support"
        | "police_operator"
        | "police_supervisor"
        | "police_dispatcher"
        | "police_admin"
        | "car_admin"
        | "car_verifier"
        | "residency_verifier"
        | "postal_clerk"
        | "postal_agent"
        | "postal_dispatcher"
        | "postal_supervisor"
      business_address_type:
        | "RESIDENTIAL"
        | "COMMERCIAL"
        | "GOVERNMENT"
        | "INDUSTRIAL"
        | "INSTITUTIONAL"
        | "PUBLIC_FACILITY"
        | "AGRICULTURAL"
        | "MIXED_USE"
      business_category:
        | "RETAIL"
        | "OFFICE"
        | "RESTAURANT"
        | "HOTEL"
        | "HOSPITAL"
        | "SCHOOL"
        | "UNIVERSITY"
        | "GOVERNMENT_OFFICE"
        | "POLICE_STATION"
        | "FIRE_STATION"
        | "EMBASSY"
        | "BANK"
        | "FACTORY"
        | "WAREHOUSE"
        | "FARM"
        | "CHURCH"
        | "MOSQUE"
        | "MARKET"
        | "SHOPPING_CENTER"
        | "GAS_STATION"
        | "AIRPORT"
        | "PORT"
        | "OTHER"
      cod_status: "pending" | "collected" | "remitted" | "failed" | "waived"
      custody_type_enum: "FULL" | "SHARED" | "PARTIAL" | "TEMPORARY"
      delivery_status:
        | "pending_intake"
        | "ready_for_assignment"
        | "assigned"
        | "out_for_delivery"
        | "delivered"
        | "failed_delivery"
        | "address_not_found"
        | "returned_to_sender"
        | "cancelled"
        | "in_po_box"
        | "awaiting_collection"
        | "held_at_customs"
      dependent_relationship:
        | "CHILD"
        | "ADOPTED_CHILD"
        | "STEPCHILD"
        | "WARD"
        | "GRANDCHILD"
        | "NIECE_NEPHEW"
        | "OTHER_RELATIVE"
      dependent_type_enum:
        | "MINOR"
        | "ADULT_STUDENT"
        | "ADULT_DISABLED"
        | "ELDERLY_PARENT"
        | "OTHER_ADULT"
      household_member_role:
        | "HEAD"
        | "SPOUSE"
        | "CHILD"
        | "PARENT"
        | "GRANDPARENT"
        | "GRANDCHILD"
        | "SIBLING"
        | "OTHER_RELATIVE"
        | "NON_RELATIVE"
      household_role_enum:
        | "HEAD"
        | "CO_HEAD"
        | "MEMBER"
        | "DEPENDENT"
        | "TEMPORARY_RESIDENT"
      household_status_enum: "ACTIVE" | "TRANSFERRED" | "DISSOLVED" | "MERGED"
      import_status:
        | "pending"
        | "processing"
        | "completed"
        | "failed"
        | "partial"
      label_type: "standard" | "express" | "registered" | "return"
      legal_document_type:
        | "property_deed"
        | "land_certificate"
        | "lease_agreement"
        | "tenancy_agreement"
        | "utility_bill"
        | "bank_statement"
        | "tax_certificate"
        | "inheritance_document"
        | "court_order"
        | "government_id"
        | "passport"
        | "birth_certificate"
        | "marriage_certificate"
        | "other_legal_document"
      membership_status_enum: "ACTIVE" | "MOVED_OUT" | "TEMPORARY" | "VISITING"
      notification_channel: "email" | "sms" | "push"
      notification_type:
        | "order_created"
        | "dispatched"
        | "out_for_delivery"
        | "delivered"
        | "failed_delivery"
        | "pickup_reminder"
        | "return_initiated"
        | "cod_reminder"
      occupant_type: "OWNER" | "TENANT" | "FAMILY" | "OTHER"
      package_type:
        | "letter"
        | "small_parcel"
        | "medium_parcel"
        | "large_parcel"
        | "document"
        | "registered_mail"
        | "express"
        | "government_document"
      pickup_status:
        | "pending"
        | "scheduled"
        | "assigned"
        | "en_route"
        | "completed"
        | "cancelled"
        | "failed"
      privacy_access_level:
        | "public"
        | "restricted"
        | "confidential"
        | "classified"
      return_reason:
        | "wrong_item"
        | "damaged"
        | "refused"
        | "undeliverable"
        | "customer_return"
        | "address_incorrect"
        | "other"
      return_status:
        | "initiated"
        | "label_generated"
        | "pickup_scheduled"
        | "in_transit"
        | "received"
        | "processed"
        | "cancelled"
      search_purpose_type:
        | "DELIVERY"
        | "EMERGENCY_CONTACT"
        | "GOVERNMENT_SERVICE"
        | "BUSINESS_CONTACT"
        | "PERSONAL"
        | "OTHER"
      time_window: "morning" | "afternoon" | "evening" | "any"
      verification_status:
        | "pending"
        | "document_review"
        | "field_verification"
        | "legal_review"
        | "approved"
        | "rejected"
        | "requires_additional_documents"
        | "under_investigation"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      address_kind: ["PRIMARY", "SECONDARY", "OTHER"],
      address_privacy_level: ["PRIVATE", "REGION_ONLY", "PUBLIC"],
      address_scope: ["BUILDING", "UNIT"],
      address_status: ["SELF_DECLARED", "CONFIRMED", "REJECTED"],
      app_role: [
        "admin",
        "moderator",
        "user",
        "citizen",
        "property_claimant",
        "field_agent",
        "verifier",
        "registrar",
        "ndaa_admin",
        "partner",
        "auditor",
        "data_steward",
        "support",
        "police_operator",
        "police_supervisor",
        "police_dispatcher",
        "police_admin",
        "car_admin",
        "car_verifier",
        "residency_verifier",
        "postal_clerk",
        "postal_agent",
        "postal_dispatcher",
        "postal_supervisor",
      ],
      business_address_type: [
        "RESIDENTIAL",
        "COMMERCIAL",
        "GOVERNMENT",
        "INDUSTRIAL",
        "INSTITUTIONAL",
        "PUBLIC_FACILITY",
        "AGRICULTURAL",
        "MIXED_USE",
      ],
      business_category: [
        "RETAIL",
        "OFFICE",
        "RESTAURANT",
        "HOTEL",
        "HOSPITAL",
        "SCHOOL",
        "UNIVERSITY",
        "GOVERNMENT_OFFICE",
        "POLICE_STATION",
        "FIRE_STATION",
        "EMBASSY",
        "BANK",
        "FACTORY",
        "WAREHOUSE",
        "FARM",
        "CHURCH",
        "MOSQUE",
        "MARKET",
        "SHOPPING_CENTER",
        "GAS_STATION",
        "AIRPORT",
        "PORT",
        "OTHER",
      ],
      cod_status: ["pending", "collected", "remitted", "failed", "waived"],
      custody_type_enum: ["FULL", "SHARED", "PARTIAL", "TEMPORARY"],
      delivery_status: [
        "pending_intake",
        "ready_for_assignment",
        "assigned",
        "out_for_delivery",
        "delivered",
        "failed_delivery",
        "address_not_found",
        "returned_to_sender",
        "cancelled",
        "in_po_box",
        "awaiting_collection",
        "held_at_customs",
      ],
      dependent_relationship: [
        "CHILD",
        "ADOPTED_CHILD",
        "STEPCHILD",
        "WARD",
        "GRANDCHILD",
        "NIECE_NEPHEW",
        "OTHER_RELATIVE",
      ],
      dependent_type_enum: [
        "MINOR",
        "ADULT_STUDENT",
        "ADULT_DISABLED",
        "ELDERLY_PARENT",
        "OTHER_ADULT",
      ],
      household_member_role: [
        "HEAD",
        "SPOUSE",
        "CHILD",
        "PARENT",
        "GRANDPARENT",
        "GRANDCHILD",
        "SIBLING",
        "OTHER_RELATIVE",
        "NON_RELATIVE",
      ],
      household_role_enum: [
        "HEAD",
        "CO_HEAD",
        "MEMBER",
        "DEPENDENT",
        "TEMPORARY_RESIDENT",
      ],
      household_status_enum: ["ACTIVE", "TRANSFERRED", "DISSOLVED", "MERGED"],
      import_status: [
        "pending",
        "processing",
        "completed",
        "failed",
        "partial",
      ],
      label_type: ["standard", "express", "registered", "return"],
      legal_document_type: [
        "property_deed",
        "land_certificate",
        "lease_agreement",
        "tenancy_agreement",
        "utility_bill",
        "bank_statement",
        "tax_certificate",
        "inheritance_document",
        "court_order",
        "government_id",
        "passport",
        "birth_certificate",
        "marriage_certificate",
        "other_legal_document",
      ],
      membership_status_enum: ["ACTIVE", "MOVED_OUT", "TEMPORARY", "VISITING"],
      notification_channel: ["email", "sms", "push"],
      notification_type: [
        "order_created",
        "dispatched",
        "out_for_delivery",
        "delivered",
        "failed_delivery",
        "pickup_reminder",
        "return_initiated",
        "cod_reminder",
      ],
      occupant_type: ["OWNER", "TENANT", "FAMILY", "OTHER"],
      package_type: [
        "letter",
        "small_parcel",
        "medium_parcel",
        "large_parcel",
        "document",
        "registered_mail",
        "express",
        "government_document",
      ],
      pickup_status: [
        "pending",
        "scheduled",
        "assigned",
        "en_route",
        "completed",
        "cancelled",
        "failed",
      ],
      privacy_access_level: [
        "public",
        "restricted",
        "confidential",
        "classified",
      ],
      return_reason: [
        "wrong_item",
        "damaged",
        "refused",
        "undeliverable",
        "customer_return",
        "address_incorrect",
        "other",
      ],
      return_status: [
        "initiated",
        "label_generated",
        "pickup_scheduled",
        "in_transit",
        "received",
        "processed",
        "cancelled",
      ],
      search_purpose_type: [
        "DELIVERY",
        "EMERGENCY_CONTACT",
        "GOVERNMENT_SERVICE",
        "BUSINESS_CONTACT",
        "PERSONAL",
        "OTHER",
      ],
      time_window: ["morning", "afternoon", "evening", "any"],
      verification_status: [
        "pending",
        "document_review",
        "field_verification",
        "legal_review",
        "approved",
        "rejected",
        "requires_additional_documents",
        "under_investigation",
      ],
    },
  },
} as const
