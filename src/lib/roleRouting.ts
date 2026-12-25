export function getHomeRouteForRole(role?: string | null): string {
  switch (role?.toLowerCase().trim()) {
    case "superadmin":
    case "owner":
      return "/dashboard";
    case "manager":
      return "/manager";
    case "receptionist":
    case "billing":
      return "/billing-desk";
    case "waiter":
      return "/waiter";
    case "chef":
      return "/chef";
    case "guest":
      return "/conservatory/menu";
    default:
      return "/dashboard";
  }
}
