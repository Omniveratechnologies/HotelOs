// OTA channel keys Aiosell accepts in toChannels / channel fields.
// Source: https://apidocs.aiosell.com/ (All endpoints + Webhook Tester channel list).
// Keys are lowercase strings exactly as Aiosell expects them.
export const AIOSELL_CHANNELS = [
  "agoda",
  "airbnb",
  "akbartravels.com",
  "booking.com",
  "bookingsmaker",
  "cleartrip",
  "ctrip",
  "easemytrip",
  "expedia",
  "goibibo",
  "google_hotels",
  "happyeasygo",
  "hotels.com",
  "hostelworld",
  "hotelbeds",
  "makemytrip",
  "reconline",
  "tiket",
  "travelguru",
  "traveloka",
  "travolounge",
  "trip.com",
  "vhshub",
  "vrbo",
  "yatra",
  "gommt", // Goibibo + Make My Trip combined (used by Mark No Show)
];

// Channels that support the Aiosell Message Webhook / Message Reply APIs.
export const AIOSELL_MESSAGING_CHANNELS = ["expedia", "airbnb", "booking.com"];

// Channels that require extra identifiers for Message Reply.
// Booking.com and Airbnb require room_code; Booking.com also requires booking_id.
export const AIOSELL_REPLY_NEEDS_ROOM_CODE = ["booking.com", "airbnb"];
export const AIOSELL_REPLY_NEEDS_BOOKING_ID = ["booking.com"];
