"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { routePrice } from "@/data/routes";
import { EXTRA_VEHICLE_SLUG, vehicles } from "@/data/vehicles";
import { useI18n } from "@/i18n/context";
import { localeHref } from "@/i18n/locales";
import { isValidDate, isValidTime } from "./query";
import type { Booking } from "./whatsapp";

const MAX_PEOPLE = 7;

/** Entier borné ; une valeur absente ou invalide (ex. `pax=abc`) retombe sur la valeur par défaut. */
function count(raw: string | null, min: number, fallback: number) {
  const n = Number(raw);
  if (raw === null || raw.trim() === "" || !Number.isInteger(n)) return fallback;
  return Math.min(MAX_PEOPLE, Math.max(min, n));
}

/**
 * Le trajet circule d'une étape à l'autre dans l'adresse de la page (paramètres d'URL).
 * Pas de stockage : si le visiteur ferme l'onglet, rien n'est conservé.
 * Les valeurs de l'URL sont nettoyées, et le prix est toujours recalculé (jamais lu dans l'URL).
 */
export function useBooking(): [Booking, (b: Partial<Booking>, path: string) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const { locale } = useI18n();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const date = params.get("date") ?? "";
  const time = params.get("time") ?? "";
  const vehicle = vehicles.find((v) => v.name === params.get("vehicle"));
  const extraVehicle = params.get("extraVehicle") === "true" || undefined;
  const booking: Booking = {
    from,
    to,
    date: isValidDate(date) ? date : "",
    time: isValidTime(time) ? time : "",
    passengers: count(params.get("pax"), 1, 2),
    bags: count(params.get("bags"), 0, 2),
    vehicle: vehicle?.name,
    price: vehicle ? routePrice(from, to, vehicle.slug) : undefined,
    extraVehicle,
    extraPrice: vehicle && extraVehicle ? routePrice(from, to, EXTRA_VEHICLE_SLUG) : undefined,
  };
  const go = (b: Partial<Booking>, path: string) => {
    const next = { ...booking, ...b };
    const q = new URLSearchParams();
    if (next.from) q.set("from", next.from);
    if (next.to) q.set("to", next.to);
    if (next.date) q.set("date", next.date);
    if (next.time) q.set("time", next.time);
    q.set("pax", String(next.passengers));
    q.set("bags", String(next.bags));
    if (next.vehicle) q.set("vehicle", next.vehicle);
    if (next.extraVehicle) q.set("extraVehicle", "true");
    router.push(`${localeHref(locale, path)}?${q.toString()}`);
  };
  return [booking, go];
}
