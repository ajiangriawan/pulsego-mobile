import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import BottomNav from "../components/BottomNav"; // Pastikan path ini benar

export default function ProfileScreen() {
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      // Ambil token dari brankas HP
      const token = await SecureStore.getItemAsync("userToken");

      // Jika tidak ada token (belum login), tendang ke halaman login
      if (!token) {
        router.replace("/login");
        return;
      }

      // GANTI URL NGROK KAMU DI SINI
      const response = await fetch(
        "https://gondola-overreach-equation.ngrok-free.dev/api/user",
        {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`, // Bawa tiket masuknya!
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      const result = await response.json();

      if (result.success) {
        setUserData(result.data);
      } else {
        // Jika token tidak valid / kadaluarsa
        await SecureStore.deleteItemAsync("userToken");
        router.replace("/login");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Gagal mengambil data profil.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert("Konfirmasi", "Apakah kamu yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: async () => {
          setLoading(true);
          try {
            const token = await SecureStore.getItemAsync("userToken");

            // Beritahu server untuk menghapus token ini
            await fetch(
              "https://gondola-overreach-equation.ngrok-free.dev/api/logout",
              {
                method: "POST",
                headers: {
                  Accept: "application/json",
                  Authorization: `Bearer ${token}`,
                  "ngrok-skip-browser-warning": "true",
                },
              },
            );

            // Hapus token dari brankas HP
            await SecureStore.deleteItemAsync("userToken");

            // Arahkan kembali ke halaman Login
            router.replace("/login");
          } catch (error) {
            console.error(error);
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#3A9E3F" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* === HEADER PROFIL === */}
        <LinearGradient
          colors={["#1E6B2A", "#3A9E3F"]}
          style={styles.headerBackground}
        >
          <Text style={styles.headerTitle}>Profil Saya</Text>
        </LinearGradient>

        {/* === KARTU DATA USER === */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {userData?.name ? userData.name.charAt(0).toUpperCase() : "U"}
            </Text>
          </View>
          <Text style={styles.userName}>
            {userData?.name || "User PulseGo"}
          </Text>
          <Text style={styles.userEmail}>
            {userData?.email || "email@domain.com"}
          </Text>

          <View style={styles.badgeRole}>
            <Text style={styles.badgeRoleText}>
              {userData?.role === "admin" ? "⭐ Admin" : "Member"}
            </Text>
          </View>
        </View>

        {/* === MENU PENGATURAN === */}
        <View style={styles.menuContainer}>
          <Text style={styles.sectionTitle}>Pengaturan Akun</Text>

          <MenuOption
            icon="person-outline"
            title="Edit Profil"
            color="#374151"
            onPress={() => router.push("/edit-profile")}
          />
          <MenuOption
            icon="lock-closed-outline"
            title="Ganti Password"
            color="#374151"
            onPress={() => router.push("/change-password")}
          />
          <MenuOption
            icon="notifications-outline"
            title="Notifikasi"
            color="#374151"
            // Tambahkan onPress jika halaman notifikasi sudah siap nanti
          />

          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
            Pusat Bantuan
          </Text>
          <MenuOption
            icon="help-circle-outline"
            title="FAQ & Bantuan"
            color="#374151"
          />
          <MenuOption
            icon="document-text-outline"
            title="Syarat & Ketentuan"
            color="#374151"
          />

          {/* TOMBOL LOGOUT */}
          <TouchableOpacity style={styles.btnLogout} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text style={styles.btnLogoutText}>Keluar Akun</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* === KOMPONEN BOTTOM NAV KITA === */}
      <BottomNav activeRoute="profile" />
    </View>
  );
}

// === PERBAIKAN DI SINI: MENAMBAHKAN onPress ===
// Komponen bantuan untuk list menu
const MenuOption = ({ icon, title, color, onPress }) => (
  <TouchableOpacity style={styles.menuOptionBtn} onPress={onPress}>
    <View style={styles.menuOptionLeft}>
      <Ionicons name={icon} size={22} color={color} style={styles.menuIcon} />
      <Text style={styles.menuTitle}>{title}</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center" },

  headerBackground: {
    height: 180,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    alignItems: "center",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: "white" },

  profileCard: {
    backgroundColor: "white",
    marginHorizontal: 20,
    marginTop: -60,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "white",
    marginTop: -50,
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: "900", color: "#166534" },
  userName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  userEmail: { fontSize: 14, color: "#6B7280", marginBottom: 12 },
  badgeRole: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeRoleText: { fontSize: 12, fontWeight: "bold", color: "#374151" },

  menuContainer: { padding: 20, marginTop: 10 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },

  menuOptionBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 5,
    elevation: 1,
  },
  menuOptionLeft: { flexDirection: "row", alignItems: "center" },
  menuIcon: {
    marginRight: 12,
    backgroundColor: "#F3F4F6",
    padding: 8,
    borderRadius: 12,
  },
  menuTitle: { fontSize: 14, fontWeight: "600", color: "#374151" },

  btnLogout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  btnLogoutText: {
    color: "#EF4444",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
});
