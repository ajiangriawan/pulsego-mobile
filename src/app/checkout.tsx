import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import BASE_URL from "../../config";

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();

  const fieldId = params.field_id;
  const fieldName = params.field_name;
  const bookingDate = params.booking_date;
  const dpPercent = Number(params.dp_percent) || 50;

  const itemsString = params.items || "[]";
  const selectedItems = JSON.parse(itemsString);

  const [paymentType, setPaymentType] = useState("full");
  const [loading, setLoading] = useState(false);

  // === STATE WEBVIEW MIDTRANS ===
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [showPaymentWeb, setShowPaymentWeb] = useState(false);

  // === STATE PROMO/VOUCHER ===
  const [promos, setPromos] = useState([]);
  const [selectedPromo, setSelectedPromo] = useState(null);
  const [showPromoModal, setShowPromoModal] = useState(false);

  useEffect(() => {
    fetchPromos();
  }, []);

  const fetchPromos = async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/promos`, {
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });
      const result = await response.json();
      if (result.success) setPromos(result.data);
    } catch (error) {
      console.error("Gagal memuat promo:", error);
    }
  };

  const subtotal = selectedItems.reduce((total, item) => total + item.price, 0);

  let discountAmount = 0;
  if (selectedPromo) {
    if (selectedPromo.discount_type === "percent") {
      discountAmount = subtotal * (selectedPromo.discount_amount / 100);
    } else {
      discountAmount = selectedPromo.discount_amount;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const tax = afterDiscount * 0.11;
  const grandTotal = afterDiscount + tax;

  const amountToPay =
    paymentType === "dp" ? grandTotal * (dpPercent / 100) : grandTotal;

  const handleProcessCheckout = async () => {
    setLoading(true);
    try {
      const token = await SecureStore.getItemAsync("userToken");
      if (!token) {
        Alert.alert("Akses Ditolak", "Silakan login terlebih dahulu.");
        router.replace("/login");
        return;
      }

      const payload = {
        field_id: fieldId,
        booking_date: bookingDate,
        payment_type: paymentType,
        subtotal: subtotal,
        promo_id: selectedPromo ? selectedPromo.id : null,
        items: selectedItems,
      };

      const response = await fetch(`${BASE_URL}/api/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        setPaymentUrl(result.payment_url);
        setShowPaymentWeb(true);
      } else {
        Alert.alert("Gagal Checkout", result.message);
      }
    } catch (error) {
      Alert.alert("Error", "Terjadi kesalahan sistem saat memproses checkout.");
    } finally {
      setLoading(false);
    }
  };

  const handleClosePayment = () => {
    setShowPaymentWeb(false);
    router.replace("/history");
  };

  // === PERBAIKAN LOGIKA REDIRECT ===
  const handleNavChange = (navState) => {
    const url = navState.url;

    if (
      url.includes("thepulsego.com") ||
      url.includes("transaction_status=settlement") ||
      url.includes("transaction_status=pending") ||
      url.includes("transaction_status=deny") ||
      url.includes("status_code=200") ||
      url.includes("status_code=201")
    ) {
      handleClosePayment();
      return false;
    }

    return true;
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rincian Pemesanan</Text>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Lapangan</Text>
            <Text style={styles.rowValue}>{fieldName}</Text>
          </View>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Tanggal</Text>
            <Text style={styles.rowValue}>{bookingDate}</Text>
          </View>

          <View style={styles.divider} />
          <Text style={styles.scheduleTitle}>Jam Bermain:</Text>
          {selectedItems.map((item, index) => (
            <View key={index} style={styles.rowItem}>
              <Text style={styles.scheduleTime}>
                • {item.start_time} - {item.end_time}
              </Text>
              <Text style={styles.schedulePrice}>
                Rp {item.price.toLocaleString("id-ID")}
              </Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.promoCard}
          onPress={() => setShowPromoModal(true)}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="ticket" size={24} color="#3A9E3F" />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.promoTitle}>Makin hemat pakai promo!</Text>
              {selectedPromo ? (
                <Text style={styles.promoAppliedText}>
                  Voucher terpasang: {selectedPromo.code}
                </Text>
              ) : (
                <Text style={styles.promoDesc}>
                  Ketuk untuk melihat voucher
                </Text>
              )}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Metode Pembayaran</Text>
          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentType === "full" && styles.paymentOptionActive,
            ]}
            onPress={() => setPaymentType("full")}
          >
            <Ionicons
              name={
                paymentType === "full" ? "radio-button-on" : "radio-button-off"
              }
              size={24}
              color={paymentType === "full" ? "#3A9E3F" : "#D1D5DB"}
            />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.paymentOptionTitle}>Bayar Lunas (100%)</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentType === "dp" && styles.paymentOptionActive,
              { marginBottom: 0 },
            ]}
            onPress={() => setPaymentType("dp")}
          >
            <Ionicons
              name={
                paymentType === "dp" ? "radio-button-on" : "radio-button-off"
              }
              size={24}
              color={paymentType === "dp" ? "#3A9E3F" : "#D1D5DB"}
            />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.paymentOptionTitle}>
                Bayar DP ({dpPercent}%)
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rincian Harga</Text>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Subtotal</Text>
            <Text style={styles.rowValue}>
              Rp {subtotal.toLocaleString("id-ID")}
            </Text>
          </View>

          {selectedPromo && (
            <View style={styles.rowItem}>
              <Text style={[styles.rowLabel, { color: "#16A34A" }]}>
                Diskon ({selectedPromo.code})
              </Text>
              <Text style={[styles.rowValue, { color: "#16A34A" }]}>
                - Rp {discountAmount.toLocaleString("id-ID")}
              </Text>
            </View>
          )}

          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>PPN (11%)</Text>
            <Text style={styles.rowValue}>
              Rp {tax.toLocaleString("id-ID")}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowItem}>
            <Text
              style={[
                styles.rowLabel,
                { fontWeight: "bold", color: "#111827" },
              ]}
            >
              Total Keseluruhan
            </Text>
            <Text
              style={[styles.rowValue, { fontWeight: "bold", fontSize: 16 }]}
            >
              Rp {grandTotal.toLocaleString("id-ID")}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}
      >
        <View>
          <Text style={styles.footerLabel}>Total Tagihan Sekarang:</Text>
          <Text style={styles.footerPrice}>
            Rp {amountToPay.toLocaleString("id-ID")}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.btnCheckout}
          onPress={handleProcessCheckout}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.btnCheckoutText}>Bayar Sekarang</Text>
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={showPromoModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPromoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={{ flex: 1 }}
            onPress={() => setShowPromoModal(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Voucher</Text>
              <TouchableOpacity
                onPress={() => setShowPromoModal(false)}
                style={styles.btnCloseModal}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {promos.length === 0 ? (
                <Text style={styles.emptyText}>
                  Yah, belum ada voucher yang tersedia saat ini.
                </Text>
              ) : (
                promos.map((promo, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.promoItemCard,
                      selectedPromo?.id === promo.id &&
                        styles.promoItemCardActive,
                    ]}
                    onPress={() => {
                      setSelectedPromo(
                        selectedPromo?.id === promo.id ? null : promo,
                      );
                      setShowPromoModal(false);
                    }}
                  >
                    <View style={styles.promoItemIcon}>
                      <Ionicons
                        name="pricetag"
                        size={24}
                        color={
                          selectedPromo?.id === promo.id ? "white" : "#3A9E3F"
                        }
                      />
                    </View>
                    <View style={styles.promoItemInfo}>
                      <Text style={styles.promoItemCode}>{promo.code}</Text>
                      <Text style={styles.promoItemDesc}>
                        Diskon{" "}
                        {promo.discount_type === "percent"
                          ? `${promo.discount_amount}%`
                          : `Rp ${promo.discount_amount.toLocaleString("id-ID")}`}
                      </Text>
                    </View>
                    <Ionicons
                      name={
                        selectedPromo?.id === promo.id
                          ? "checkmark-circle"
                          : "ellipse-outline"
                      }
                      size={24}
                      color={
                        selectedPromo?.id === promo.id ? "#3A9E3F" : "#D1D5DB"
                      }
                    />
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPaymentWeb}
        animationType="slide"
        onRequestClose={handleClosePayment}
        style={styles.modalPayment}
      >
        <View style={styles.modalWebHeader}>
          <Text style={styles.modalWebTitle}>Pembayaran</Text>
          <TouchableOpacity onPress={handleClosePayment}>
            <Text style={styles.modalWebClose}>Tutup</Text>
          </TouchableOpacity>
        </View>
        {paymentUrl && (
          <WebView
            source={{ uri: paymentUrl }}
            style={{ flex: 1 }}
            onNavigationStateChange={handleNavChange}
            onShouldStartLoadWithRequest={handleNavChange} // <--- PENAMBAHAN SATPAM
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  content: { padding: 20, paddingBottom: 100 },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },
  rowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  rowLabel: { fontSize: 14, color: "#6B7280" },
  rowValue: { fontSize: 14, fontWeight: "600", color: "#111827" },
  divider: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 12 },
  scheduleTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
    marginBottom: 8,
  },
  scheduleTime: { fontSize: 14, color: "#374151" },
  schedulePrice: { fontSize: 14, fontWeight: "bold", color: "#374151" },

  promoCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  promoTitle: { fontSize: 14, fontWeight: "bold", color: "#111827" },
  promoDesc: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  promoAppliedText: {
    fontSize: 12,
    color: "#16A34A",
    fontWeight: "bold",
    marginTop: 2,
  },

  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 12,
    backgroundColor: "#F9FAFB",
  },
  paymentOptionActive: { borderColor: "#3A9E3F", backgroundColor: "#F0FDF4" },
  paymentOptionTitle: { fontSize: 14, fontWeight: "bold", color: "#111827" },

  footer: {
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerLabel: { fontSize: 12, color: "#6B7280", marginBottom: 4 },
  footerPrice: { fontSize: 20, fontWeight: "900", color: "#3A9E3F" },
  btnCheckout: {
    backgroundColor: "#3A9E3F",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 150,
    alignItems: "center",
  },
  btnCheckoutText: { color: "white", fontWeight: "bold", fontSize: 15 },

  modalWebHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 50,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalPayment: {
    marginBottom: 16,
  },
  modalWebTitle: { fontSize: 16, fontWeight: "bold", color: "#111827" },
  modalWebClose: { fontSize: 14, color: "#DC2626", fontWeight: "bold" },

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
    minHeight: "50%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: "#111827" },
  btnCloseModal: { padding: 4, backgroundColor: "#F3F4F6", borderRadius: 20 },
  emptyText: { textAlign: "center", color: "#9CA3AF", marginTop: 30 },

  promoItemCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 12,
    backgroundColor: "#F9FAFB",
  },
  promoItemCardActive: { borderColor: "#3A9E3F", backgroundColor: "#F0FDF4" },
  promoItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },
  promoItemInfo: { flex: 1, marginLeft: 12 },
  promoItemCode: { fontSize: 15, fontWeight: "bold", color: "#111827" },
  promoItemDesc: { fontSize: 12, color: "#6B7280", marginTop: 2 },
});
