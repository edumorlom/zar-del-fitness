const RESERVED_STATUSES = ["requested", "confirmed"] as const;
export const APPOINTMENT_STATUSES = [...RESERVED_STATUSES, "cancelled", "rejected"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const RESERVES_SLOT = `status in (${RESERVED_STATUSES.map((status) => `'${status}'`).join(", ")})`;

export const reservesSlot = (status: AppointmentStatus) => RESERVED_STATUSES.some((value) => value === status);
