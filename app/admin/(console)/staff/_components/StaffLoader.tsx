import { PageHeader } from "@/components/admin/PageHeader"
import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROLE_LABELS } from "@/lib/admin/roles"
import { requireStaff } from "@/lib/admin/session"
import { allStaff } from "@/lib/admin/staff"
import { openInvites } from "@/lib/admin/staff-admin"
import { formatDateTime } from "@/lib/dates"
import { requestTime } from "@/lib/server-time"

import { revokeInviteAction } from "../actions"
import { InviteDialog } from "./InviteDialog"
import { ManageStaffDialog } from "./ManageStaffDialog"
import { RenewInviteButton } from "./RenewInviteButton"

/** Everyone who can sign in to the console, and invites not yet accepted. Admins only. */
export async function StaffLoader() {
  const me = await requireStaff(["admin"])
  const now = await requestTime()
  const staff = await allStaff()
  const invites = openInvites(now)
  const active = staff.filter((s) => s.active).length

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Staff"
        description={`${active} active ${active === 1 ? "account" : "accounts"}. Changing someone's role or access signs them out at once.`}
        actions={<InviteDialog />}
      />

      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Two-step</TableHead>
              <TableHead>Last sign-in</TableHead>
              <TableHead>Access</TableHead>
              <TableHead>
                <span className="sr-only">Manage</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff.map((s) => (
              <TableRow key={s.id} className={s.active ? undefined : "text-muted-foreground"}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{s.name}</span>
                    {s.id === me.id && <Badge variant="secondary">You</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">{s.email}</div>
                </TableCell>
                <TableCell>{ROLE_LABELS[s.role]}</TableCell>
                <TableCell>
                  {s.totpSecret ? (
                    <span>Set up</span>
                  ) : (
                    <span className="text-warning">At next sign-in</span>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{s.lastLoginAt ? formatDateTime(s.lastLoginAt) : "Never"}</TableCell>
                <TableCell>
                  {s.active ? <Badge variant="outline">Active</Badge> : <Badge variant="destructive">Turned off</Badge>}
                </TableCell>
                <TableCell className="text-right">
                  <ManageStaffDialog
                    person={{ id: s.id, name: s.name, email: s.email, role: s.role, active: s.active, twoFactor: Boolean(s.totpSecret) }}
                    isSelf={s.id === me.id}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {invites.length > 0 && (
        <section aria-labelledby="invites-heading" className="flex flex-col gap-3">
          <div>
            <h2 id="invites-heading" className="text-sm font-semibold">
              Invites not yet accepted
            </h2>
            <p className="text-sm text-muted-foreground">Each link works once. A new link replaces the old one.</p>
          </div>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Invited</TableHead>
                  <TableHead>Link expires</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invites.map((invite) => (
                  <TableRow key={invite.id}>
                    <TableCell>
                      <div className="font-medium">{invite.name}</div>
                      <div className="text-xs text-muted-foreground">{invite.email}</div>
                    </TableCell>
                    <TableCell>{ROLE_LABELS[invite.role]}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(invite.createdAt)}
                      <span className="block text-xs">by {invite.invitedBy}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(invite.expiresAt)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <RenewInviteButton inviteId={invite.id} />
                        <ConfirmActionDialog
                          trigger="Cancel invite"
                          triggerVariant="outline"
                          title={`Cancel ${invite.name}'s invite?`}
                          description="Their link stops working. You can invite them again later."
                          confirm="Cancel invite"
                          success="Invite cancelled"
                          destructive
                          action={revokeInviteAction.bind(null, invite.id)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  )
}
