// Permission policy for the Visual Forms Editor.
// Grants access to administrators and content/community managers.

permit (
  principal,
  action == CMS::Action::"access",
  resource in CMS::PermissionGroup::"visual-forms-editor"
)
when {
  "admin" in principal.roles ||
  "content-manager" in principal.roles ||
  "community-manager" in principal.roles
};
