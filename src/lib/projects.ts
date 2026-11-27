// Saved companies for signed-in users. Row-level security in the database means each user only ever sees their own rows.
import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "@/lib/auth"

export type Saved = { id: string; name: string; updated_at: string }

export function useProjects() {
  const { session, signedIn, db: supabase } = useAuth()
  const uid = signedIn ? session?.user.id : undefined   // saving follows the app's 7-day session
  const [list, setList] = useState<Saved[]>([])
  const [status, setStatus] = useState<"" | "saving" | "saved" | "error" | "full">("")
  const timer = useRef<number | undefined>(undefined)

  const refresh = useCallback(async () => {
    if (!supabase || !uid) { setList([]); return }
    // names and dates only: each company's numbers are fetched when it's opened (load), not for the whole list
    const { data } = await supabase.from("projects").select("id,name,updated_at").order("updated_at", { ascending: false }).limit(50)
    setList((data as Saved[]) ?? [])
  }, [uid, supabase])
  useEffect(() => { refresh() }, [refresh])

  /** One saved company's numbers, or null if it can't be read. */
  const load = useCallback(async (id: string): Promise<any | null> => {
    if (!supabase || !uid) return null
    const { data, error } = await supabase.from("projects").select("data").eq("id", id).single()
    return error || !data ? null : (data as { data: any }).data
  }, [uid, supabase])

  /** Debounced save. Creates the row the first time, then updates it. Returns nothing; the id comes back through onId. */
  const save = useCallback((id: string | null, name: string, data: any, onId: (id: string) => void) => {
    if (!supabase || !uid) return
    window.clearTimeout(timer.current)
    setStatus("saving")
    timer.current = window.setTimeout(async () => {
      // the database overwrites updated_at with its own clock (supabase/migrations/002_projects_limits.sql)
      const row = { name: name.slice(0, 80) || "Untitled", data, updated_at: new Date().toISOString() }
      const q = id ? supabase!.from("projects").update(row).eq("id", id).select("id,name,updated_at").single() : supabase!.from("projects").insert({ ...row, user_id: uid }).select("id,name,updated_at").single()
      const { data: r, error } = await q
      if (error || !r) { setStatus(error?.message?.includes("limit_reached") ? "full" : "error"); return }
      const saved = r as Saved
      if (!id) onId(saved.id)
      // keep the list in step without fetching it again after every keystroke-save
      setList(l => [saved, ...l.filter(p => p.id !== saved.id)])
      setStatus("saved")
    }, 1200)
  }, [uid, supabase])

  const remove = useCallback(async (id: string) => { if (!supabase) return; await supabase.from("projects").delete().eq("id", id); refresh() }, [supabase, refresh])
  return { signedIn: !!uid, list, status, save, load, remove }
}
