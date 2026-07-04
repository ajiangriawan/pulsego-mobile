import BottomNav from "@/src/components/BottomNav";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker"; // Import Kalender
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import RenderHtml from "react-native-render-html";
import BASE_URL from "../../../config";

const { width } = Dimensions.get("window");

export default function FieldDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [field, setField] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);

  const [isModalVisible, setModalVisible] = useState(false);

  // === STATE TANGGAL ===
  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false); // State memunculkan kalender

  // === STATE JAM ===
  const [timeSlots, setTimeSlots] = useState([]);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [selectedTimes, setSelectedTimes] = useState([]);

  useEffect(() => {
    fetchDetail();
    generateDates();
  }, [id]);

  useEffect(() => {
    if (selectedDate) {
      fetchAvailableTimes(selectedDate);
      setSelectedTimes([]);
    }
  }, [selectedDate]);

  const fetchDetail = async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/fields/${id}`, {
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });
      const result = await response.json();
      if (result.success) setField(result.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableTimes = async (dateStr) => {
    setLoadingTimes(true);

    try {
      const response = await fetch(
        `${BASE_URL}/api/fields/${id}/times?date=${dateStr}`,
        {
          headers: {
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      // Cek apakah URL API benar-benar merespons
      if (!response.ok) {
        throw new Error(`HTTP Error Status: ${response.status}`);
      }

      const result = await response.json();

      // Jika berhasil, gunakan murni data dari Laravel
      if (result.success && result.data) {
        setTimeSlots(result.data);
      } else {
        // Jika server mengembalikan success: false atau data kosong
        setTimeSlots([]);
      }
    } catch (error) {
      console.error("Gagal menarik jadwal dari Database:", error);
      setTimeSlots([]); // Pastikan kosong, JANGAN gunakan dummy
      Alert.alert(
        "Gagal Memuat Jadwal",
        "Pastikan rute API di Laravel sudah didaftarkan dan URL Ngrok masih aktif.",
      );
    } finally {
      setLoadingTimes(false);
    }
  };

  const generateDates = () => {
    const nextDays = [];
    const today = new Date();
    const dayNames = ["Ming", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const fullDate = date.toISOString().split("T")[0];
      const dayName = dayNames[date.getDay()];
      const dateNum = date.getDate().toString().padStart(2, "0");
      nextDays.push({ fullDate, dayName, dateNum });
    }
    setDates(nextDays);
    setSelectedDate(nextDays[0].fullDate);
  };

  // === FUNGSI MENANGANI PILIHAN KALENDER KUSTOM ===
  const onDateChange = (event, selectedDateFromPicker) => {
    setShowDatePicker(Platform.OS === "ios"); // Di Android, kalender otomatis tertutup
    if (selectedDateFromPicker) {
      const fullDate = selectedDateFromPicker.toISOString().split("T")[0];
      setSelectedDate(fullDate);

      // Cek apakah tanggal kustom ada di barisan 7 hari. Jika tidak, tambahkan di paling depan.
      const isDateExist = dates.find((d) => d.fullDate === fullDate);
      if (!isDateExist) {
        const dayNames = ["Ming", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
        const dayName = dayNames[selectedDateFromPicker.getDay()];
        const dateNum = selectedDateFromPicker
          .getDate()
          .toString()
          .padStart(2, "0");

        // Sisipkan tanggal baru di array
        setDates([{ fullDate, dayName, dateNum }, ...dates]);
      }
    }
  };

  const handleScroll = (event) => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveSlide(slide);
  };

  const toggleTimeSlot = (slot) => {
    if (slot.is_booked) return;

    const isAlreadySelected = selectedTimes.find(
      (t) => t.start_time === slot.start,
    );
    if (isAlreadySelected) {
      setSelectedTimes(
        selectedTimes.filter((t) => t.start_time !== slot.start),
      );
    } else {
      setSelectedTimes([
        ...selectedTimes,
        {
          start_time: slot.start,
          end_time: slot.end,
          price: Number(slot.price),
        },
      ]);
    }
  };

  const handleGoToCheckout = () => {
    if (selectedTimes.length === 0) return;

    setModalVisible(false);
    router.push({
      pathname: "/checkout",
      params: {
        field_id: field.id,
        field_name: field.name,
        booking_date: selectedDate,
        dp_percent: field.min_dp_percent || 50,
        items: JSON.stringify(selectedTimes),
      },
    });
  };

  if (loading || !field) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#3A9E3F" />
      </View>
    );
  }

  const subtotal = selectedTimes.reduce((sum, item) => sum + item.price, 0);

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
        {/* Gallery Slider */}
        <View style={styles.imageContainer}>
          {field?.images && field.images.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                {field.images.map((imgUrl, index) => (
                  <Image
                    key={index}
                    source={{ uri: imgUrl }}
                    style={styles.sliderImage}
                  />
                ))}
              </ScrollView>
              <View style={styles.paginationContainer}>
                {field.images.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.dot,
                      activeSlide === index ? styles.activeDot : null,
                    ]}
                  />
                ))}
              </View>
            </>
          ) : (
            <View style={[styles.sliderImage, styles.placeholderImage]}>
              <Ionicons name="images-outline" size={60} color="#3A9E3F" />
              <Text style={styles.placeholderText}>Foto tidak tersedia</Text>
            </View>
          )}

          <LinearGradient
            colors={["rgba(0,0,0,0.7)", "transparent"]}
            style={styles.backGradient}
            pointerEvents="none"
          />
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Info Lapangan */}
        <View style={styles.contentWrapper}>
          <View style={styles.mainInfo}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.fieldName}>{field?.name}</Text>
              <Text style={styles.fieldType}>📌 {field?.type}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={16} color="#854D0E" />
              <Text style={styles.ratingText}>4.8</Text>
            </View>
          </View>
          <Text style={styles.sectionTitle}>Deskripsi</Text>
          {field?.description ? (
            <RenderHtml
              contentWidth={width}
              source={{ html: field.description }}
              tagsStyles={{
                p: {
                  fontSize: 14,
                  color: "#4B5563",
                  lineHeight: 22,
                  marginTop: 0,
                  marginBottom: 10,
                },
                strong: {
                  fontWeight: "bold",
                  color: "#111827",
                },
              }}
            />
          ) : (
            <Text style={styles.description}>Tidak ada deskripsi</Text>
          )}
          <Text style={styles.sectionTitle}>Fasilitas</Text>
          <View style={styles.facilityGrid}>
            {field?.facilities?.map((item, index) => (
              <View key={index} style={styles.facilityItem}>
                <Ionicons name="checkmark-circle" size={18} color="#3A9E3F" />
                <Text style={styles.facilityText}>{item}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.sectionTitle}>Lokasi</Text>
          <View style={styles.locationBox}>
            <Ionicons
              name="location"
              size={20}
              color="#3A9E3F"
              style={{ marginTop: 3 }}
            />
            <Text style={styles.addressText}>{field?.address}</Text>
          </View>
        </View>
      </ScrollView>

      {/* BOTTOM BAR FIX */}
      <View style={styles.bottomBarFixed}>
        <View>
          <Text style={styles.priceLabelFixed}>Mulai dari</Text>
          <Text style={styles.priceValueFixed}>
            Rp {field?.price_formatted}{" "}
            <Text style={{ fontSize: 12, color: "#9CA3AF" }}>/jam</Text>
          </Text>
        </View>
        <TouchableOpacity
          style={styles.btnTriggerPopup}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.btnTriggerPopupText}>Pilih Jadwal</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL BOTTOM SHEET */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={{ flex: 1 }}
            onPress={() => setModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tentukan Jadwal</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.btnCloseModal}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.popupSectionTitle}>Pilih Tanggal</Text>

            {/* WADAH SCROLL TANGGAL & TOMBOL KALENDER */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <TouchableOpacity
                style={styles.btnCalendar}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar" size={24} color="#3A9E3F" />
                <Text style={styles.btnCalendarText}>Lainnya</Text>
              </TouchableOpacity>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginLeft: 12 }}
              >
                {dates.map((date, index) => {
                  const isSelected = selectedDate === date.fullDate;
                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.dateCard,
                        isSelected && styles.dateCardActive,
                      ]}
                      onPress={() => setSelectedDate(date.fullDate)}
                    >
                      <Text
                        style={[styles.dateDay, isSelected && styles.textWhite]}
                      >
                        {date.dayName}
                      </Text>
                      <Text
                        style={[styles.dateNum, isSelected && styles.textWhite]}
                      >
                        {date.dateNum}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Komponen Kalender Bawaan HP */}
            {showDatePicker && (
              <DateTimePicker
                value={selectedDate ? new Date(selectedDate) : new Date()}
                mode="date"
                display="default"
                minimumDate={new Date()} // Cegah booking di masa lalu
                onChange={onDateChange}
              />
            )}

            <Text style={styles.popupSectionTitle}>Pilih Jam Bermain</Text>
            <ScrollView
              style={{ maxHeight: 250 }}
              showsVerticalScrollIndicator={false}
            >
              {loadingTimes ? (
                <ActivityIndicator
                  size="small"
                  color="#3A9E3F"
                  style={{ marginTop: 20 }}
                />
              ) : timeSlots.length === 0 ? (
                <Text
                  style={{
                    textAlign: "center",
                    color: "#9CA3AF",
                    marginTop: 20,
                  }}
                >
                  Tidak ada jadwal tersedia hari ini.
                </Text>
              ) : (
                <View style={styles.timeGrid}>
                  {timeSlots.map((slot, index) => {
                    const isSelected = selectedTimes.find(
                      (t) => t.start_time === slot.start,
                    );
                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.timeSlot,
                          isSelected && styles.timeSlotActive,
                          slot.is_booked && styles.timeSlotBooked,
                        ]}
                        onPress={() => toggleTimeSlot(slot)}
                        disabled={slot.is_booked}
                      >
                        <Text
                          style={[
                            styles.timeText,
                            isSelected && styles.textWhite,
                            slot.is_booked && styles.textBooked,
                          ]}
                        >
                          {slot.start} - {slot.end}
                        </Text>

                        {slot.is_booked ? (
                          <View style={styles.badgeBooked}>
                            <Text style={styles.badgeBookedText}>Terisi</Text>
                          </View>
                        ) : (
                          <Text
                            style={[
                              styles.timePrice,
                              isSelected && styles.textWhite,
                            ]}
                          >
                            Rp {Number(slot.price).toLocaleString("id-ID")}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <View>
                <Text style={styles.modalTotalLabel}>
                  {selectedTimes.length > 0
                    ? `Total (${selectedTimes.length} Jam)`
                    : "Belum ada pilihan"}
                </Text>
                <Text style={styles.modalTotalPrice}>
                  Rp {subtotal.toLocaleString("id-ID")}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.btnLanjut,
                  selectedTimes.length === 0 && { backgroundColor: "#9CA3AF" },
                ]}
                onPress={handleGoToCheckout}
                disabled={selectedTimes.length === 0}
              >
                <Text style={styles.btnLanjutText}>Checkout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <BottomNav activeRoute="explore" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center" },

  imageContainer: { height: 350, width: width, position: "relative" },
  sliderImage: { width: width, height: 350, resizeMode: "cover" },
  paginationContainer: {
    position: "absolute",
    bottom: 40,
    flexDirection: "row",
    width: "100%",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  activeDot: { width: 24, backgroundColor: "white" },
  placeholderImage: {
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: "#3A9E3F",
    marginTop: 10,
    fontSize: 14,
    fontWeight: "500",
  },
  backGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  backButton: {
    position: "absolute",
    top: Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  contentWrapper: {
    padding: 20,
    marginTop: -30,
    marginBottom: 60,
    backgroundColor: "white",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  mainInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  fieldName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  fieldType: { fontSize: 14, color: "#6B7280", fontWeight: "500" },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF9C3",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  ratingText: { marginLeft: 4, fontWeight: "bold", color: "#854D0E" },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 24,
    marginBottom: 12,
  },
  description: { fontSize: 14, color: "#4B5563", lineHeight: 22 },
  facilityGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  facilityItem: {
    flexDirection: "row",
    alignItems: "center",
    width: "45%",
    marginBottom: 8,
  },
  facilityText: { marginLeft: 8, color: "#374151", fontSize: 13 },
  locationBox: {
    flexDirection: "row",
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 16,
    alignItems: "flex-start",
  },
  addressText: {
    flex: 1,
    marginLeft: 12,
    color: "#4B5563",
    fontSize: 13,
    lineHeight: 18,
  },

  bottomBarFixed: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    marginBottom: 100,
    backgroundColor: "white",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 20,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
  },
  priceLabelFixed: { fontSize: 12, color: "#6B7280" },
  priceValueFixed: { fontSize: 20, fontWeight: "bold", color: "#3A9E3F" },
  btnTriggerPopup: {
    backgroundColor: "#3A9E3F",
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 16,
  },
  btnTriggerPopupText: { color: "white", fontWeight: "bold", fontSize: 16 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    minHeight: "60%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: "#111827" },
  btnCloseModal: { padding: 4, backgroundColor: "#F3F4F6", borderRadius: 20 },
  popupSectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 12,
    marginTop: 10,
  },

  // Gaya Tombol Kalender Baru
  btnCalendar: {
    width: 65,
    height: 75,
    borderRadius: 16,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3A9E3F",
    borderStyle: "dashed",
  },
  btnCalendarText: {
    fontSize: 10,
    color: "#3A9E3F",
    fontWeight: "bold",
    marginTop: 4,
  },

  dateCard: {
    width: 65,
    height: 75,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "transparent",
  },
  dateCardActive: { backgroundColor: "#3A9E3F", borderColor: "#1E6B2A" },
  dateDay: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 2,
    fontWeight: "600",
  },
  dateNum: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  textWhite: { color: "white" },

  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingBottom: 20,
  },
  timeSlot: {
    width: "48%",
    paddingVertical: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  timeSlotActive: { backgroundColor: "#3A9E3F", borderColor: "#1E6B2A" },
  timeSlotBooked: { backgroundColor: "#F3F4F6", opacity: 0.6 },
  timeText: { fontSize: 14, fontWeight: "bold", color: "#374151" },
  textBooked: { color: "#9CA3AF" },
  timePrice: {
    fontSize: 11,
    color: "#3A9E3F",
    fontWeight: "bold",
    marginTop: 4,
  },
  badgeBooked: {
    backgroundColor: "#E5E7EB",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  badgeBookedText: { fontSize: 10, color: "#6B7280", fontWeight: "bold" },

  modalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  modalTotalLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 2,
  },
  modalTotalPrice: { fontSize: 18, fontWeight: "900", color: "#111827" },
  btnLanjut: {
    backgroundColor: "#3A9E3F",
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 16,
  },
  btnLanjutText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
