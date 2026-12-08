import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleApiError } from "@/lib/api-helpers";

// A deliberately narrow sibling to POST /api/suppliers, not a replacement
// for it. That route writes the FULL suppliers row (payment_method/
// bank_name/account_no/email/notes) and stays gated to
// requireSettingsTabRole(user, "suppliers") — SUPERADMIN/ACCOUNTING/
// PROCUREMENT/SUPPLIER_MANAGER (see Settings > Supplier Management) —
// because those fields drive payment auto-fill and shouldn't be set by
// just anyone.
//
// This route exists so any signed-in user can add a brand-new name to the
// shared `suppliers` table directly from the /submit Supplier/Payee
// combobox, without needing Settings access — see CLAUDE.md "Quick-add
// supplier shortcut on the submit form". It writes ONLY `name`; every
// other column is left null, exactly as if a role-gated user had added the
// supplier via Settings and simply not filled in the rest yet. Nothing in
// this route lets the caller set payment_method/bank_name/account_no/
// email/notes — accepting more than `name` from the body would just be
// requireSettingsTabRole's gate with an extra step to bypass it.
interface QuickAddSupplierBody {
  name?: string;
}

export async function POST(request: Request) {
  try {
    await requireUser();
    const body = (await request.json()) as QuickAddSupplierBody;
    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Duplicate-safe, same spirit as the Categories bulk-import route:
    // suppliers has no unique constraint on `name`, and the combobox this
    // feeds already shows existing matches as you type, so a hit here
    // means the typed name matches one byte-for-byte except case/
    // surrounding whitespace — reuse it rather than create a near-dupe.
    const { data: existingMatches, error: findError } = await admin
      .from("suppliers")
      .select("*")
      .ilike("name", name);
    if (findError) throw findError;
    const exact = (existingMatches ?? []).find(
      (s: { name: string }) => s.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (exact) {
      return NextResponse.json({ supplier: exact, alreadyExisted: true });
    }

    // No column-fallback needed here, unlike /api/suppliers' own POST:
    // `name` has existed on `suppliers` since 004_new_features.sql, and
    // this route never writes any of the newer, possibly-unapplied columns
    // (email, etc.) that route has to guard against.
    const { data, error } = await admin.from("suppliers").insert({ name }).select().single();
    if (error) throw error;

    return NextResponse.json({ supplier: data }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
