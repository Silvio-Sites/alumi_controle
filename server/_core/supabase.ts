import { createClient, type User as SupabaseUser } from "@supabase/supabase-js";
import type { Request } from "express";
import type { User } from "../../drizzle/schema";

let client: ReturnType<typeof createClient> | null = null;
let warnedAboutConfiguration = false;

function getClient() {
  const url = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    if (!warnedAboutConfiguration) {
      console.warn("[Supabase] Authentication is not configured for this runtime.");
      warnedAboutConfiguration = true;
    }
    return null;
  }

  if (!client) {
    client = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
  }

  return client;
}

function toApplicationUser(user: SupabaseUser): User {
  const displayName = typeof user.user_metadata?.full_name === "string"
    ? user.user_metadata.full_name
    : user.email ?? null;
  const createdAt = new Date(user.created_at);
  const now = new Date();

  return {
    id: 0,
    openId: user.id,
    name: displayName,
    email: user.email ?? null,
    loginMethod: "supabase",
    role: "user",
    createdAt,
    updatedAt: now,
    lastSignedIn: now,
  };
}

export async function authenticateSupabaseRequest(req: Request): Promise<User | null> {
  const header = req.headers.authorization;
  if (!header?.toLowerCase().startsWith("bearer ")) return null;

  const token = header.slice(7).trim();
  if (!token) return null;

  const supabase = getClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return toApplicationUser(data.user);
  } catch (error) {
    console.warn("[Supabase] Could not validate access token:", error);
    return null;
  }
}
