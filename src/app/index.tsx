import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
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

  // === 1. STATE AUTENTIKASI ===
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userToken, setUserToken] = useState(null);

  // === 2. STATE NOTIFIKASI DINAMIS (Bukan Dummy Lagi) ===
  const [showNotif, setShowNotif] = useState(false);
  const [isCleared, setIsCleared] = useState(false);
  const [gameToday, setGameToday] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // === FUNGSI MENGECEK STATUS LOGIN DARI SECURE STORE ===
  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const token = await SecureStore.getItemAsync("userToken");
        if (token !== null) {
          setIsLoggedIn(true);
          setUserToken(token);
        } else {
          setIsLoggedIn(false);
        }
      } catch (error) {
        console.error("Gagal mengecek status login:", error);
      }
    };
    checkLoginStatus();
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.5,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [pulseAnim]);

  // Cek apakah ada notifikasi untuk memicu animasi lonceng
  const hasNotification =
    isLoggedIn && (gameToday !== null || recentBookings.length > 0);

  const fetchHomeData = async (lat = null, lng = null) => {
    try {
      let apiUrl = `${BASE_URL}/api/home`;
      if (lat && lng) {
        apiUrl += `?lat=${lat}&lng=${lng}`;
      }

      let headersConfig = {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      };

      if (userToken) {
        headersConfig["Authorization"] = `Bearer ${userToken}`;
      }

      const response = await fetch(apiUrl, {
        headers: headersConfig,
      });
      const result = await response.json();

      if (result.success) {
        setFields(result.data.popular_fields || []);

        // Tangkap data riwayat & jadwal main dari API Laravel
        if (result.data.game_today !== undefined) {
          setGameToday(result.data.game_today);
        }
        if (result.data.recent_bookings !== undefined) {
          setRecentBookings(result.data.recent_bookings);
        }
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
  }, [userToken]);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent={true}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <LinearGradient
          colors={["#1E6B2A", "#3A9E3F", "#6DBE4E"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroSection}
        >
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greetingText}>
                👋 Halo, {isLoggedIn ? "Sobat!" : "Sobat Olahraga!"}
              </Text>
              <Text style={styles.titleText}>
                Saatnya bermain{"\n"}hari ini! ⚽
              </Text>
              <View style={styles.locationBadge}>
                <Text style={styles.locationText}>{locationStatus}</Text>
              </View>
            </View>

            <View style={styles.profileContainer}>
              <TouchableOpacity
                style={styles.notificationBtn}
                onPress={() => setShowNotif(true)}
              >
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color="white"
                />
                {!isCleared && hasNotification && (
                  <View style={styles.dotContainer}>
                    <Animated.View
                      style={[
                        styles.pingDot,
                        {
                          transform: [{ scale: pulseAnim }],
                          opacity: pulseAnim.interpolate({
                            inputRange: [1, 1.5],
                            outputRange: [0.8, 0],
                          }),
                        },
                      ]}
                    />
                    <View style={styles.solidDot} />
                  </View>
                )}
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

        <View style={styles.mainContent}>
          <View style={styles.quickMenuContainer}>
            <MenuIcon
              icon="football"
              title="Eksplor"
              color="#16a34a"
              bg="#dcfce7"
              onPress={() => router.push("/explore")}
            />
            <MenuIcon
              icon="time"
              title="Riwayat"
              color="#ca8a04"
              bg="#fef3c7"
              onPress={() => {
                if (isLoggedIn) router.push("/history");
                else router.push("/login");
              }}
            />
            <MenuIcon
              icon="person"
              title="Profil"
              color="#2563eb"
              bg="#dbeafe"
              onPress={() => router.push("/profile")}
            />
          </View>

          <LinearGradient
            colors={["#1E6B2A", "#3A9E3F"]}
            style={styles.promoBanner}
          >
            <View style={styles.promoTextContainer}>
              <View style={styles.badgeNew}>
                <Text style={styles.badgeNewText}>PENGGUNA BARU</Text>
              </View>
              <Text style={styles.promoTitle}>Diskon 50% 🎉</Text>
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
                onPress={() => router.push(`/detail/${field.id}`)}
              />
            ))
          )}
        </View>
      </ScrollView>

      <BottomNav activeRoute="home" />

      {/* ===== MODAL DROPDOWN NOTIFIKASI ===== */}
      <Modal
        visible={showNotif}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowNotif(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowNotif(false)}
        >
          <TouchableWithoutFeedback>
            <View style={styles.notifDropdown}>
              <View style={styles.notifHeader}>
                <Text style={styles.notifHeaderTitle}>Notifikasi</Text>
                <View style={{ flexDirection: "row", gap: 12 }}>
                  {!isCleared && hasNotification && (
                    <TouchableOpacity onPress={() => setIsCleared(true)}>
                      <Text style={styles.notifClearText}>Bersihkan</Text>
                    </TouchableOpacity>
                  )}
                  {isLoggedIn && (
                    <TouchableOpacity
                      onPress={() => {
                        setShowNotif(false);
                        router.push("/history");
                      }}
                    >
                      <Text style={styles.notifHistoryText}>Lihat Riwayat</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <ScrollView style={{ maxHeight: 350 }}>
                {!isLoggedIn ? (
                  <View style={styles.notifEmpty}>
                    <Text style={{ fontSize: 40, marginBottom: 8 }}>🔒</Text>
                    <Text style={styles.notifEmptyTitle}>Akses Terbatas</Text>
                    <Text
                      style={[
                        styles.notifEmptyDesc,
                        { textAlign: "center", paddingHorizontal: 20 },
                      ]}
                    >
                      Silakan masuk (login) terlebih dahulu untuk melihat
                      aktivitas pemesanan dan notifikasi kamu.
                    </Text>
                    <TouchableOpacity
                      style={styles.btnLoginModal}
                      onPress={() => {
                        setShowNotif(false);
                        router.push("/login");
                      }}
                    >
                      <Text style={styles.btnLoginModalText}>
                        Masuk Sekarang
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : !isCleared && hasNotification ? (
                  <>
                    {gameToday && (
                      <TouchableOpacity
                        style={styles.notifItemToday}
                        onPress={() => {
                          setShowNotif(false);
                          router.push("/history");
                        }}
                      >
                        <View style={styles.notifIconToday}>
                          <Text style={{ fontSize: 18 }}>⚽</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.notifTitleToday}>
                            Jadwal Main Hari Ini!
                          </Text>
                          <Text style={styles.notifDesc}>
                            Jangan lupa, kamu ada jadwal di{" "}
                            <Text
                              style={{ fontWeight: "bold", color: "#1F2937" }}
                            >
                              {gameToday.field?.name || "Lapangan"}
                            </Text>
                            .
                          </Text>
                          <Text style={styles.notifCode}>
                            KODE: {gameToday.booking_code}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    )}

                    {recentBookings.map((booking) => {
                      const isSuccess =
                        booking.status === "paid" ||
                        booking.status === "dp_paid";
                      const isCancelled = booking.status === "cancelled";

                      let title = "Menunggu Pembayaran";
                      let desc = `Segera selesaikan pembayaran untuk pesanan ${booking.booking_code}.`;

                      if (isSuccess) {
                        title = "Pembayaran Berhasil";
                        desc = `Booking lapangan pesanan ${booking.booking_code} telah dikonfirmasi.`;
                      } else if (isCancelled) {
                        title = "Booking Dibatalkan";
                        desc = `Pesanan ${booking.booking_code} telah dibatalkan.`;
                      }

                      return (
                        <TouchableOpacity
                          key={booking.id}
                          style={styles.notifItem}
                          onPress={() => {
                            setShowNotif(false);
                            router.push("/history");
                          }}
                        >
                          <View
                            style={[
                              styles.notifIcon,
                              {
                                backgroundColor: isSuccess
                                  ? "#DBEAFE"
                                  : isCancelled
                                    ? "#FEE2E2"
                                    : "#FEF3C7",
                              },
                            ]}
                          >
                            <Text
                              style={{
                                color: isSuccess
                                  ? "#2563EB"
                                  : isCancelled
                                    ? "#DC2626"
                                    : "#D97706",
                                fontWeight: "900",
                                fontSize: 14,
                              }}
                            >
                              {isSuccess ? "✓" : isCancelled ? "✕" : "⏳"}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.notifTitle}>{title}</Text>
                            <Text style={styles.notifDesc}>{desc}</Text>
                            {/* Jika mau memunculkan waktu relatif, backend harus mengirim string difForHumans() */}
                            <Text style={styles.notifTime}>
                              {new Date(booking.created_at).toLocaleDateString(
                                "id-ID",
                              )}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </>
                ) : (
                  <View style={styles.notifEmpty}>
                    <Text style={{ fontSize: 40, marginBottom: 8 }}>📭</Text>
                    <Text style={styles.notifEmptyTitle}>
                      Belum ada notifikasi
                    </Text>
                    <Text style={styles.notifEmptyDesc}>
                      Aktivitas booking kamu akan muncul di sini.
                    </Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// === KOMPONEN BANTUAN ===
const MenuIcon = ({ icon, title, color, bg, onPress }) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress}>
    <View style={[styles.iconBox, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.menuTitle}>{title}</Text>
  </TouchableOpacity>
);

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
  dotContainer: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  solidDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F59E0B",
    borderWidth: 1.5,
    borderColor: "white",
    position: "absolute",
  },
  pingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FBBF24",
    position: "absolute",
  },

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
    width: "30%",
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

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight + 60 : 90,
    paddingHorizontal: 20,
    alignItems: "flex-end",
  },
  notifDropdown: {
    width: "95%",
    backgroundColor: "white",
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 15,
  },
  notifHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F9FAFB",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  notifHeaderTitle: { fontSize: 14, fontWeight: "bold", color: "#1F2937" },
  notifClearText: { fontSize: 10, fontWeight: "bold", color: "#9CA3AF" },
  notifHistoryText: { fontSize: 10, fontWeight: "bold", color: "#059669" },

  notifItemToday: {
    flexDirection: "row",
    padding: 16,
    backgroundColor: "#ECFDF5",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 12,
  },
  notifIconToday: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
  },
  notifTitleToday: {
    fontSize: 12,
    fontWeight: "900",
    color: "#065F46",
    marginBottom: 2,
  },
  notifCode: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#059669",
    marginTop: 4,
  },

  notifItem: {
    flexDirection: "row",
    padding: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 12,
  },
  notifIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  notifTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 2,
  },
  notifDesc: { fontSize: 11, color: "#6B7280", lineHeight: 16 },
  notifTime: {
    fontSize: 10,
    color: "#9CA3AF",
    fontWeight: "600",
    marginTop: 4,
  },

  notifEmpty: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  notifEmptyTitle: { fontSize: 14, fontWeight: "bold", color: "#1F2937" },
  notifEmptyDesc: { fontSize: 11, color: "#6B7280", marginTop: 4 },

  btnLoginModal: {
    marginTop: 16,
    backgroundColor: "#16A34A",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnLoginModalText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
});
