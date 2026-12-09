import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { OwnerContact } from "@/hooks/useHotelSubscriptionGate";

interface Props {
  ownerContact: OwnerContact;
  hotelName?: string;
  onBack: () => void;
}

/**
 * Native counterpart of the shared web renewal screen. It uses the same
 * calming, branded language and mailto/tel actions, but with React Native
 * primitives so it works inside the locked kiosk app.
 */
export function SubscriptionExpiredCard({
  ownerContact,
  hotelName,
  onBack,
}: Props) {
  const email = ownerContact?.email;
  const phone = ownerContact?.phone;
  const contactLine = [email, phone].filter(Boolean).join(" or ");

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>SUBSCRIPTION UPDATE</Text>
        <Text style={styles.heading}>Access is temporarily paused</Text>
        {hotelName ? <Text style={styles.hotel}>{hotelName}</Text> : null}
        <Text style={styles.body}>
          {`This property's subscription has ended. Please contact the owner or manager${contactLine ? ` at ${contactLine}` : ""} to renew access. Property owners can sign in and renew instantly in Billing.`}
        </Text>

        <View style={styles.actions}>
          {email ? (
            <Pressable
              style={styles.button}
              onPress={() => Linking.openURL(`mailto:${email}`)}
            >
              <Text style={styles.buttonText}>Email owner</Text>
            </Pressable>
          ) : null}
          {phone ? (
            <Pressable
              style={styles.button}
              onPress={() =>
                Linking.openURL(`tel:${phone.replace(/[^\d+]/g, "")}`)
              }
            >
              <Text style={styles.buttonText}>Call owner</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable style={styles.backLink} onPress={onBack}>
          <Text style={styles.backText}>Back to login / terminal setup</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#faf8f4",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: "#fff",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    padding: 28,
    alignItems: "center",
    shadowColor: "#0f1f3d",
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  eyebrow: {
    color: "#6b7280",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
  },
  heading: {
    color: "#0f1f3d",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 12,
  },
  hotel: { color: "#6b7280", fontSize: 14, marginTop: 4 },
  body: {
    color: "#374151",
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 20,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 24,
  },
  button: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  buttonText: { color: "#0f1f3d", fontSize: 14, fontWeight: "600" },
  backLink: { marginTop: 28, padding: 8 },
  backText: { color: "#6b7280", fontSize: 14, textDecorationLine: "underline" },
});
