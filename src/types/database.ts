// src/types/database.ts

export type OrderStatus = 'Waiting' | 'InProgress' | 'Completed' | 'Cancelled';
export type WorkCenterStatus = 'Available' | 'Busy' | 'UnderMaintenance';
export type OperationStatus = 'Waiting' | 'InProgress' | 'Completed' | 'Paused' | 'Cancelled';
export type DieStatus = 'Draft' | 'Waiting' | 'Ready' | 'InProduction' | 'Completed';
export type OperatorRole = 'Operator' | 'QualityControl' | 'Supervisor' | 'Manager';

export interface User {
  id: number;
  username: string;
  name: string;
  surname: string;
  email?: string | null;
  is_active: boolean;
  is_admin: boolean;
  created_at?: string; // opsiyonel, backend'den gelebilir
}

// ===========================
// DIE TYPES
// ===========================

export interface DieType {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ===========================
// WORK CENTER
// ===========================

export interface WorkCenter {
  id: number;
  name: string;
  status: WorkCenterStatus;
  capacity_per_hour?: number | null;
  setup_time_minutes?: number | null;
  cost_per_hour?: number | null;
  created_at: string;

  operation_types?: OperationType[];
}

// ===========================
// COMPONENT TYPE & MAPPING
// ===========================

export interface ComponentType {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DieTypeComponent {
  id: number;
  die_type_id: number;
  component_type_id: number;
  created_at: string;

  // Backend nested'ler minimal (id, code, name), ama burada geniş tip kullanmak sorun yaratmaz;
  // sadece bazı field'lar undefined olabilir.
  die_type?: DieType;
  component_type?: ComponentType;
}

// ===========================
// OPERATION TYPE (NEW)
// ===========================
export interface OperationType {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  execution_mode: 'Single' | 'Batch';
  is_cutting?: boolean;
}

// ===========================
// COMPONENT BOM
// ===========================

export interface ComponentBOM {
  id: number;
  component_type_id: number;
  sequence_number: number;
  operation_type_id: number;
  operation_name: string;
  preferred_work_center_id?: number | null;
  operation_type?: OperationType;
  preferred_work_center?: WorkCenter;

  estimated_duration_minutes?: number | null;
  notes?: string | null;
  created_at: string;
  // work_center?: WorkCenter;
  // backend'de component_type nested'i de var ama şu an frontend kullanmıyor
}

// ===========================
// MASTER DATA (NEW)
// ===========================

export interface AttributeDefinition {
  name: string;
  label: string;
  type: 'text' | 'number';
  required?: boolean;
}

export interface ItemCategory {
  id: number;
  name: string;
  base_uom: string;
  is_cuttable: boolean;
  attributes_schema?: AttributeDefinition[] | null;
  tracking_schema?: AttributeDefinition[] | null;
  created_at: string;
}

export interface MaterialProfile {
  id: number;
  category_id: number;
  attributes: Record<string, any>;
  display_name: string;
  is_active: boolean;
  created_at: string;
  category?: ItemCategory | null;
}

export interface Location {
  id: number;
  name: string;
  location_type: string;
  description?: string | null;
  work_center_id?: number | null;
  is_active: boolean;
  created_at: string;
}

// ===========================
// UNIFIED INVENTORY
// ===========================

export interface Lot {
  id: number;
  lot_number: string;
  certificate_number?: string | null;
  receive_date: string;
  supplier_id?: number | null;
  material_profile_id?: number | null;
  notes?: string | null;
  created_at: string;

  supplier?: Supplier | null;
  material_profile?: MaterialProfile | null;
  files?: FileItem[];
  total_quantity?: number;
}

export interface StockItem {
  die_assignments?: { die_number: string; component: string }[];
  id: number;
  item_type: 'RAW_MATERIAL' | 'WIP' | 'FINISHED_GOOD';
  category_id: number;
  lot_id?: number | null;
  parent_id?: number | null;
  location_id?: number | null;
  quantity: number;
  attributes?: Record<string, any> | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;

  category?: ItemCategory | null;
  lot?: Lot | null;
  location?: Location | null;
}

export interface ProcessBatch {
  id: number;
  batch_number: string;
  operation_type: string;
  status: string;
  process_parameters?: Record<string, any> | null;
  result_attributes?: Record<string, any> | null;
  start_time?: string | null;
  end_time?: string | null;
  notes?: string | null;
  created_at: string;

  stock_items?: StockItem[];
}

// ===========================
// SUPPLIER
// ===========================

export interface Supplier {
  id: number;
  name: string;
  tax_no?: string | null;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ===========================
// DIE & COMPONENT
// ===========================

export interface FileItem {
  id: number;
  original_name: string;
  storage_path: string;
  mime_type?: string | null;
  size_bytes?: number | null;
  created_at: string;
}

// Backend DieRead.die_type_ref: {id, code, name}
export interface DieTypeRef {
  id: number;
  code: string;
  name: string;
}

export interface Die {
  id: number;
  die_number: string;
  die_diameter_mm: number;
  total_package_length_mm: number;

  // Backend'de die_type_id zorunlu
  die_type_id: number;
  status: DieStatus;
  created_at: string;
  updated_at: string;

  profile_no: string;
  figure_count: number;
  customer_name: string;
  press_code: string;
  description?: string | null; // Açıklama

  is_revisioned: boolean;
  expected_completion_date?: string | null; // Ön Görülen Termin (YYYY-MM-DD)

  // Supabase'te de benzer mantık vardı; backend FastAPI bunu die_type_ref olarak döndürüyor.
  die_type_ref?: DieTypeRef;
  die_type?: DieTypeRef; // Backend'deki DieNested modeli "die_type" olarak donuyor
  files?: FileItem[];
  components?: DieComponent[];
}

export interface DieComponent {
  id: number;
  die_id: number;
  component_type_id: number;
  material_profile_id?: number | null;
  stock_item_id?: number | null;
  package_length_mm: number;
  theoretical_consumption_kg: number;
  created_at: string;
  component_type?: ComponentType;
  material_profile?: MaterialProfile;
  stock_item?: StockItem;
}

// ===========================
// PRODUCTION ORDERS
// ===========================

export interface ProductionOrder {
  id: number;
  die_id: number;
  order_number: string;
  status: OrderStatus;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  die?: Die;
}

// ===========================
// WORK ORDERS
// ===========================

export interface WorkOrder {
  id: number;
  production_order_id?: number | null;
  die_component_id?: number | null;
  order_number?: string | null;
  pre_machining_order_number?: string | null;
  
  status: OrderStatus;
  theoretical_consumption_kg: number;
  actual_consumption_kg?: number | null;
  
  planned_cut_length_mm?: number | null;
  planned_cut_weight_kg?: number | null;
  actual_cut_length_mm?: number | null;
  actual_cut_weight_kg?: number | null;

  lot_id?: number | null;
  stock_item_id?: number | null;
  stock_item?: StockItem;

  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  die_component?: DieComponent;
  lot?: Lot;
  production_order?: ProductionOrder;
}

// ===========================
// WORK ORDER OPERATIONS
// ===========================

export interface WorkOrderOperation {
  id: number;
  work_order_id: number;
  sequence_number: number;

  operation_type_id: number;
  operation_name: string;
  work_center_id: number | null; // bundan emin değilim

  preferred_work_center_id?: number | null;
  operator_name?: string | null;

  status: OperationStatus;
  estimated_duration_minutes?: number | null;
  started_at?: string | null;
  completed_at?: string | null;
  notes?: string | null;
  created_at: string;
  work_center?: WorkCenter;
  operation_type?: OperationType;
  work_order?: WorkOrder;
  meta_data?: Record<string, any>;
}

// ===========================
// STOCK TRANSACTIONS (LEDGER)
// ===========================

export interface StockTransaction {
  id: number;
  stock_item_id: number;
  transaction_type: 'RECEIVE' | 'CUT' | 'CONSUME' | 'PRODUCE' | 'ADJUST' | 'ADJUSTMENT' | 'PARTIAL_CONSUME' | 'WIP_CREATED' | 'LOCATION_MOVE' | 'SCRAP' | 'FINISHED' | 'BATCH_PROCESS' | 'MOVE';
  quantity_change: number;
  quantity_after: number;
  work_order_id?: number | null;
  process_batch_id?: number | null;
  reference_item_id?: number | null;
  notes?: string | null;
  meta_data?: Record<string, any> | null;
  timestamp: string;

  stock_item?: StockItem;
  work_order?: WorkOrder;
  process_batch?: ProcessBatch;
}

// operator eklenecek
export interface Operator {
  id: number;
  rfid_code: string;
  name: string;
  employee_number?: string;
  role: OperatorRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  work_centers?: WorkCenter[];
}

export interface EligibleWorkCenterRead {
  id: number;
  name: string;
  status: WorkCenterStatus;
}

// ===========================
// PREVIEW & PLANNING (NEW)
// ===========================

export interface OperationTypeNested { // Mevcut OperationType'dan farklı (backend nested)
  id: number;
  code: string;
  name: string;
  description?: string;
  is_active: boolean;
  is_cutting?: boolean;
}

export interface BOMOperationPreview {
  bom_id: number;
  sequence_number: number;
  operation_name: string;
  operation_type: OperationTypeNested;
  estimated_duration_minutes?: number | null;
  notes?: string | null;
}

export interface ComponentPreview {
  component_id: number;
  component_type: {
    id: number;
    code: string;
    name: string;
  };
  package_length_mm: number;
  theoretical_consumption_kg: number;
  bom_operations: BOMOperationPreview[];
  completed_operations_on_stock?: string[];
}

export interface WorkOrderPreviewResponse {
  production_order_id: number;
  die_number: string;
  components: ComponentPreview[];
  total_components: number;
  total_operations: number;
}

