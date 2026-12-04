// Date and time labels shown to readers, in Santo Domingo time.
import { TIME_ZONE } from "./store.js";

const timeFmt = new Intl.DateTimeFormat("es-DO", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true });

/** 12-hour time as readers write it: "7:51 p. m.", kept on one line. */
export const timeLabel = (iso: string) => timeFmt.format(new Date(iso)).replace(/\s+/g, "\u00a0");
