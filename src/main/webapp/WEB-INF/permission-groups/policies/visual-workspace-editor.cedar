// Permission policy for the Visual Workspace Editor.
// Managers may access the workspace settings module; section-level permissions apply in the widget.

permit (
  principal,
  action == CMS::Action::"access",
  resource in CMS::PermissionGroup::"visual-workspace-editor"
)
when {
  "admin" in principal.roles ||
  "content-manager" in principal.roles ||
  "community-manager" in principal.roles
};
