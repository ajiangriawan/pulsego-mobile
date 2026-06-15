import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import BASE_URL from "../.././config";
import BottomNav from "../components/BottomNav";

export default function HomeScreen() {
  const router = useRouter();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locationStatus, setLocationStatus] = useState(
    "📍 Menunggu akses lokasi...",
  );

  const fetchHomeData = async (lat = null, lng = null) => {
    try {
      // 1. Buat variabel berisi TEKS alamat URL-nya saja (tanpa await fetch)
      let apiUrl = `${BASE_URL}/api/home`;

      // 2. Tambahkan parameter lokasi jika ada
      if (lat && lng) {
        apiUrl += `?lat=${lat}&lng=${lng}`;
      }

      // 3. BARU eksekusi fetch-nya di sini menggunakan apiUrl yang sudah utuh
      const response = await fetch(apiUrl, {
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true", // Jangan lupa ini untuk Ngrok
        },
      });

      const result = await response.json();

      if (result.success) {
        setFields(result.data.popular_fields);
      }
    } catch (error) {
      console.error("Gagal mengambil data API:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setLocationStatus("📍 Izin lokasi ditolak");
        fetchHomeData();
        return;
      }

      setLocationStatus("📍 Membaca koordinat GPS...");

      try {
        let location = await Location.getCurrentPositionAsync({});
        const currentLat = location.coords.latitude;
        const currentLng = location.coords.longitude;

        setLocationStatus("📍 Lokasi ditemukan!");
        fetchHomeData(currentLat, currentLng);
      } catch (error) {
        setLocationStatus("📍 Gagal mendapatkan lokasi");
        fetchHomeData();
      }
    })();
  }, []);

  return (
    // Gunakan View biasa di root, bukan SafeAreaView, agar konten bisa naik penuh
    <View style={styles.container}>
      {/* ===== KONFIGURASI STATUS BAR ===== */}
      {/* translucent=true memaksa konten merangsek naik ke area jam */}
      <StatusBar
        barStyle="light-content" // Warna jam & baterai putih
        backgroundColor="transparent" // Latar belakang jam transparan
        translucent={true} // KONTEN NAIK KE ATAS!
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }} // Jarak agar tidak tertutup nav bawah
      >
        {/* ===== HERO / HEADER SECTION (GRADASI HINGGA KE ATAS LAYAR) ===== */}
        <LinearGradient
          colors={["#1E6B2A", "#3A9E3F", "#6DBE4E"]} // Gradasi tema PulseGo
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroSection} // Perhatikan padding di style ini
        >
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greetingText}>👋 Halo, Sobat Olahraga!</Text>
              <Text style={styles.titleText}>
                Saatnya bermain{"\n"}hari ini! ⚽
              </Text>

              <View style={styles.locationBadge}>
                <Text style={styles.locationText}>{locationStatus}</Text>
              </View>
            </View>

            <View style={styles.profileContainer}>
              <TouchableOpacity style={styles.notificationBtn}>
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color="white"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={20}
              color="#9CA3AF"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari lapangan terdekat..."
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </LinearGradient>

        {/* ===== MAIN WRAPPER ===== */}
        <View style={styles.mainContent}>
          {/* Quick Menu */}
          <View style={styles.quickMenuContainer}>
            <MenuIcon
              icon="football"
              title="Explor"
              color="#16a34a"
              bg="#dcfce7"
              onPress={() => router.push("/explore")}
            />
            <MenuIcon
              icon="time"
              title="Riwayat"
              color="#ca8a04"
              bg="#fef3c7"
              onPress={() => router.push("/history")}
            />
            {/* <MenuIcon
              icon="wallet"
              title="Bayar"
              color="#9333ea"
              bg="#ede9fe"
            /> */}
            <MenuIcon
              icon="person"
              title="Profil"
              color="#2563eb"
              bg="#dbeafe"
              onPress={() => router.push("/profile")}
            />
          </View>

          {/* Promo Banner */}
          <LinearGradient
            colors={["#1E6B2A", "#3A9E3F"]}
            style={styles.promoBanner}
          >
            <View style={styles.promoTextContainer}>
              <View style={styles.badgeNew}>
                <Text style={styles.badgeNewText}>PENGGUNA BARU</Text>
              </View>
              <Text style={styles.promoTitle}>Diskon 10% 🎉</Text>
              <Text style={styles.promoSub}>Untuk booking pertama kamu!</Text>
            </View>
            <Text style={styles.promoEmoji}>⚽</Text>
          </LinearGradient>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Lapangan Terdekat 🔥</Text>
            <TouchableOpacity onPress={() => router.push("/explore")}>
              <Text style={styles.seeAllText}>Lihat Semua ➔</Text>
            </TouchableOpacity>
          </View>

          {/* Render Data Dinamis */}
          {/* Render Data Dinamis */}
          {loading ? (
            <ActivityIndicator
              size="large"
              color="#3A9E3F"
              style={{ marginTop: 20 }}
            />
          ) : (
            fields.map((field) => (
              <FieldCard
                key={field.id}
                name={field.name}
                type={field.type}
                price={field.price_formatted}
                distance={
                  field.distance ? field.distance : "Jarak belum dihitung"
                }
                rating={field.rating}
                imageUrl={field.image_url}
                onPress={() => router.push(`/detail/${field.id}`)} // <--- PASTIKAN BARIS INI ADA
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* ===== BOTTOM NAVIGATION BAR ===== */}
      <BottomNav activeRoute="home" />
    </View>
  );
}
// === KOMPONEN BANTUAN ===
// Tambahkan onPress di dalam kurung dan di dalam TouchableOpacity
const MenuIcon = ({ icon, title, color, bg, onPress }) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress}>
    <View style={[styles.iconBox, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.menuTitle}>{title}</Text>
  </TouchableOpacity>
);

// INI ADALAH FIELDCARD YANG BARU (Sudah menerima properti onPress)
const FieldCard = ({
  name,
  type,
  price,
  distance,
  rating,
  imageUrl,
  onPress,
}) => (
  <TouchableOpacity style={styles.card} onPress={onPress}>
    <View style={styles.cardImageContainer}>
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.placeholderImage}>
          <Text style={{ fontSize: 40 }}>⚽</Text>
        </View>
      )}
      <View style={styles.badgeType}>
        <Text style={styles.badgeTypeText}>📌 {type}</Text>
      </View>
      <View style={styles.badgeRating}>
        <Text style={styles.badgeRatingText}>★ {rating}</Text>
      </View>
    </View>
    <View style={styles.cardContent}>
      <Text style={styles.cardTitle}>{name}</Text>
      <Text style={styles.cardAddress}>📍 {distance}</Text>
      <View style={styles.cardFooter}>
        <View>
          <Text style={styles.cardPrice}>Rp {price}</Text>
          <Text style={styles.cardUnit}>/jam</Text>
        </View>
        <View style={styles.btnBooking}>
          <Text style={styles.btnBookingText}>Booking</Text>
        </View>
      </View>
    </View>
  </TouchableOpacity>
);

// === STYLES ===
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  heroSection: {
    paddingHorizontal: 20,
    // === KUNCI UTAMA ===
    // paddingTop harus membaca tinggi StatusBar asli (untuk Android)
    // agar konten tidak tertabrak jam, tapi gradasi tetap naik penuh ke atas.
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 50,
    paddingBottom: 40,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  greetingText: {
    color: "#BBF7D0",
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 4,
  },
  titleText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    lineHeight: 32,
  },
  locationBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  locationText: { color: "#FFFFFF", fontSize: 10, fontWeight: "bold" },
  profileContainer: { flexDirection: "row", alignItems: "center", gap: 10 },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.5)",
  },
  avatarText: { color: "white", fontWeight: "900", fontSize: 16 },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 50,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: "#374151" },
  mainContent: { paddingHorizontal: 20, marginTop: -20 },
  quickMenuContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  menuItem: {
    backgroundColor: "white",
    width: "22%",
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  menuTitle: { fontSize: 10, fontWeight: "bold", color: "#374151" },
  promoBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
  },
  badgeNew: {
    backgroundColor: "#FACC15",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  badgeNewText: { fontSize: 9, fontWeight: "900", color: "#713F12" },
  promoTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginBottom: 4,
  },
  promoSub: { fontSize: 12, color: "#DCFCE7" },
  promoEmoji: { fontSize: 50 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: "bold", color: "#111827" },
  seeAllText: { fontSize: 12, fontWeight: "bold", color: "#3A9E3F" },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
  },
  cardImageContainer: {
    height: 160,
    backgroundColor: "#DCFCE7",
    position: "relative",
  },
  placeholderImage: { flex: 1, justifyContent: "center", alignItems: "center" },
  badgeType: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
  },
  badgeTypeText: { fontSize: 10, fontWeight: "bold", color: "#374151" },
  badgeRating: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "#FACC15",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
  },
  badgeRatingText: { fontSize: 10, fontWeight: "bold", color: "#713F12" },
  cardContent: { padding: 16 },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  cardAddress: { fontSize: 12, color: "#6B7280", marginBottom: 12 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
  },
  cardPrice: { fontSize: 16, fontWeight: "900", color: "#3A9E3F" },
  cardUnit: { fontSize: 10, color: "#9CA3AF" },
  btnBooking: {
    backgroundColor: "#ECFDF5",
    borderColor: "#D1FAE5",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  btnBookingText: { color: "#047857", fontSize: 10, fontWeight: "bold" },

  // === BOTTOM NAVIGATION BAR (STYLES TETAP SAMA) ===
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
