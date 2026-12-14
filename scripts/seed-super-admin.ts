import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.SEED_SUPER_ADMIN_EMAIL;
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const fullName = process.env.SEED_SUPER_ADMIN_NAME ?? "Super Admin Masjid";

  if (!url || !serviceRoleKey || !email || !password) {
    console.error(
      "Env NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_SUPER_ADMIN_EMAIL, dan SEED_SUPER_ADMIN_PASSWORD wajib diisi."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError && !createError.message.includes("already been registered")) {
    console.error("Gagal membuat user:", createError.message);
    process.exit(1);
  }

  let userId = created?.user?.id;
  if (!userId) {
    const { data: list } = await supabase.auth.admin.listUsers();
    userId = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
  }

  if (!userId) {
    console.error("User ID tidak ditemukan.");
    process.exit(1);
  }

  const { data: role } = await supabase
    .from("roles")
    .select("id")
    .eq("name", "super_admin")
    .single();

  if (!role) {
    console.error("Role super_admin belum ada. Jalankan migrasi SQL terlebih dahulu.");
    process.exit(1);
  }

  const { error: assignError } = await supabase
    .from("user_roles")
    .upsert({ user_id: userId, role_id: role.id }, { onConflict: "user_id,role_id" });

  if (assignError) {
    console.error("Gagal menetapkan role super_admin:", assignError.message);
    process.exit(1);
  }

  console.log(`Super Admin berhasil di-seed untuk ${email} (ID: ${userId}).`);
}

main();
