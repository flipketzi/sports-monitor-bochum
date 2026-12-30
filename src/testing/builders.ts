/**
 * Test-Builder: erzeugen gültige Beispielobjekte, die in Tests gezielt überschrieben werden.
 * So bleiben Tests kurz und brechen nicht, wenn neue Pflichtfelder hinzukommen.
 */
import type {
  ClubAvailability,
  DayAvailability,
  FacilityAvailability,
} from "@/domain/availability";
import type { DaySchedule } from "@/domain/model";
import type { Club, Facility, Registry } from "@/config/schema";

export function buildFacility(overrides: Partial<Facility> = {}): Facility {
  return {
    id: "halle",
    label: "Halle",
    kind: "indoor",
    guests: { access: "yes" },
    source: { provider: "ebusy", host: "test-club.ebusy.de", path: "/court-module/1" },
    ...overrides,
  };
}

export function buildClub(overrides: Partial<Club> = {}): Club {
  return {
    id: "test-club",
    name: "TC Test",
    district: "Mitte",
    facilities: [buildFacility()],
    ...overrides,
  };
}

export function buildRegistry(clubs: Club[] = [buildClub()]): Registry {
  return { city: "Bochum", timeZone: "Europe/Berlin", places: [], clubs };
}

export function buildSchedule(overrides: Partial<DaySchedule> = {}): DaySchedule {
  return {
    date: "2027-01-07",
    courts: [{ id: "1", name: "Platz 1" }],
    opening: { start: 8 * 60, end: 22 * 60 },
    slotMinutes: 60,
    occupancies: [],
    ...overrides,
  };
}

export function buildFacilityAvailability(
  overrides: Partial<FacilityAvailability> = {},
  facility: Partial<FacilityAvailability["facility"]> = {},
): FacilityAvailability {
  return {
    facility: {
      id: "halle",
      label: "Halle",
      kind: "indoor",
      guests: { access: "yes" },
      provider: "ebusy",
      ...facility,
    },
    status: "ok",
    bookingUrl: "https://test-club.ebusy.de/court-module/1",
    bookingUrlHasDate: true,
    courts: [{ court: { id: "1", name: "Platz 1" }, free: [{ start: 8 * 60, end: 22 * 60 }] }],
    slotMinutes: 60,
    fetchedAt: "2027-01-07T09:00:00.000Z",
    ...overrides,
  };
}

export function buildClubAvailability(
  overrides: Partial<ClubAvailability["club"]> = {},
  facilities: FacilityAvailability[] = [buildFacilityAvailability()],
): ClubAvailability {
  return {
    club: { id: "test-club", name: "TC Test", district: "Mitte", ...overrides },
    facilities,
  };
}

export function buildDay(clubs: ClubAvailability[] = [buildClubAvailability()]): DayAvailability {
  return { date: "2027-01-07", generatedAt: "2027-01-07T09:00:00.000Z", clubs };
}
