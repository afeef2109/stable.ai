import { createContext, useContext, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listPlaces, setOrg, type Place } from "./api";
import { message, Notice } from "./parts";
import { useUser } from "./session";

type Value = { place: Place; places: Place[]; admin: boolean; open: (id: string) => void };
const Ctx = createContext<Value | null>(null);
const KEY = "stable-workspace"; // the last one opened in this browser

/** Finds the person's workspaces and opens one before any page loads. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const user = useUser();
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState(() => localStorage.getItem(KEY));
  const places = useQuery({ queryKey: ["places", user.id], queryFn: () => listPlaces(user.id), staleTime: 60_000 });
  if (places.isError) {
    return (
      <div className="col">
        <Notice tone="error">{message(places.error)} <button type="button" className="btn-text" onClick={() => places.refetch()}>Try again</button></Notice>
      </div>
    );
  }
  if (places.isPending) return <p className="col quiet">Loading…</p>;
  const place = places.data.find((p) => p.id === chosen) || places.data[0];
  setOrg(place.id);
  const open = (id: string) => {
    localStorage.setItem(KEY, id);
    setChosen(id);
    queryClient.invalidateQueries({ queryKey: ["places", user.id] });
  };
  return <Ctx.Provider value={{ place, places: places.data, admin: place.role !== "member", open }}>{children}</Ctx.Provider>;
}

export const useMaybeWorkspace = () => useContext(Ctx);
export function useWorkspace(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWorkspace needs an open workspace");
  return v;
}

export const AdminOnly = () => <Notice>Only an owner or admin of this workspace can change this.</Notice>;
