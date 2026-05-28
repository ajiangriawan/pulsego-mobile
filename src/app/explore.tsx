import { Ionicons } from "@expo/vector-icons";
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
import BottomNav from "../components/BottomNav";

export default function ExploreScreen() {
  const router = useRouter();

  // States Utama
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState({ lat: null, lng: null });

  // States Filter (Sesuai Web)
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [activeSort, setActiveSort] = useState("latest");

  // State Kategori Dinamis dari API
  const [categories, setCategories] = useState(["Semua"]);

  // Pilihan Sorting
  const sortOptions = [
    { id: "latest", label: "Terbaru/Terdekat" },
    { id: "price_asc", label: "Harga Termurah" },
    { id: "price_desc", label: "Harga Termahal" },
    { id: "name", label: "Abjad (A-Z)" },
  ];

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        fetchFields();
        return;
      }
      try {
        let location = await Location.getCurrentPositionAsync({});
        const lat = location.coords.latitude;
        const lng = location.coords.longitude;
        setUserLocation({ lat, lng });
        fetchFields(lat, lng);
      } catch (error) {
        fetchFields();
      }
    })();
  }, []);

  const fetchFields = async (
    lat = userLocation.lat,
    lng = userLocation.lng,
    search = searchQuery,
    category = activeCategory,
    sort = activeSort,
  ) => {
    setLoading(true);
    try {
      // GANTI URL NGROK KAMU DI SINI
      let apiUrl = `https://gondola-overreach-equation.ngrok-free.dev/api/fields?`;

      if (lat && lng) apiUrl += `lat=${lat}&lng=${lng}&`;
      if (search) apiUrl += `search=${search}&`;
      if (category && category !== "Semua") apiUrl += `category=${category}&`;
      if (sort) apiUrl += `sortBy=${sort}`;

      const response = await fetch(apiUrl, {
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });
      const result = await response.json();

      if (result.success) {
        setFields(result.data);
        // Gabungkan "Semua" dengan kategori dari database
        if (result.categories) {
          setCategories(["Semua", ...result.categories]);
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchFields(
      userLocation.lat,
      userLocation.lng,
      searchQuery,
      activeCategory,
      activeSort,
    );
  };

  // Logika Toggle Kategori (Persis seperti fungsi setType di Livewire)
  const handleCategoryPress = (category) => {
    const newCategory = activeCategory === category ? "Semua" : category;
    setActiveCategory(newCategory);
    fetchFields(
      userLocation.lat,
      userLocation.lng,
      searchQuery,
      newCategory,
      activeSort,
    );
  };

  const handleSortPress = (sortId) => {
    setActiveSort(sortId);
    fetchFields(
      userLocation.lat,
      userLocation.lng,
      searchQuery,
      activeCategory,
      sortId,
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />

      {/* HEADER: SEARCH, CATEGORY, & SORTING */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Eksplor Lapangan 🔍</Text>

        {/* Kolom Search */}
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#9CA3AF"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari lokasi atau nama..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery("");
                fetchFields(
                  userLocation.lat,
                  userLocation.lng,
                  "",
                  activeCategory,
                  activeSort,
                );
              }}
            >
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Kategori Dinamis */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryBtn,
                activeCategory === cat && styles.categoryBtnActive,
              ]}
              onPress={() => handleCategoryPress(cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  activeCategory === cat && styles.categoryTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Filter Sorting */}
        <View style={styles.sortWrapper}>
          <Ionicons name="filter" size={14} color="#6B7280" />
          <Text style={styles.sortLabel}>Urutkan:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortScroll}
          >
            {sortOptions.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.sortBtn,
                  activeSort === opt.id && styles.sortBtnActive,
                ]}
                onPress={() => handleSortPress(opt.id)}
              >
                <Text
                  style={[
                    styles.sortText,
                    activeSort === opt.id && styles.sortTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* DAFTAR LAPANGAN */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
      >
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#3A9E3F"
            style={{ marginTop: 40 }}
          />
        ) : fields.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="sad-outline" size={60} color="#D1D5DB" />
            <Text style={styles.emptyText}>Yah, lapangan tidak ditemukan.</Text>
          </View>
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
      </ScrollView>

      {/* BOTTOM NAVIGATION BAR */}
      <BottomNav activeRoute="explore" />
    </View>
  );
}

// === KOMPONEN FIELDCARD SAMA PERSIS ===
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  header: {
    backgroundColor: "white",
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 50,
    marginHorizontal: 20,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: "#374151" },

  filterScroll: {
    paddingHorizontal: 20,
    marginTop: 16,
    gap: 10,
    alignItems: "center",
  },
  categoryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "transparent",
  },
  categoryBtnActive: { backgroundColor: "#DCFCE7", borderColor: "#3A9E3F" },
  categoryText: { fontSize: 13, color: "#6B7280", fontWeight: "600" },
  categoryTextActive: { color: "#166534", fontWeight: "bold" },

  // Style untuk UI Sorting
  sortWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    paddingHorizontal: 20,
  },
  sortLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginLeft: 4,
    marginRight: 8,
    fontWeight: "bold",
  },
  sortScroll: { gap: 8, alignItems: "center" },
  sortBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sortBtnActive: { backgroundColor: "#111827", borderColor: "#111827" },
  sortText: { fontSize: 11, color: "#6B7280" },
  sortTextActive: { color: "white", fontWeight: "bold" },

  listContainer: { padding: 20, paddingBottom: 120 },
  emptyContainer: { alignItems: "center", marginTop: 60 },
  emptyText: { marginTop: 12, color: "#6B7280", fontSize: 14 },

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
