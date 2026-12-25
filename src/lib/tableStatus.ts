export type TableOrderStatus =
  | "available"
  | "occupied"
  | "ordered"
  | "preparing"
  | "dining"
  | "bill_requested";

export interface TableStatusMeta {
  id: TableOrderStatus;
  label: string;
  badgeVariant: "success" | "neutral" | "info" | "warning" | "primary" | "error";
  blockClass: string;
  dotClass: string;
}

export function getMealServiceLabel(date: Date = new Date()): "Lunching" | "Dinnering" {
  const hour = date.getHours();
  return hour >= 5 && hour < 17 ? "Lunching" : "Dinnering";
}

export function getTableStatusMeta(
  status: TableOrderStatus,
  date: Date = new Date()
): TableStatusMeta {
  const map: Record<TableOrderStatus, TableStatusMeta> = {
    available: {
      id: "available",
      label: "Available",
      badgeVariant: "success",
      blockClass:
        "bg-success-container border-success/60 text-on-success-container hover:brightness-95",
      dotClass: "bg-success",
    },
    occupied: {
      id: "occupied",
      label: "Occupied",
      badgeVariant: "neutral",
      blockClass:
        "bg-surface-container-highest border-outline text-on-surface hover:brightness-95",
      dotClass: "bg-on-surface-variant",
    },
    ordered: {
      id: "ordered",
      label: "Ordered",
      badgeVariant: "info",
      blockClass:
        "bg-info-container border-info/60 text-on-info-container hover:brightness-95",
      dotClass: "bg-info",
    },
    preparing: {
      id: "preparing",
      label: "Preparing",
      badgeVariant: "warning",
      blockClass:
        "bg-warning-container border-warning/60 text-on-warning-container hover:brightness-95",
      dotClass: "bg-warning",
    },
    dining: {
      id: "dining",
      label: getMealServiceLabel(date),
      badgeVariant: "primary",
      blockClass:
        "bg-primary/18 border-primary/60 text-primary hover:bg-primary/25",
      dotClass: "bg-primary",
    },
    bill_requested: {
      id: "bill_requested",
      label: "Ask for Bill",
      badgeVariant: "error",
      blockClass:
        "bg-error-container border-error/60 text-on-error-container hover:brightness-95",
      dotClass: "bg-error",
    },
  };

  return map[status];
}

export function getAllTableStatuses(date: Date = new Date()): TableStatusMeta[] {
  const order: TableOrderStatus[] = [
    "available",
    "occupied",
    "ordered",
    "preparing",
    "dining",
    "bill_requested",
  ];
  return order.map((status) => getTableStatusMeta(status, date));
}
