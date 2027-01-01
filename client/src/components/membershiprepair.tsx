import ConfirmDialog from "@/components/confirmdialog";
import React from "react";

/**
 * Explains why a create/join was blocked when the account still has a
 * membership row for a deleted group. Nothing is removed until the user
 * confirms here.
 */
export default function MembershipRepair({
  visible,
  action = "join",
  groupName,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  action?: "create" | "join";
  groupName?: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const isCreate = action === "create";

  return (
    <ConfirmDialog
      visible={visible}
      title="Outdated membership found"
      message={
        isCreate
          ? "Telo found a membership on your account for a group that no longer exists. The server won't create a group for this account until that leftover record is removed. This won't affect any group that still exists."
          : `Telo found a membership on your account for a group that no longer exists. The server won't add you to ${
              groupName || "this group"
            } until that leftover record is removed. This won't affect any group that still exists.`
      }
      confirmLabel={isCreate ? "Remove and create" : "Remove and join"}
      destructive
      busy={busy}
      error={error}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
