export const PERMISSIONS = {
  POSTS_CREATE: "posts.create",
  POSTS_PUBLISH: "posts.publish",
  ANNOUNCEMENTS_MANAGE: "announcements.manage",
  EVENTS_MANAGE: "events.manage",
  GALLERY_MANAGE: "gallery.manage",
  DONATION_MANAGE: "donation.manage",
  LOGOS_MANAGE: "logos.manage",
  SETTINGS_MANAGE: "settings.manage",
  THEME_MANAGE: "theme.manage",
  PRAYER_MANAGE: "prayer.manage",
  USERS_MANAGE: "users.manage",
  RBAC_MANAGE: "rbac.manage",
  FINANCE_VIEW: "finance.view",
  FINANCE_CREATE: "finance.create",
  FINANCE_EDIT: "finance.edit",
  FINANCE_VOID: "finance.void",
  FINANCE_EXPORT: "finance.export",
  FINANCE_MANAGE_FUNDS: "finance.manage_funds",
  FINANCE_CLOSE_PERIOD: "finance.close_period",
  FINANCE_PUBLISH: "finance.publish",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS] | (string & {});
