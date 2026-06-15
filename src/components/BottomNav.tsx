import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function BottomNav({ activeRoute }) {
  const router = useRouter();

  return (
    <View style={styles.bottomNav}>
      {/* 1. Beranda */}
      <TouchableOpacity style={styles.navItem} onPress={() => router.push("/")}>
        <Ionicons
          name={activeRoute === "home" ? "home" : "home-outline"}
          size={24}
          color={activeRoute === "home" ? "#3A9E3F" : "#9CA3AF"}
        />
        <Text
          style={[
            styles.navText,
            activeRoute === "home" && { color: "#3A9E3F" },
          ]}
        >
          Beranda
        </Text>
      </TouchableOpacity>

      {/* 2. Eksplor */}
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/explore")}
      >
        <Ionicons
          name={activeRoute === "explore" ? "compass" : "compass-outline"}
          size={24}
          color={activeRoute === "explore" ? "#3A9E3F" : "#9CA3AF"}
        />
        <Text
          style={[
            styles.navText,
            activeRoute === "explore" && { color: "#3A9E3F" },
          ]}
        >
          Eksplor
        </Text>
      </TouchableOpacity>

      {/* 3. Asisten AI (BARU - Di Tengah) */}
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/chat")}
      >
        <Ionicons
          name={activeRoute === "chat" ? "chatbubbles" : "chatbubbles-outline"}
          size={24}
          color={activeRoute === "chat" ? "#3A9E3F" : "#9CA3AF"}
        />
        <Text
          style={[
            styles.navText,
            activeRoute === "chat" && { color: "#3A9E3F" },
          ]}
        >
          Asisten
        </Text>
      </TouchableOpacity>

      {/* 4. Pesanan (Riwayat) */}
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/history")}
      >
        <Ionicons
          name={activeRoute === "history" ? "receipt" : "receipt-outline"}
          size={24}
          color={activeRoute === "history" ? "#3A9E3F" : "#9CA3AF"}
        />
        <Text
          style={[
            styles.navText,
            activeRoute === "history" && { color: "#3A9E3F" },
          ]}
        >
          Pesanan
        </Text>
      </TouchableOpacity>

      {/* 5. Profil */}
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => router.push("/profile")}
      >
        <Ionicons
          name={activeRoute === "profile" ? "person" : "person-outline"}
          size={24}
          color={activeRoute === "profile" ? "#3A9E3F" : "#9CA3AF"}
        />
        <Text
          style={[
            styles.navText,
            activeRoute === "profile" && { color: "#3A9E3F" },
          ]}
        >
          Profil
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 12,
    paddingBottom: Platform.OS === "ios" ? 24 : 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 10,
  },
  navItem: { alignItems: "center", justifyContent: "center" },
  navText: { fontSize: 10, fontWeight: "bold", marginTop: 4, color: "#9CA3AF" },
});
